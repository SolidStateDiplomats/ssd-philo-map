#!/usr/bin/env python3
"""
Génère data/philo.json (contrat schemaVersion 1.0.0) depuis un dump lecture seule de Notion.

Ne modifie pas Notion. Ne écrit pas dans le dépôt Git : la sortie par défaut est
./philo.json (ce dossier).

Entrées attendues (relatives à ce script, dossier raw/) :
  - philosophes_props.json, philosophes_counts.json
  - liens_valides.json
  - seances_ch_live.json, seances_enc_live.json (ou seances_enc.json)
  - seances_ch_inventory_vol19_26.json (complément vols 19–26 si le catalogue live est incomplet)
  - pages/<Nom>.md (corps des fiches Validé)

Usage :
  python3 generate_philo_snapshot.py
  python3 generate_philo_snapshot.py --out philo.json
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import unicodedata
from collections import Counter
from datetime import datetime
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent
RAW = ROOT / "raw"
TZ = ZoneInfo("Europe/Luxembourg")

HORLOGE = re.compile(r"^(?:[0-9]{1,2}:)?[0-9]{1,2}:[0-9]{2}$")
DATE_ISO = re.compile(r"^-?[0-9]{4}-[0-9]{2}-[0-9]{2}$")
QID = re.compile(r"Q[1-9][0-9]*")
PAGE_ID = re.compile(r"([0-9a-f]{32})")
MENTION = re.compile(
    r'<mention url="(https://(?:app\.notion\.com|www\.notion\.so)/[^"]+)">([^<]*)</mention>',
    re.I,
)
ORDRE_TOKEN = re.compile(
    r"\b(?:ENCY|EN)\s*[: ]?\s*(\d{3,4})\b|\b(\d{3,4})\s*[–-]\s*(\d{3,4})\b|\b(\d{3,4})\b",
    re.I,
)
MINUTE_SPAN = re.compile(
    r"Minutage\s+(\d{1,2}:\d{2}(?::\d{2})?)\s*[–-]\s*(\d{1,2}:\d{2}(?::\d{2})?)",
    re.I,
)
SECONDS_SPAN = re.compile(
    r"\((\d+(?:[.,]\d+)?)\s*[–-]\s*(\d+(?:[.,]\d+)?)\s*s\)",
    re.I,
)
TYPOLOGIES = {
    "Onfray explicite",
    "Onfray implicite (suggéré)",
    "Historique externe",
}
SOURCE_FAIT = {
    "fiche Onfray": "fiche Onfray",
    "Wikidata": "Wikidata",
    "Wikipédia": "Wikipédia",
    "autre": "autre",
    "autre (à préciser)": "autre",
}
MOIS = [
    "",
    "janvier",
    "février",
    "mars",
    "avril",
    "mai",
    "juin",
    "juillet",
    "août",
    "septembre",
    "octobre",
    "novembre",
    "décembre",
]

NOTES: list[str] = []
WARNINGS: list[str] = []
EXCLUDED_LINKS: list[dict[str, str]] = []


def log_note(msg: str) -> None:
    NOTES.append(msg)


def log_warn(msg: str) -> None:
    WARNINGS.append(msg)


def notion_id(url: str | None) -> str | None:
    if not url:
        return None
    m = PAGE_ID.search(url)
    return m.group(1) if m else None


def notion_url(url: str | None) -> str | None:
    nid = notion_id(url)
    return f"https://app.notion.com/p/{nid}" if nid else None


def slugify(name: str) -> str:
    n = unicodedata.normalize("NFKD", name)
    n = "".join(c for c in n if not unicodedata.combining(c))
    n = n.lower()
    n = re.sub(r"[^a-z0-9]+", "-", n).strip("-")
    if not re.match(r"^[a-z0-9]+(?:-[a-z0-9]+)*$", n):
        raise ValueError(f"slug invalide pour {name!r}: {n!r}")
    return n


def load_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def as_list(value: Any) -> list[Any]:
    if value is None:
        return []
    if isinstance(value, list):
        return value
    if isinstance(value, str):
        s = value.strip()
        if not s:
            return []
        if s.startswith("["):
            return json.loads(s)
        return [value]
    return [value]


def clean_text(text: str | None) -> str:
    if not text:
        return ""
    t = text
    t = MENTION.sub(r"\2", t)
    t = t.replace("<i>", "*").replace("</i>", "*")
    t = t.replace("<em>", "*").replace("</em>", "*")
    t = re.sub(r"</?quote>", "", t)
    t = t.replace("\\[", "[").replace("\\]", "]")
    t = re.sub(r"</?[a-zA-Z][^>]*>", "", t)
    t = t.replace("\u00a0", " ")
    t = re.sub(r"[ \t]+\n", "\n", t)
    t = re.sub(r"\n{3,}", "\n\n", t)
    return t.strip()


def split_sections(body: str) -> dict[str, str]:
    """Découpe le corps sur les titres ## ... ; ignore le bandeau avant le premier titre."""
    parts = re.split(r"(?m)^(## .+)$", body)
    sections: dict[str, str] = {}
    # parts[0] = lead
    if parts and parts[0].strip():
        sections["_lead"] = parts[0].strip()
    for i in range(1, len(parts), 2):
        title = parts[i].strip()
        content = parts[i + 1].strip() if i + 1 < len(parts) else ""
        sections[title] = content
    return sections


def find_section(sections: dict[str, str], *needles: str) -> str:
    for key, val in sections.items():
        k = key.lower()
        if any(n.lower() in k for n in needles):
            if needles[0].lower() == "selon les œuvres" or "œuvres écrites" in k:
                continue
            return val
    return ""


def pad_date(value: str | None) -> str | None:
    if not value:
        return None
    d = value[:10]
    m = re.match(r"^(-?)(\d{1,4})-(\d{2})-(\d{2})$", d)
    if not m:
        return None
    sign, year, month, day = m.groups()
    out = f"{sign}{int(year):04d}-{month}-{day}"
    return out if DATE_ISO.match(out) else None


def format_libelle(annee: int, precision: str, date: str | None) -> str:
    av = annee < 0
    abs_y = abs(annee)
    suffix = " av. J.-C." if av else ""
    if precision == "jour" and date and annee > 0:
        y, m, d = date.split("-")
        day = int(d)
        month = MOIS[int(m)]
        return f"{day} {month} {int(y)}"
    if precision == "mois" and date and annee > 0:
        y, m, _ = date.split("-")
        return f"{MOIS[int(m)]} {int(y)}"
    if precision == "décennie":
        return f"v. {abs_y}{suffix}"
    if precision == "siècle":
        # siècle approximatif à partir de l'année historique
        n = (abs_y - 1) // 100 + 1
        romains = [
            "", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X",
            "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX",
            "XX", "XXI",
        ]
        rom = romains[n] if n < len(romains) else str(n)
        return f"{rom}e siècle{suffix}"
    if precision == "incertaine":
        return f"v. {abs_y}{suffix} ?"
    return f"{abs_y}{suffix}" if av else str(annee)


def date_event(annee: Any, precision: Any, date_raw: Any) -> dict[str, Any] | None:
    if annee is None or precision is None or precision == "":
        return None
    year = int(annee)
    ev: dict[str, Any] = {"annee": year, "precision": precision}
    d = pad_date(date_raw if isinstance(date_raw, str) else None)
    if d and year > 0:
        # l'intégrité exige que l'année de date == annee (uniquement si annee > 0)
        if int(d.split("-")[0]) == year:
            ev["date"] = d
        else:
            log_warn(f"date {d} incohérente avec année {year}, date omise")
    ev["libelle"] = format_libelle(year, precision, ev.get("date"))
    return ev


def extract_qid_and_url(value: Any) -> tuple[str | None, str | None]:
    if not value:
        return None, None
    s = str(value).strip()
    m = QID.search(s)
    qid = m.group(0) if m else None
    url = None
    if s.startswith("https://"):
        url = s
    elif qid:
        url = f"https://www.wikidata.org/wiki/{qid}"
    return qid, url


def parse_horloge(value: str | None) -> str | None:
    if not value:
        return None
    v = value.strip()
    if v.lower() in {"à aligner", "a aligner", "n/a"}:
        return None
    return v if HORLOGE.match(v) else None


def parse_seconds_pair(text: str) -> dict[str, float] | None:
    m = SECONDS_SPAN.search(text)
    if not m:
        return None
    a = float(m.group(1).replace(",", "."))
    b = float(m.group(2).replace(",", "."))
    out: dict[str, float] = {"debut": a}
    if b >= a:
        out["fin"] = b
    return out


def parse_citations(section: str, seances: dict) -> list[dict[str, Any]]:
    if not section.strip():
        return []
    chunks: list[str] = []
    if "<quote>" in section:
        chunks = re.findall(r"<quote>(.*?)</quote>", section, re.S)
    if not chunks:
        # blockquotes markdown, séparées par une ligne vide
        # Un bloc commence par > et s'étend jusqu'à une ligne non-quote suivie d'une méta-ligne, etc.
        # On découpe aussi sur les « ... » suivis d'une ligne Séance / Même séance.
        raw = section
        # Normaliser les blockquotes : enlever le préfixe "> "
        lines = raw.splitlines()
        buf: list[str] = []
        blocks: list[str] = []
        for line in lines:
            if line.startswith("> "):
                buf.append(line[2:])
            elif line.strip() == ">":
                buf.append("")
            else:
                if buf:
                    blocks.append("\n".join(buf))
                    buf = []
                if line.strip():
                    if blocks:
                        blocks[-1] = blocks[-1] + "\n" + line
                    else:
                        # texte hors citation, ignorer jusqu'à un nouveau bloc
                        pass
        if buf:
            blocks.append("\n".join(buf))
        chunks = [b.strip() for b in blocks if b.strip()]

    citations: list[dict[str, Any]] = []
    last_seance: dict[str, Any] | None = None
    for chunk in chunks:
        cit, last_seance = citation_from_chunk(chunk, seances, last_seance)
        if cit:
            citations.append(cit)
    return citations


def citation_from_chunk(
    chunk: str, seances: dict, last_seance: dict[str, Any] | None
) -> tuple[dict[str, Any] | None, dict[str, Any] | None]:
    raw = chunk.strip()
    if not raw:
        return None, last_seance

    # Texte : de la première « à la dernière » avant la méta (Séance / Même séance),
    # pour conserver les citations imbriquées (« Je pense, virgule, je suis »…).
    split = re.split(r"\n(?=Séance |Même séance)", raw, maxsplit=1)
    quote_part = split[0]
    meta = split[1] if len(split) > 1 else ""
    a, b = quote_part.find("«"), quote_part.rfind("»")
    if a != -1 and b > a:
        texte = quote_part[a + 1 : b]
        if not meta:
            meta = quote_part[b + 1 :]
    else:
        texte = quote_part

    texte = clean_text(texte)
    # ôter d'éventuels guillemets restants en bord
    texte = texte.strip().strip("«»\"“”").strip()
    if not texte:
        return None, last_seance

    meta_clean_src = meta if meta else raw
    mentions = list(MENTION.finditer(meta_clean_src))
    seance_title = None
    seance_url = None
    if mentions:
        seance_url = notion_url(mentions[0].group(1))
        seance_title = mentions[0].group(2).strip()
    meme = bool(re.search(r"Même séance", meta_clean_src, re.I))

    corpus = None
    ordre = None
    m_ency = re.search(r"ordre\s+(?:ENCY|EN)\s*[: ]?\s*(\d{3,4})", meta_clean_src, re.I)
    m_ord = re.search(r"ordre\s+(\d{3,4})", meta_clean_src, re.I)
    if m_ency:
        ordre = int(m_ency.group(1))
        corpus = "Brève encyclopédie"
    elif m_ord:
        ordre = int(m_ord.group(1))
        corpus = "Contre-Histoire"

    info = None
    if seance_url:
        info = seances.get("by_url", {}).get(notion_id(seance_url))
    if info is None and ordre is not None and corpus:
        info = seances.get("by_corpus_ordre", {}).get((corpus, ordre))
    if info is None and meme and last_seance:
        info = last_seance

    if info:
        seance_title = seance_title or info.get("titre")
        seance_url = seance_url or info.get("notionUrl")
        ordre = ordre if ordre is not None else info.get("ordre")
        corpus = corpus or info.get("corpus")

    if not seance_title:
        log_warn(f"citation sans titre de séance: {texte[:80]!r}")
        return None, last_seance

    cit: dict[str, Any] = {"texte": texte, "seance": seance_title}
    if info and info.get("id"):
        cit["seanceId"] = info["id"]
    if ordre is not None:
        cit["ordre"] = int(ordre)
    if corpus:
        cit["corpus"] = corpus
    if seance_url:
        cit["notionUrl"] = seance_url

    mm = MINUTE_SPAN.search(meta_clean_src)
    if mm:
        debut, fin = parse_horloge(mm.group(1)), parse_horloge(mm.group(2))
        if debut or fin:
            minutage = {}
            if debut:
                minutage["debut"] = debut
            if fin:
                minutage["fin"] = fin
            cit["minutage"] = minutage
    elif re.search(r"Minutage à aligner", meta_clean_src, re.I):
        cit["note"] = "Minutage à aligner."

    sec = parse_seconds_pair(meta_clean_src)
    if sec:
        cit["secondes"] = sec

    typo = None
    mtyp = re.search(
        r"Typologie(?: du lien)?\s*:\s*(Onfray explicite|Onfray implicite \(suggéré\)|Historique externe)",
        meta_clean_src,
    )
    if mtyp:
        typo = mtyp.group(1)
    elif "Onfray implicite (suggéré)" in meta_clean_src:
        typo = "Onfray implicite (suggéré)"
    elif "Onfray explicite" in meta_clean_src:
        typo = "Onfray explicite"
    elif "Historique externe" in meta_clean_src:
        typo = "Historique externe"
    if typo in TYPOLOGIES:
        cit["typologie"] = typo

    masr = re.search(r"(?:Forme ASR|graphie ASR|JSON ASR)[^«\n]*«\s*([^»]+)\s*»\s*(.*?)(?:\.|$)", meta_clean_src, re.I)
    if masr:
        cit["formeAsr"] = clean_text(masr.group(1))
        rest = clean_text(masr.group(2) or "")
        if rest:
            cit["formeAsr"] = (cit["formeAsr"] + " " + rest).strip()

    # notes entre parenthèses en fin de méta, hors typologie déjà capturée
    extras = []
    if "à aligner" in meta_clean_src.lower() and "note" not in cit:
        if re.search(r"Minutage à aligner", meta_clean_src, re.I):
            extras.append("Minutage à aligner.")
        elif "JSON STT par morceaux" in meta_clean_src:
            extras.append(clean_text(re.search(r"Minutage à aligner[^\n]*", meta_clean_src).group(0)) if re.search(r"Minutage à aligner[^\n]*", meta_clean_src) else "Minutage à aligner.")
    # parenthèses commentées après la méta
    for par in re.findall(r"\(([^)]{8,200})\)", meta_clean_src):
        low = par.lower()
        if "minutage" in low or re.match(r"^\d", par) or par.endswith(" s"):
            continue
        if "typologie" in low:
            continue
        extras.append(clean_text(par))
    if extras:
        note = " ".join(dict.fromkeys(extras))  # dédoublonner en conservant l'ordre
        if cit.get("note"):
            if note not in cit["note"]:
                cit["note"] = (cit["note"] + " " + note).strip()
        else:
            cit["note"] = note

    last = info or {
        "titre": seance_title,
        "notionUrl": seance_url,
        "ordre": ordre,
        "corpus": corpus,
        "id": cit.get("seanceId"),
    }
    return cit, last



def extract_plain_ordres(text: str) -> list[int]:
    found: list[int] = []
    for m in re.finditer(r"\b(\d{3,4})\s*[–-]\s*(\d{3,4})\b|\b(\d{3,4})\b", text):
        if m.group(1) and m.group(2):
            a, b = int(m.group(1)), int(m.group(2))
            if 0 < b - a <= 30:
                found.extend(range(a, b + 1))
            elif a == b:
                found.append(a)
            else:
                log_warn(f"plage d'ordres non étendue (trop large): {a}–{b}")
        elif m.group(3):
            n = int(m.group(3))
            if n >= 101:
                found.append(n)
    return found


def strip_count_phrases(text: str) -> str:
    """Retire les effectifs du type « 81 séances CH, 26 Encyclopédie », « 29+6 fiches »."""
    t = re.sub(r"\d+\s*\+\s*\d+\s*fiches(?:\s+liées)?", " ", text, flags=re.I)
    t = re.sub(r"\d+\s+(?:séances?\s+)?(?:CH|Contre-Histoire)\b", " ", t, flags=re.I)
    t = re.sub(r"\d+\s+(?:séances?\s+)?(?:de\s+la\s+)?(?:Brève\s+)?encyclopédie\b", " ", t, flags=re.I)
    t = re.sub(r"\d+\s+fiches(?:\s+liées)?", " ", t, flags=re.I)
    return t


def parse_ordres_with_corpus(text: str) -> list[tuple[int, str]]:
    """Chaque numéro d'ordre avec son corpus. Défaut : Contre-Histoire, sauf préfixe ENCY
    ou segment après « En Brève encyclopédie » / « Encyclopédie, aperçu ».
    """
    out: list[tuple[int, str]] = []
    occupied: set[tuple[int, int, int]] = set()  # (start, end) spans already taken as ENCY

    # 1) Préfixes ENCY / EN 304, éventuellement suivis d'une parenthèse (et 306)
    for m in re.finditer(
        r"\bENCY\s*[: ]?\s*(\d{3,4})(?:\s*[–-]\s*(\d{3,4}))?(?:\s*\(([^)]{0,80})\))?",
        text,
        re.I,
    ):
        a = int(m.group(1))
        b = int(m.group(2) or m.group(1))
        nums = list(range(a, b + 1)) if 0 <= b - a <= 30 else [a]
        if m.group(3):
            nums.extend(n for n in extract_plain_ordres(m.group(3)))
        for n in nums:
            if n >= 101:
                out.append((n, "Brève encyclopédie"))
        occupied.add(m.span())

    def covered(idx: int) -> bool:
        return any(s <= idx < e for s, e in occupied)

    # 2) Segments explicitement encyclopédie
    ency_pat = re.compile(
        r"(?:en\s+brève\s+encyclopédie|encyclopédie(?:\s+du\s+monde)?(?:\s*,\s*aperçu)?)\s*[:–-]\s*(.{0,250})",
        re.I,
    )
    masked = text
    for m in ency_pat.finditer(text):
        tail = m.group(1)
        # couper si une nouvelle phrase CH commence
        tail = re.split(r"\s+[—–-]\s+(?:non |pas |hors )", tail)[0]
        for n in extract_plain_ordres(strip_count_phrases(tail)):
            out.append((n, "Brève encyclopédie"))

    # 3) Le reste, hors zones déjà consommées comme ENCY préfixé, est CH par défaut
    pieces = []
    last = 0
    for s, e in sorted(occupied):
        pieces.append(text[last:s])
        last = e
    pieces.append(text[last:])
    rest = strip_count_phrases(" ".join(pieces))
    # retirer aussi les queues « En Brève encyclopédie : ... »
    rest = ency_pat.sub(" ", rest)
    already_ency = {n for n, c in out if c == "Brève encyclopédie"}
    for n in extract_plain_ordres(rest):
        # un numéro déjà tagué ENCY dans ce texte n'est pas redoublé en CH
        if n in already_ency:
            continue
        out.append((n, "Contre-Histoire"))
    # dédupliquer en conservant le premier corpus (ENCY prioritaire car ajouté d'abord)
    seen: set[tuple[int, str]] = set()
    uniq = []
    for item in out:
        if item not in seen:
            seen.add(item)
            uniq.append(item)
    return uniq


def sentence_role(text: str, inherited: str) -> str:
    low = text.lower()
    if re.search(r"sujet principal|sujet titré|sujets titrés|\barc[^.]{0,60}sujet\b|arc monographique|arc suivi", low):
        return "sujet principal"
    if re.search(r"\bsujet\b", low) and not re.search(r"\bcité\b", low):
        return "sujet principal"
    if re.search(r"\bcité\b|foyer|postérité|cible structurante", low):
        # « Arc suivi » après un sujet titré reste souvent le monographique : traité à part
        if re.search(r"arc suivi", low) and inherited == "sujet principal":
            return "sujet principal"
        return "cité"
    return inherited


def parse_roles(section: str, seances: dict, nom: str) -> list[dict[str, Any]]:
    if not section.strip():
        return []
    roles: dict[tuple[str, int], dict[str, Any]] = {}

    def add(ordre: int, corpus: str, role: str, title: str | None = None, url: str | None = None) -> None:
        info = None
        if url:
            info = seances.get("by_url", {}).get(notion_id(url))
            if info:
                corpus = info.get("corpus") or corpus
                ordre = info.get("ordre") or ordre
        if info is None:
            info = seances.get("by_corpus_ordre", {}).get((corpus, ordre))
        # filet : seulement si le corpus demandé n'a pas cette séance
        if info is None:
            other = "Contre-Histoire" if corpus == "Brève encyclopédie" else "Brève encyclopédie"
            alt = seances.get("by_corpus_ordre", {}).get((other, ordre))
            if alt:
                info = alt
                log_note(f"{nom}: séance {ordre} introuvable en {corpus}, rattachée à {other}.")
        if info is None:
            log_warn(f"{nom}: séance {corpus} {ordre} introuvable pour un rôle, entrée omise")
            return
        key = (info.get("corpus") or corpus, int(info.get("ordre") or ordre))
        if key in roles and roles[key]["role"] == "sujet principal":
            return
        entry = {
            "seanceId": info["id"],
            "titre": title or info["titre"],
            "corpus": info["corpus"],
            "role": role,
        }
        if info.get("ordre") is not None:
            entry["ordre"] = int(info["ordre"])
        if info.get("notionUrl"):
            entry["notionUrl"] = info["notionUrl"]
        roles[key] = entry

    # Mentions URL d'abord (corpus sûr)
    # On détermine le rôle d'après la puce / phrase qui contient la mention.
    # Découpage en puces puis phrases.
    lines = section.splitlines()
    blocks: list[str] = []
    buf = ""
    for line in lines:
        if line.strip().startswith("- "):
            if buf:
                blocks.append(buf)
            buf = line
        else:
            buf = (buf + "\n" + line) if buf else line
    if buf:
        blocks.append(buf)
    if len(blocks) == 1:
        blocks = re.split(r"(?<=\.)\s+(?=(?:Sujet|Cité|Arc|En Brève|Foyer|Cible|Encyclopédie))", blocks[0])

    inherited = "cité"
    for block in blocks:
        # rôle d'en-tête de puce
        block_role = sentence_role(block, inherited)
        # mentions
        for m in MENTION.finditer(block):
            url = m.group(1)
            title = m.group(2).strip()
            after = block[m.end() : m.end() + 80]
            local_role = block_role
            corpus = "Contre-Histoire"
            ordre = None
            lm = re.match(r"\s*\(([^)]{0,80})\)", after)
            if lm:
                inside = lm.group(1)
                if re.search(r"\bcité\b", inside, re.I):
                    local_role = "cité"
                elif re.search(r"\bsujet\b", inside, re.I):
                    local_role = "sujet principal"
                if re.search(r"ENCY|Encyclop", inside, re.I):
                    corpus = "Brève encyclopédie"
                mo = re.search(r"(\d{3,4})", inside)
                if mo:
                    ordre = int(mo.group(1))
            if ordre is None:
                mo = re.search(r"\((\d{3,4})", after)
                if mo:
                    ordre = int(mo.group(1))
            info = seances.get("by_url", {}).get(notion_id(url))
            if info:
                ordre = ordre or info.get("ordre")
                corpus = info.get("corpus") or corpus
            if ordre is None:
                log_warn(f"{nom}: mention sans ordre pour « {title} », rôle omis")
                continue
            add(int(ordre), corpus, local_role, title=title, url=url)

        # listes d'ordres, phrase par phrase
        sentences = re.split(r"(?<=[\.])\s+", block)
        sent_inherited = block_role
        for sent in sentences:
            srole = sentence_role(sent, sent_inherited)
            # une phrase sans mot de rôle après une phrase « sujet : 707, 708 » ne reste sujet
            # que si elle n'introduit pas une nouvelle liste typée autrement.
            if not re.search(r"sujet|cité|arc suivi|arc monographique|foyer|cible|encyclop", sent, re.I):
                # si la phrase n'est que la continuation de numéros, garder srole héritée
                if re.search(r"séance d'annonce|déjà typé|mention|désormais lu", sent, re.I):
                    srole = "cité"
            pairs = parse_ordres_with_corpus(sent)
            for n, corpus in pairs:
                add(n, corpus, srole)
            # hériter pour la phrase suivante du même bloc seulement si un rôle a été dit
            if re.search(r"sujet|cité|arc suivi|arc monographique|foyer|cible", sent, re.I):
                sent_inherited = srole
        inherited = "cité"

    return list(roles.values())


def build_seance_catalog(raw: Path) -> dict:
    ch_live = load_json(raw / "seances_ch_live.json")
    enc_path = raw / "seances_enc_live.json"
    if not enc_path.exists():
        enc_path = raw / "seances_enc.json"
    enc_live = load_json(enc_path)
    fallback = []
    fb_path = raw / "seances_ch_inventory_vol19_26.json"
    if fb_path.exists():
        fallback = load_json(fb_path)

    def ch_year(saison: str | None) -> int | None:
        if not saison:
            return None
        m = re.match(r"(\d{4})", str(saison))
        return int(m.group(1)) if m else None

    def enc_volume(vol: Any) -> int | None:
        if vol is None:
            return None
        if isinstance(vol, (int, float)):
            return int(vol)
        m = re.match(r"\s*(\d+)", str(vol))
        return int(m.group(1)) if m else None

    def enc_year(row: dict) -> int | None:
        a = row.get("Année") or row.get("annee")
        if a and re.match(r"^\d{4}$", str(a).strip()):
            return int(a)
        # parfois dans le libellé de volume : "01 - Cosmos (2016)"
        m = re.search(r"\((\d{4})\)", str(row.get("Volume") or ""))
        return int(m.group(1)) if m else None

    catalog: dict[str, dict] = {}
    by_url: dict[str, dict] = {}
    by_corpus_ordre: dict[tuple[str, int], dict] = {}

    def add_row(row: dict, corpus: str, source: str) -> None:
        url = notion_url(row.get("url") or row.get("notion_url"))
        titre = row.get("Titre") or row.get("titre")
        ordre = row.get("Ordre") if row.get("Ordre") is not None else row.get("ordre")
        if ordre is not None:
            ordre = int(ordre)
        if not titre or ordre is None:
            return
        sid = ("ch" if corpus == "Contre-Histoire" else "enc") + f"-{ordre}"
        rec: dict[str, Any] = {
            "id": sid,
            "titre": titre,
            "ordre": ordre,
            "corpus": corpus,
            "notionUrl": url,
            "_source": source,
        }
        if corpus == "Contre-Histoire":
            vol = row.get("Volume") if row.get("Volume") is not None else row.get("volume")
            if vol is not None and str(vol).strip() != "":
                try:
                    rec["volume"] = int(vol)
                except ValueError:
                    ev = enc_volume(vol)
                    if ev:
                        rec["volume"] = ev
            year = ch_year(row.get("Saison/Année") or row.get("saison"))
            if year:
                rec["anneeEnregistrement"] = year
        else:
            vol = enc_volume(row.get("Volume") or row.get("volume"))
            if vol:
                rec["volume"] = vol
            year = enc_year(row)
            if year:
                rec["anneeEnregistrement"] = year
        # durée hors contrat, conservée seulement en interne
        duree = row.get("Durée") or row.get("duree")
        if duree:
            rec["_duree"] = duree
        # live l'emporte
        if sid in catalog and catalog[sid].get("_source") == "notion-sql" and source != "notion-sql":
            return
        catalog[sid] = rec
        if url:
            by_url[notion_id(url)] = rec
        by_corpus_ordre[(corpus, ordre)] = rec

    for row in ch_live:
        add_row(row, "Contre-Histoire", "notion-sql")
    for row in fallback:
        add_row(row, "Contre-Histoire", "inventory-fallback")
    for row in enc_live:
        add_row(row, "Brève encyclopédie", "notion-sql")

    return {"by_id": catalog, "by_url": by_url, "by_corpus_ordre": by_corpus_ordre}


def build_philosophes(raw: Path, seances: dict) -> tuple[list[dict], dict[str, str], dict[str, int]]:
    props = load_json(raw / "philosophes_props.json")
    counts = {notion_id(r["url"]): r for r in load_json(raw / "philosophes_counts.json")}
    people: list[dict] = []
    url_to_id: dict[str, str] = {}
    id_to_n: dict[str, int] = {}
    used_ids: set[str] = set()

    presence_inferred: list[str] = []

    for row in props:
        nom = row["Nom"]
        pid = slugify(nom)
        if pid in used_ids:
            raise SystemExit(f"collision d'identifiant: {pid}")
        used_ids.add(pid)
        nurl = notion_url(row["url"])
        url_to_id[notion_id(row["url"])] = pid

        page_path = raw / "pages" / f"{nom}.md"
        body = page_path.read_text(encoding="utf-8") if page_path.exists() else ""
        if not body:
            log_warn(f"{nom}: corps de page absent ({page_path})")
        sections = split_sections(body)
        resume = clean_text(find_section(sections, "Résumé"))
        pensee = clean_text(find_section(sections, "Pensée selon Onfray", "Pensée"))
        jugements = clean_text(find_section(sections, "Jugements"))
        incertitudes = clean_text(find_section(sections, "Incertitudes"))
        # ne pas inclure « Selon les œuvres écrites » (hors contrat)
        if any("œuvres écrites" in k.lower() or "oeuvres écrites" in k.lower() for k in sections):
            log_note(f"{nom}: section « Selon les œuvres écrites » ignorée (hors contrat).")

        citations = parse_citations(find_section(sections, "Citations"), seances)
        roles = parse_roles(find_section(sections, "Rôle par séance"), seances, nom)
        if not roles and citations:
            # Section rôle sans numéros : reprendre les séances déjà citées dans la fiche.
            seen = set()
            derived = []
            for c in citations:
                sid = c.get("seanceId")
                if not sid or sid in seen:
                    continue
                seen.add(sid)
                info = seances.get("by_id", {}).get(sid)
                if not info:
                    continue
                entry = {
                    "seanceId": sid,
                    "titre": c.get("seance") or info["titre"],
                    "corpus": c.get("corpus") or info["corpus"],
                    "role": "cité",
                }
                if c.get("ordre") is not None:
                    entry["ordre"] = c["ordre"]
                elif info.get("ordre") is not None:
                    entry["ordre"] = info["ordre"]
                if c.get("notionUrl") or info.get("notionUrl"):
                    entry["notionUrl"] = c.get("notionUrl") or info.get("notionUrl")
                derived.append(entry)
            roles = derived
            if derived:
                log_note(f"{nom}: rôles par séance déduits des citations (la section rôle n'indique pas de numéros).")

        cnt = counts.get(notion_id(row["url"]), {})
        n_ch = int(cnt.get("n_ch") or 0)
        n_enc = int(cnt.get("n_enc") or 0)

        presence = [x for x in as_list(row.get("Présence corpus")) if x in {"Contre-Histoire", "Brève encyclopédie"}]
        if not presence:
            if n_ch:
                presence.append("Contre-Histoire")
            if n_enc:
                presence.append("Brève encyclopédie")
            presence_inferred.append(nom)
        # unique, ordre stable
        presence = list(dict.fromkeys(presence))
        if not presence:
            log_warn(f"{nom}: présence corpus vide et aucune fiche liée ; la fiche ne peut pas respecter le contrat")
            presence = ["Contre-Histoire"]  # filet de sécurité, signalé
            presence_inferred.append(nom + " (filet Contre-Histoire, aucune relation)")

        qid, wiki_url = extract_qid_and_url(row.get("Identifiant Wikidata"))
        person: dict[str, Any] = {
            "id": pid,
            "nom": nom,
            "nomNormalise": (row.get("Nom normalisé") or nom).strip() or nom,
            "variantes": [str(v) for v in as_list(row.get("Variantes de graphie")) if str(v).strip()],
            "ecole": [str(v) for v in as_list(row.get("École / courant")) if str(v).strip()],
            "statut": row["Statut"],
            "confiance": row["Confiance (personnage)"],
            "roleCorpus": row["Rôle dans le corpus"],
            "presenceCorpus": presence,
            "resume": resume,
            "penseeSelonOnfray": pensee,
            "jugements": jugements,
            "citations": citations,
            "rolesParSeance": sorted(roles, key=lambda r: (0 if r["corpus"] == "Contre-Histoire" else 1, r.get("ordre") or 0)),
            "incertitudes": incertitudes,
            "notionUrl": nurl,
            "nFichesLiees": n_ch + n_enc,
        }
        naissance = date_event(
            row.get("Année naissance"),
            row.get("Précision naissance"),
            row.get("date:Date de naissance:start"),
        )
        mort = date_event(
            row.get("Année mort"),
            row.get("Précision mort"),
            row.get("date:Date de mort:start"),
        )
        if naissance:
            person["naissance"] = naissance
        if mort:
            person["mort"] = mort
        if row.get("Lieu de naissance"):
            person["lieuNaissance"] = str(row["Lieu de naissance"]).strip()
        if row.get("Lieu de mort"):
            person["lieuMort"] = str(row["Lieu de mort"]).strip()
        if qid:
            person["wikidataQid"] = qid
        if wiki_url:
            person["wikidataUrl"] = wiki_url
        wp = row.get("URL Wikipédia (FR)")
        if wp and str(wp).startswith("https://"):
            person["wikipediaUrl"] = str(wp).strip()
        src = row.get("Source identifiants")
        if src in {"Wikidata", "Wikipédia", "Wikidata+Wikipédia"}:
            person["source"] = src
        cons = pad_date(row.get("date:Date de consultation source:start"))
        if cons:
            person["dateConsultation"] = cons
        notes = row.get("Notes d'incertitude (bio externe)")
        if notes and str(notes).strip():
            person["notesIncertitude"] = clean_text(str(notes))
        # Portrait : aucun fichier dans le dump Validé ; on n'invente pas les droits.
        if row.get("Portrait"):
            log_note(f"{nom}: propriété Portrait renseignée mais droits inconnus, portrait omis.")

        people.append(person)
        id_to_n[pid] = n_ch + n_enc

    if presence_inferred:
        log_note(
            "Présence corpus vide dans Notion, inférée des relations Fiches Contre-Histoire / "
            "Fiches Brève encyclopédie pour : " + ", ".join(presence_inferred) + "."
        )
    people.sort(key=lambda p: p["nomNormalise"].casefold())
    return people, url_to_id, id_to_n


def build_liens(
    raw: Path, url_to_id: dict[str, str], seances: dict, validated_ids: set[str]
) -> list[dict]:
    rows = load_json(raw / "liens_valides.json")
    liens: list[dict] = []
    used: set[str] = set()

    def unique_id(base: str) -> str:
        cand = base
        n = 2
        while cand in used:
            cand = f"{base}-{n}"
            n += 1
        used.add(cand)
        return cand

    for row in rows:
        de_urls = [notion_id(u) for u in as_list(row.get("De"))]
        vers_urls = [notion_id(u) for u in as_list(row.get("Vers"))]
        de_urls = [u for u in de_urls if u]
        vers_urls = [u for u in vers_urls if u]
        intitule = row.get("Intitulé") or "?"
        nurl = notion_url(row.get("url"))
        if len(de_urls) != 1 or len(vers_urls) != 1:
            EXCLUDED_LINKS.append(
                {
                    "intitule": intitule,
                    "url": nurl or "",
                    "raison": f"De/Vers pas une relation unique (De={de_urls}, Vers={vers_urls})",
                }
            )
            continue
        de_id = url_to_id.get(de_urls[0])
        vers_id = url_to_id.get(vers_urls[0])
        if de_id not in validated_ids or vers_id not in validated_ids:
            EXCLUDED_LINKS.append(
                {
                    "intitule": intitule,
                    "url": nurl or "",
                    "raison": "une extrémité n'est pas un philosophe Validé "
                    f"(de={de_id or de_urls[0]}, vers={vers_id or vers_urls[0]})",
                }
            )
            continue
        typologie = row.get("Typologie")
        if typologie not in TYPOLOGIES:
            EXCLUDED_LINKS.append(
                {"intitule": intitule, "url": nurl or "", "raison": f"typologie inconnue: {typologie}"}
            )
            continue
        sous = [s for s in as_list(row.get("Sous-type")) if s]
        # toute valeur hors enum -> autre + libellé dans commentaire
        sous_ok = []
        autres = []
        allowed = {
            "disciple",
            "lecteur",
            "procède de",
            "enracinement",
            "reprise de concept",
            "juxtaposition chronologique",
            "anecdote de rencontre",
            "polémique",
            "contre-modèle",
            "annotation",
            "tradition revendiquée",
            "autre",
        }
        for s in sous:
            if s in allowed:
                sous_ok.append(s)
            else:
                sous_ok.append("autre")
                autres.append(s)
        sous_ok = list(dict.fromkeys(sous_ok))

        # séance pour l'id
        ch_urls = [notion_url(u) for u in as_list(row.get("Séance CH")) if u]
        enc_urls = [notion_url(u) for u in as_list(row.get("Séance Encyclopédie")) if u]
        ordre_for_id = None
        ref_ch = None
        ref_enc = None
        if ch_urls:
            info = seances["by_url"].get(notion_id(ch_urls[0]))
            if info:
                ref_ch = {
                    "id": info["id"],
                    "titre": info["titre"],
                }
                if info.get("ordre") is not None:
                    ref_ch["ordre"] = info["ordre"]
                    ordre_for_id = info["ordre"]
                if info.get("notionUrl"):
                    ref_ch["notionUrl"] = info["notionUrl"]
                if info.get("volume"):
                    ref_ch["volume"] = info["volume"]
            else:
                log_warn(f"Lien {intitule}: séance CH {ch_urls[0]} absente du catalogue")
        if enc_urls:
            info = seances["by_url"].get(notion_id(enc_urls[0]))
            if info:
                ref_enc = {
                    "id": info["id"],
                    "titre": info["titre"],
                }
                if info.get("ordre") is not None:
                    ref_enc["ordre"] = info["ordre"]
                    ordre_for_id = ordre_for_id or info["ordre"]
                if info.get("notionUrl"):
                    ref_enc["notionUrl"] = info["notionUrl"]
                if info.get("volume"):
                    ref_enc["volume"] = info["volume"]
            else:
                log_warn(f"Lien {intitule}: séance Encyclopédie {enc_urls[0]} absente du catalogue")

        suffix = None
        if ordre_for_id is not None:
            suffix = str(int(ordre_for_id))
        elif typologie == "Historique externe":
            suffix = "historique"
        elif typologie.startswith("Onfray implicite"):
            suffix = "implicite"
        base = f"lien-{de_id}-{vers_id}" + (f"-{suffix}" if suffix else "")
        lid = unique_id(base)

        src_raw = row.get("Source du fait")
        source = SOURCE_FAIT.get(src_raw)
        if not source:
            EXCLUDED_LINKS.append(
                {"intitule": intitule, "url": nurl or "", "raison": f"source du fait inconnue: {src_raw}"}
            )
            continue

        lien: dict[str, Any] = {
            "id": lid,
            "de": de_id,
            "vers": vers_id,
            "typologie": typologie,
            "sousType": sous_ok,
            "confiance": row.get("Confiance (lien)"),
            "statut": row.get("Statut"),
            "sourceDuFait": source,
        }
        if src_raw == "autre (à préciser)":
            lien["sourcePrecision"] = "autre (à préciser)"
        marqueur = (row.get("Marqueur linguistique") or "").strip()
        if marqueur:
            lien["marqueur"] = marqueur
        citation = (row.get("Citation") or "").strip()
        if citation:
            lien["citation"] = citation
        if ref_ch:
            lien["seanceContreHistoire"] = ref_ch
        if ref_enc:
            lien["seanceEncyclopedie"] = ref_enc
        debut = parse_horloge(row.get("Minutage début"))
        fin = parse_horloge(row.get("Minutage fin"))
        if (row.get("Minutage début") or "") and not debut:
            if "aligner" in str(row.get("Minutage début")).lower():
                log_note(f"Lien {intitule}: minutage « à aligner », champ minutage omis.")
            else:
                log_warn(f"Lien {intitule}: minutage début non horloge ({row.get('Minutage début')!r})")
        if debut or fin:
            minutage = {}
            if debut:
                minutage["debut"] = debut
            if fin:
                minutage["fin"] = fin
            lien["minutage"] = minutage
        sec = row.get("Minutage (secondes)")
        if sec is not None and sec != "":
            lien["secondes"] = {"debut": float(sec)}
        comm = (row.get("Commentaire") or "").strip()
        if autres:
            extra = "Sous-type hors contrat, conservé comme « autre » : " + ", ".join(autres) + "."
            comm = (comm + " " + extra).strip() if comm else extra
        if comm:
            lien["commentaire"] = comm
        forme = (row.get("Forme ASR (si divergente)") or "").strip()
        if forme:
            lien["formeAsr"] = forme
        if nurl:
            lien["notionUrl"] = nurl

        # Règles d'intégrité : un lien Onfray exige citation + séance
        is_onfray = typologie in {"Onfray explicite", "Onfray implicite (suggéré)"}
        if is_onfray and not (lien.get("citation") or "").strip():
            EXCLUDED_LINKS.append(
                {"intitule": intitule, "url": nurl or "", "raison": "lien Onfray sans citation"}
            )
            used.discard(lid)
            continue
        if is_onfray and not ref_ch and not ref_enc:
            EXCLUDED_LINKS.append(
                {
                    "intitule": intitule,
                    "url": nurl or "",
                    "raison": "lien Onfray sans séance Contre-Histoire ni Encyclopédie",
                }
            )
            used.discard(lid)
            continue
        if typologie == "Historique externe":
            if source == "fiche Onfray":
                EXCLUDED_LINKS.append(
                    {
                        "intitule": intitule,
                        "url": nurl or "",
                        "raison": "lien historique externe avec source « fiche Onfray »",
                    }
                )
                used.discard(lid)
                continue
            if not (lien.get("commentaire") or "").strip():
                EXCLUDED_LINKS.append(
                    {
                        "intitule": intitule,
                        "url": nurl or "",
                        "raison": "lien historique externe sans commentaire",
                    }
                )
                used.discard(lid)
                continue
        liens.append(lien)
    return liens


def collect_used_seances(philosophes: list[dict], liens: list[dict], catalog: dict) -> list[dict]:
    ids: set[str] = set()
    for p in philosophes:
        for c in p.get("citations") or []:
            if c.get("seanceId"):
                ids.add(c["seanceId"])
        for r in p.get("rolesParSeance") or []:
            ids.add(r["seanceId"])
    for lien in liens:
        for key in ("seanceContreHistoire", "seanceEncyclopedie"):
            ref = lien.get(key)
            if ref and ref.get("id"):
                ids.add(ref["id"])
    seances = []
    for sid in sorted(ids, key=lambda s: (0 if s.startswith("ch-") else 1, int(s.split("-")[1]))):
        rec = catalog["by_id"].get(sid)
        if not rec:
            log_warn(f"séance utilisée inconnue: {sid}")
            continue
        out = {k: rec[k] for k in ("id", "titre", "corpus") if k in rec}
        for opt in ("ordre", "volume", "notionUrl", "anneeEnregistrement"):
            if rec.get(opt) is not None:
                out[opt] = rec[opt]
        seances.append(out)
    return seances


def assert_integrity(data: dict) -> list[str]:
    errors: list[str] = []
    if data.get("schemaVersion") != "1.0.0":
        errors.append("schemaVersion attendu : 1.0.0")
    ids: set[str] = set()
    for person in data["philosophes"]:
        if person["id"] in ids:
            errors.append(f"Identifiant philosophe en double : {person['id']}")
        ids.add(person["id"])
        for label, ev in (("naissance", person.get("naissance")), ("mort", person.get("mort"))):
            if ev and ev.get("date") and ev.get("annee", 0) > 0:
                year = int(str(ev["date"])[0:4])
                if year != ev["annee"]:
                    errors.append(f"{person['id']}.{label} : année de date ({year}) ≠ annee ({ev['annee']})")
        if person.get("naissance") and person.get("mort"):
            if person["mort"]["annee"] < person["naissance"]["annee"]:
                errors.append(f"{person['id']} : l'année de mort précède la naissance")
    seance_ids = set()
    for s in data["seances"]:
        if s["id"] in seance_ids:
            errors.append(f"Identifiant de séance en double : {s['id']}")
        seance_ids.add(s["id"])
    link_ids = set()
    for link in data["liens"]:
        if link["id"] in link_ids:
            errors.append(f"Identifiant de lien en double : {link['id']}")
        link_ids.add(link["id"])
        if link["de"] not in ids:
            errors.append(f"Lien {link['id']} : « de » inconnu ({link['de']})")
        if link["vers"] not in ids:
            errors.append(f"Lien {link['id']} : « vers » inconnu ({link['vers']})")
        if link["de"] == link["vers"]:
            errors.append(f"Lien {link['id']} : de et vers identiques")
        for ref in (link.get("seanceContreHistoire"), link.get("seanceEncyclopedie")):
            if ref and ref.get("id") and ref["id"] not in seance_ids:
                errors.append(f"Lien {link['id']} : séance {ref['id']} absente du catalogue")
        typ = link["typologie"]
        if typ in {"Onfray explicite", "Onfray implicite (suggéré)"}:
            if not (link.get("citation") or "").strip():
                errors.append(f"Lien {link['id']} : un lien Onfray exige une citation courte")
            if not link.get("seanceContreHistoire") and not link.get("seanceEncyclopedie"):
                errors.append(f"Lien {link['id']} : un lien Onfray exige une séance")
        if typ == "Historique externe":
            if link.get("sourceDuFait") == "fiche Onfray":
                errors.append(f"Lien {link['id']} : historique externe avec source fiche Onfray")
            if not (link.get("commentaire") or "").strip():
                errors.append(f"Lien {link['id']} : historique externe sans commentaire")
        sec = link.get("secondes") or {}
        if sec.get("debut") is not None and sec.get("fin") is not None and sec["fin"] < sec["debut"]:
            errors.append(f"Lien {link['id']} : fin en secondes avant le début")
    for person in data["philosophes"]:
        for role in person.get("rolesParSeance") or []:
            if role["seanceId"] not in seance_ids:
                errors.append(f"{person['id']} : rôle vers séance inconnue {role['seanceId']}")
        for cit in person.get("citations") or []:
            if cit.get("seanceId") and cit["seanceId"] not in seance_ids:
                errors.append(f"{person['id']} : citation vers séance inconnue {cit['seanceId']}")
            sec = cit.get("secondes") or {}
            if sec.get("debut") is not None and sec.get("fin") is not None and sec["fin"] < sec["debut"]:
                errors.append(f"{person['id']} citation : fin en secondes avant le début")
    return errors


def validate_schema(data: dict, schema_path: Path) -> list[str]:
    try:
        import jsonschema
        from jsonschema import Draft202012Validator
    except ImportError:
        return [
            "jsonschema n'est pas installé : pip install jsonschema "
            "(ou utiliser le .venv du dossier snapshot)."
        ]
    schema = load_json(schema_path)
    validator = Draft202012Validator(schema)
    errs = []
    for e in validator.iter_errors(data):
        path = "/" + "/".join(str(p) for p in e.path)
        errs.append(f"{path or '/'} {e.message}")
    return errs


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=ROOT / "philo.json")
    parser.add_argument("--schema", type=Path, default=ROOT / "philo.schema.json")
    parser.add_argument("--report", type=Path, default=ROOT / "GENERATION_REPORT.md")
    args = parser.parse_args()

    seances_cat = build_seance_catalog(RAW)
    philosophes, url_to_id, _ = build_philosophes(RAW, seances_cat)
    validated_ids = {p["id"] for p in philosophes}
    liens = build_liens(RAW, url_to_id, seances_cat, validated_ids)
    seances = collect_used_seances(philosophes, liens, seances_cat)

    now = datetime.now(TZ)
    # isoformat avec offset +01:00
    generated_at = now.isoformat(timespec="seconds")
    snapshot = {
        "schemaVersion": "1.0.0",
        "generatedFrom": (
            "Notion lecture seule (bases Philosophes collection://47e69b0a-2e46-4c9b-b1bb-515c727437b4, "
            "Liens d'influence collection://4287ac65-41cb-818a-b951-000b34609a96, "
            "Contre-Histoire collection://a00270d7-f0c5-499d-80fb-4489bc4a781d, "
            "Brève encyclopédie collection://ad49ec57-f721-4a81-af09-17f620b7f006). "
            "Filtre Statut = Validé (personnages et liens ; un lien n'est retenu que si De et Vers sont Validé). "
            "Généré par Phi-Chronos (generate_philo_snapshot.py). "
            "Ce n'est pas une fixture."
        ),
        "generatedAt": generated_at,
        "fixture": False,
        "description": (
            "Instantané des fiches et liens au statut Validé. "
            "Notion reste la source de vérité ; ce fichier est un artefact de build, jamais édité à la main."
        ),
        "philosophes": philosophes,
        "liens": liens,
        "seances": seances,
    }

    schema_errors = validate_schema(snapshot, args.schema) if args.schema.exists() else ["schéma absent"]
    integrity_errors = assert_integrity(snapshot)
    ok = not schema_errors and not integrity_errors

    typo = Counter(l["typologie"] for l in liens)
    report = []
    report.append(f"# Rapport de génération — {generated_at} (Europe/Luxembourg, UTC+1)")
    report.append("")
    report.append(f"- Fichier : `{args.out}`")
    report.append(f"- Validité schéma : {'OK' if not schema_errors else 'ÉCHEC'}")
    report.append(f"- Intégrité : {'OK' if not integrity_errors else 'ÉCHEC'}")
    report.append(f"- Philosophes Validé : {len(philosophes)}")
    report.append(
        f"- Liens retenus : {len(liens)} "
        f"(Onfray explicite {typo.get('Onfray explicite', 0)}, "
        f"Onfray implicite (suggéré) {typo.get('Onfray implicite (suggéré)', 0)}, "
        f"Historique externe {typo.get('Historique externe', 0)})"
    )
    report.append(f"- Séances du catalogue (citées ou liées) : {len(seances)}")
    report.append("")
    report.append("## Liens exclus")
    if EXCLUDED_LINKS:
        for item in EXCLUDED_LINKS:
            report.append(f"- {item['intitule']} ({item['url']}) — {item['raison']}")
    else:
        report.append("- Aucun.")
    report.append("")
    report.append("## Notes")
    for n in NOTES:
        report.append(f"- {n}")
    if not NOTES:
        report.append("- Aucune.")
    report.append("")
    report.append("## Avertissements")
    for n in WARNINGS:
        report.append(f"- {n}")
    if not WARNINGS:
        report.append("- Aucun.")
    if schema_errors:
        report.append("")
        report.append("## Erreurs de schéma")
        for e in schema_errors:
            report.append(f"- {e}")
    if integrity_errors:
        report.append("")
        report.append("## Erreurs d'intégrité")
        for e in integrity_errors:
            report.append(f"- {e}")
    args.report.write_text("\n".join(report) + "\n", encoding="utf-8")

    if not ok:
        sys.stderr.write("Validation échouée. Voir " + str(args.report) + "\n")
        for e in schema_errors + integrity_errors:
            sys.stderr.write("  - " + e + "\n")
        # écrire quand même une copie d'échec pour débogage
        fail_path = args.out.with_suffix(".invalid.json")
        fail_path.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        return 1

    args.out.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"Écrit {args.out} ({len(philosophes)} philosophes, {len(liens)} liens, {len(seances)} séances)."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
