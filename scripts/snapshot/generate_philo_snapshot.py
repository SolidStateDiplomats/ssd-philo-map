#!/usr/bin/env python3
"""
Génère l'instantané refondu (schemaVersion 1.1.0) depuis un dump lecture seule de Notion.

Ne modifie pas Notion. Ne pousse pas dans Git. Sortie par défaut : data/ à côté de ce script
(ou --out-dir).

Entrées (dossier raw/, relatif à ce script) :
  - philosophes_view_p1.json, philosophes_view_p2.json, philosophes_view_p3.json
  - idees_valides_sql.json, positions_valides_sql.json, citations_valides_sql.json
  - liens_view_p1.json, liens_view_p2.json
  - pages/<Nom>.md (corps des fiches dont on dispose)
  - catalogues de séances : optionnellement fournis, sinon lus depuis
    /workspace/phi-chronos/data/inventory_conferences.json et inventory_encyclopedie.json
    et /workspace/phi-chronos/snapshot/raw/seances_*.json
  - ancien philo.json (optionnel) pour reprendre résumé (si Présentation est vide) / rôles des fiches non refondues

Usage :
  python3 generate_philo_snapshot.py
  python3 generate_philo_snapshot.py --out-dir data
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
SCHEMA_VERSION = "1.1.0"

HORLOGE = re.compile(r"^(?:[0-9]{1,2}:)?[0-9]{1,2}:[0-9]{2}$")
DATE_ISO = re.compile(r"^-?[0-9]{4}-[0-9]{2}-[0-9]{2}$")
QID = re.compile(r"Q[1-9][0-9]*")
PAGE_ID = re.compile(r"([0-9a-f]{32})", re.I)
MENTION = re.compile(
    r'<mention url="(https://(?:app\.notion\.com|www\.notion\.so)/[^"]+)">([^<]*)</mention>',
    re.I,
)
ALIGNER = re.compile(r"^\s*à\s+aligner\s*$", re.I)

REFONDUS_NOMS = {
    "Démocrite",
    "Platon",
    "Épicure",
    "Sénèque",
    "Augustin",
    "La Mettrie",
    "Helvétius",
    "Marx",
    "Nietzsche",
    "Freud",
}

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
SOUS_TYPES = {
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
MOIS = [
    "", "janvier", "février", "mars", "avril", "mai", "juin",
    "juillet", "août", "septembre", "octobre", "novembre", "décembre",
]

NOTES: list[str] = []
WARNINGS: list[str] = []
EXCLUDED_LINKS: list[dict[str, str]] = []
MISSING: list[str] = []
GAPS: list[str] = []
UNPUBLISHED: list[dict[str, str]] = []


def log_note(msg: str) -> None:
    NOTES.append(msg)


def log_warn(msg: str) -> None:
    WARNINGS.append(msg)


def log_missing(msg: str) -> None:
    MISSING.append(msg)


def est_publiable(refondu: bool, resume: str | None) -> bool:
    """Règle déterministe : publier une fiche Validé seulement si elle est refondue ou si le résumé est non vide."""
    return bool(refondu) or bool((resume or "").strip())


def lookup_seance_courte(seance: dict[str, Any] | None, catalog: dict[str, Any]) -> dict[str, Any] | None:
    if not seance:
        return None
    titre = seance.get("titre")
    numero = seance.get("numero")
    volume = seance.get("volume")
    candidates: list[dict[str, Any]] = []
    seen: set[str] = set()
    for info in catalog["by_url"].values():
        sid = info.get("id")
        if not sid or sid in seen:
            continue
        if numero is not None and info.get("ordre") != numero:
            continue
        if titre and info.get("titre") != titre:
            continue
        if volume is not None and info.get("volume") is not None and info.get("volume") != volume:
            continue
        seen.add(sid)
        candidates.append(info)
    if len(candidates) == 1:
        return candidates[0]
    if volume is not None:
        hit = [c for c in candidates if c.get("volume") == volume]
        if len(hit) == 1:
            return hit[0]
    return None


def page_id(url: str | None) -> str | None:
    if not url:
        return None
    compact = re.sub(r"[^0-9a-f]", "", str(url).lower())
    # last 32 hex chars (handles padded paths)
    if len(compact) >= 32:
        # prefer a 32-char run after 'com' noise stripped; take the last 32 of hex-only
        # URLs are like https://app.notion.com/p/40d7ac6541cb8149bf78e7fdf2cde82c
        m = PAGE_ID.search(str(url).lower().replace("-", ""))
        # also try dashed uuids
    m2 = re.search(
        r"([0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12})",
        str(url).lower(),
    )
    if m2:
        return re.sub(r"[^0-9a-f]", "", m2.group(1))
    m = PAGE_ID.search(str(url).lower().replace("-", ""))
    return m.group(1) if m else None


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
    if value is None or value == "":
        return []
    if isinstance(value, list):
        return value
    if isinstance(value, str):
        s = value.strip()
        if not s:
            return []
        if s.startswith("["):
            try:
                parsed = json.loads(s)
                return parsed if isinstance(parsed, list) else [parsed]
            except json.JSONDecodeError:
                return [value]
        return [value]
    return [value]


def url_list(value: Any) -> list[str]:
    out: list[str] = []
    for item in as_list(value):
        if isinstance(item, dict):
            item = item.get("url") or item.get("notion_url") or item.get("href")
        if item:
            out.append(str(item))
    return out


def empty_to_none(value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, str) and not value.strip():
        return None
    return value


def clean_text(text: str | None) -> str:
    if not text:
        return ""
    t = str(text)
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
    parts = re.split(r"(?m)^(## .+)$", body)
    sections: dict[str, str] = {}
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
            return val
    return ""


def pad_date(value: str | None) -> str | None:
    if not value:
        return None
    d = str(value)[:10]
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
        return f"{int(d)} {MOIS[int(m)]} {int(y)}"
    if precision == "mois" and date and annee > 0:
        y, m, _ = date.split("-")
        return f"{MOIS[int(m)]} {int(y)}"
    if precision == "décennie":
        return f"v. {abs_y}{suffix}"
    if precision == "siècle":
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
    year = int(float(annee))
    ev: dict[str, Any] = {"annee": year, "precision": precision}
    d = pad_date(date_raw if isinstance(date_raw, str) else None)
    if d and year > 0:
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


def parse_horloge(value: Any) -> str | None:
    if not value:
        return None
    v = str(value).strip()
    if ALIGNER.match(v) or v.lower() in {"a aligner", "n/a"}:
        return None
    return v if HORLOGE.match(v) else None


def split_residences(text: Any) -> list[str] | None:
    value = empty_to_none(text)
    if value is None:
        return None
    s = clean_text(str(value))
    if not s:
        return None
    parts = re.split(r"\s+[—–]\s+", s)
    parts = [p.strip(" \t-") for p in parts if p.strip(" \t-")]
    return parts or None


def unique_id(base: str, used: set[str]) -> str:
    if base not in used:
        used.add(base)
        return base
    i = 2
    while f"{base}-{i}" in used:
        i += 1
    out = f"{base}-{i}"
    used.add(out)
    return out


def results_of(*paths: Path) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    seen: set[str] = set()
    for path in paths:
        if not path.exists():
            log_warn(f"fichier manquant: {path}")
            continue
        data = load_json(path)
        for row in data.get("results") or []:
            key = row.get("url") or json.dumps(row, sort_keys=True, ensure_ascii=False)
            if key in seen:
                continue
            seen.add(key)
            rows.append(row)
    return rows


def year_from_saison(value: Any) -> int | None:
    if not value:
        return None
    m = re.search(r"(19|20)\d{2}", str(value))
    return int(m.group(0)) if m else None


def volume_int(value: Any) -> int | None:
    if value is None or value == "":
        return None
    if isinstance(value, (int, float)):
        return int(value)
    m = re.match(r"^\s*(\d+)", str(value))
    return int(m.group(1)) if m else None


# ---------------------------------------------------------------------------
# Séances
# ---------------------------------------------------------------------------

def load_deleted_seances(raw_dir: Path) -> dict[str, dict[str, Any]]:
    path = raw_dir / "seances_supprimees.json"
    out: dict[str, dict[str, Any]] = {}
    if not path.exists():
        return out
    for row in load_json(path).get("seances") or []:
        pid = row.get("page_id") or page_id(row.get("url"))
        if pid:
            out[pid] = row
    return out


def load_seance_catalog() -> dict[str, Any]:
    by_url: dict[str, dict[str, Any]] = {}
    by_corpus_ordre: dict[tuple[str, int], dict[str, Any]] = {}

    def add(info: dict[str, Any], urls: list[str]) -> None:
        for u in urls:
            pid = page_id(u)
            if pid:
                by_url[pid] = info
        if info.get("ordre") is not None and info.get("corpus"):
            by_corpus_ordre[(info["corpus"], int(info["ordre"]))] = info

    # Inventaires complets (30 nov. 2026)
    conf_path = Path("/workspace/phi-chronos/data/inventory_conferences.json")
    enc_path = Path("/workspace/phi-chronos/data/inventory_encyclopedie.json")
    if conf_path.exists():
        for row in load_json(conf_path).get("conferences") or []:
            ordre = row.get("ordre")
            info = {
                "id": f"ch-{int(ordre)}" if ordre is not None else None,
                "titre": row.get("titre"),
                "ordre": int(ordre) if ordre is not None else None,
                "corpus": "Contre-Histoire",
                "volume": volume_int(row.get("volume")),
                "anneeEnregistrement": year_from_saison(row.get("saison")),
            }
            add(info, [row.get("notion_url")] + url_list(row.get("url")))
    else:
        GAPS.append("inventory_conferences.json introuvable")

    if enc_path.exists():
        for row in load_json(enc_path).get("seances") or []:
            ordre = row.get("ordre")
            info = {
                "id": f"enc-{int(ordre)}" if ordre is not None else None,
                "titre": row.get("titre"),
                "ordre": int(ordre) if ordre is not None else None,
                "corpus": "Brève encyclopédie",
                "volume": volume_int(row.get("volume")),
                "anneeEnregistrement": year_from_saison(row.get("annee")),
            }
            add(info, [row.get("notion_url")] + url_list(row.get("url")))
    else:
        GAPS.append("inventory_encyclopedie.json introuvable")

    # Compléments live / vols 19-26
    for path, corpus, id_prefix, year_key in [
        (Path("/workspace/phi-chronos/snapshot/raw/seances_ch_live.json"), "Contre-Histoire", "ch", "Saison/Année"),
        (Path("/workspace/phi-chronos/snapshot/raw/seances_enc_live.json"), "Brève encyclopédie", "enc", "Année"),
        (Path("/workspace/phi-chronos/snapshot/raw/seances_ch_inventory_vol19_26.json"), "Contre-Histoire", "ch", "Saison/Année"),
    ]:
        if not path.exists():
            continue
        data = load_json(path)
        rows = data if isinstance(data, list) else data.get("results") or data.get("seances") or data.get("conferences") or []
        for row in rows:
            ordre = row.get("Ordre") or row.get("ordre")
            titre = row.get("Titre") or row.get("titre")
            url = row.get("url") or row.get("notion_url") or row.get("notionUrl")
            pid = page_id(url)
            if not pid:
                continue
            if pid in by_url:
                continue
            year_val = row.get(year_key) or row.get("saison") or row.get("annee") or row.get("Année")
            info = {
                "id": f"{id_prefix}-{int(ordre)}" if ordre is not None else None,
                "titre": titre,
                "ordre": int(ordre) if ordre is not None else None,
                "corpus": corpus,
                "volume": volume_int(row.get("Volume") or row.get("volume")),
                "anneeEnregistrement": year_from_saison(year_val),
            }
            add(info, [url])

    return {"by_url": by_url, "by_corpus_ordre": by_corpus_ordre}


def seance_ref(url: str | None, catalog: dict[str, Any], used: dict[str, dict[str, Any]]) -> dict[str, Any] | None:
    pid = page_id(url)
    if not pid:
        return None
    info = catalog["by_url"].get(pid)
    if not info or not info.get("id") or not info.get("titre"):
        return None
    public = {k: v for k, v in info.items() if v is not None}
    used[info["id"]] = public
    return public


def seance_short(info: dict[str, Any] | None) -> dict[str, Any] | None:
    if not info:
        return None
    out: dict[str, Any] = {}
    if info.get("volume") is not None:
        out["volume"] = info["volume"]
    if info.get("ordre") is not None:
        out["numero"] = info["ordre"]
    if info.get("titre"):
        out["titre"] = info["titre"]
    return out or None


def strip_notion_keys(obj: Any) -> Any:
    if isinstance(obj, dict):
        return {
            k: strip_notion_keys(v)
            for k, v in obj.items()
            if k not in {"notionUrl", "notion_url", "url"} and "notion" not in k.lower()
        }
    if isinstance(obj, list):
        return [strip_notion_keys(x) for x in obj]
    return obj


# ---------------------------------------------------------------------------
# Build
# ---------------------------------------------------------------------------

def build(out_dir: Path, raw_dir: Path) -> dict[str, Any]:
    generated_at = datetime.now(TZ).isoformat(timespec="seconds")
    catalog = load_seance_catalog()
    deleted_seances = load_deleted_seances(raw_dir)
    used_seances: dict[str, dict[str, Any]] = {}

    idee_rows = results_of(raw_dir / "idees_valides_sql.json")
    pos_rows = results_of(raw_dir / "positions_valides_sql.json")
    cit_rows = results_of(raw_dir / "citations_valides_sql.json")
    philo_rows = results_of(
        raw_dir / "philosophes_view_p1.json",
        raw_dir / "philosophes_view_p2.json",
        raw_dir / "philosophes_view_p3.json",
    )
    lien_rows = results_of(raw_dir / "liens_view_p1.json", raw_dir / "liens_view_p2.json")

    # Filtre Validé (les dumps idées/positions/citations le sont déjà)
    philo_rows = [r for r in philo_rows if r.get("Statut") == "Validé"]
    lien_rows = [r for r in lien_rows if r.get("Statut") == "Validé"]
    idee_rows = [r for r in idee_rows if r.get("Statut") == "Validé"]
    pos_rows = [r for r in pos_rows if r.get("Statut") == "Validé"]
    cit_rows = [r for r in cit_rows if r.get("Statut") == "Validé"]

    # Ancien instantané : champs de corps déjà extraits
    old_by_nom: dict[str, dict[str, Any]] = {}
    old_path = Path("/workspace/phi-chronos/snapshot/philo.json")
    if old_path.exists():
        for p in load_json(old_path).get("philosophes") or []:
            old_by_nom[p["nom"]] = p

    # Corps markdown disponibles
    bodies: dict[str, dict[str, str]] = {}
    pages_dir = raw_dir / "pages"
    if pages_dir.exists():
        for md in pages_dir.glob("*.md"):
            bodies[md.stem] = split_sections(md.read_text(encoding="utf-8"))

    # --- Philosophes : slugs et index d'URL ---
    philo_by_pid: dict[str, dict[str, Any]] = {}
    slug_used: set[str] = set()
    # Préserver les slugs déjà publiés
    old_slug_by_nom = {p["nom"]: p["id"] for p in old_by_nom.values()}
    philo_meta: list[dict[str, Any]] = []
    for row in philo_rows:
        nom = (row.get("Nom") or "").strip()
        if not nom:
            log_warn("philosophe sans nom, ignoré")
            continue
        pid = page_id(row.get("url"))
        if not pid:
            log_warn(f"{nom}: URL sans identifiant, ignoré")
            continue
        if nom in old_slug_by_nom:
            slug = old_slug_by_nom[nom]
        else:
            slug = unique_id(slugify(nom), slug_used)
        slug_used.add(slug)
        meta = {"row": row, "nom": nom, "slug": slug, "pid": pid, "refondu": nom in REFONDUS_NOMS}
        philo_by_pid[pid] = meta
        philo_meta.append(meta)

    # --- Idées ---
    idee_by_pid: dict[str, dict[str, Any]] = {}
    idee_used: set[str] = set()
    idees_out: list[dict[str, Any]] = []
    for row in idee_rows:
        nom = (row.get("Nom") or "").strip()
        pid = page_id(row.get("url"))
        if not nom or not pid:
            log_warn(f"idée incomplète: {row.get('url')}")
            continue
        slug = unique_id(slugify(nom), idee_used)
        idee_by_pid[pid] = {"row": row, "nom": nom, "slug": slug, "pid": pid}

    def idee_ids_from(value: Any) -> list[str]:
        ids: list[str] = []
        for u in url_list(value):
            rec = idee_by_pid.get(page_id(u) or "")
            if rec:
                ids.append(rec["slug"])
            else:
                log_missing(f"idée liée non Validé ou inconnue: {u}")
        return list(dict.fromkeys(ids))

    # --- Positions (après idées + philosophes) ---
    pos_by_pid: dict[str, dict[str, Any]] = {}
    pos_used: set[str] = set()
    positions_kept: list[dict[str, Any]] = []
    for row in pos_rows:
        pid = page_id(row.get("url"))
        philo_urls = url_list(row.get("Philosophe"))
        idee_urls = url_list(row.get("Idée"))
        pref = philo_by_pid.get(page_id(philo_urls[0]) or "") if philo_urls else None
        iref = idee_by_pid.get(page_id(idee_urls[0]) or "") if idee_urls else None
        intitule = row.get("Intitulé") or ""
        if not pref or not iref:
            log_missing(f"position exclue (extrémité non Validé): {intitule}")
            continue
        if not pid:
            log_warn(f"position sans id: {intitule}")
            continue
        oid = unique_id(f"pos-{pref['slug']}-{iref['slug']}", pos_used)
        rec = {"row": row, "id": oid, "pid": pid, "philo": pref, "idee": iref}
        pos_by_pid[pid] = rec
        positions_kept.append(rec)

    def pos_id_from(value: Any) -> str | None:
        urls = url_list(value)
        if not urls:
            return None
        rec = pos_by_pid.get(page_id(urls[0]) or "")
        return rec["id"] if rec else None

    # --- Citations ---
    cit_by_pid: dict[str, dict[str, Any]] = {}
    cit_used: set[str] = set()
    citations_out: list[dict[str, Any]] = []
    for row in cit_rows:
        pid = page_id(row.get("url"))
        intitule = (row.get("Intitulé") or "").strip()
        philo_urls = url_list(row.get("Philosophe"))
        pref = philo_by_pid.get(page_id(philo_urls[0]) or "") if philo_urls else None
        if not pref:
            log_missing(f"citation exclue (philosophe non Validé): {intitule}")
            continue
        idee_ids = idee_ids_from(row.get("Idées"))
        pos_id = pos_id_from(row.get("Position"))
        # Si une position est liée mais non retenue, on le signale et on omet le rattachement
        if url_list(row.get("Position")) and not pos_id:
            log_missing(f"citation {intitule}: position liée absente des positions Validé")
        ch_urls = url_list(row.get("Séance CH"))
        enc_urls = url_list(row.get("Séance Encyclopédie"))
        info = None
        if ch_urls:
            info = seance_ref(ch_urls[0], catalog, used_seances)
            if not info:
                log_missing(f"citation {intitule}: séance CH inconnue ({ch_urls[0]})")
        if enc_urls:
            info_enc = seance_ref(enc_urls[0], catalog, used_seances)
            if not info_enc:
                log_missing(f"citation {intitule}: séance Encyclopédie inconnue ({enc_urls[0]})")
            else:
                info = info or info_enc
        debut_raw = empty_to_none(row.get("Minutage début"))
        fin_raw = empty_to_none(row.get("Minutage fin"))
        debut = parse_horloge(debut_raw)
        fin = parse_horloge(fin_raw)
        if debut_raw and not debut:
            if "aligner" in str(debut_raw).lower():
                log_note(f"citation {intitule}: minutage début « à aligner » → null")
            else:
                log_warn(f"citation {intitule}: minutage début non horloge ({debut_raw!r}) → null")
        if fin_raw and not fin:
            if "aligner" in str(fin_raw).lower():
                log_note(f"citation {intitule}: minutage fin « à aligner » → null")
            else:
                log_warn(f"citation {intitule}: minutage fin non horloge ({fin_raw!r}) → null")
        cid = unique_id("cit-" + slugify(intitule or f"{pref['slug']}-citation"), cit_used)
        texte = row.get("Texte verbatim")
        # Verbatim non corrigé : on ne fait que normaliser les espaces de bord, pas le contenu.
        texte = "" if texte is None else str(texte).replace("\u00a0", " ").strip()
        cit = {
            "id": cid,
            "texte": texte,
            "contexte": empty_to_none(clean_text(row.get("Contexte"))),
            "locuteur": empty_to_none(row.get("Locuteur")),
            "philosopheId": pref["slug"],
            "ideeIds": idee_ids,
            "positionId": pos_id,
            "seance": seance_short(info),
            "minutageDebut": debut,
            "minutageFin": fin,
        }
        if pid:
            cit_by_pid[pid] = {"id": cid, "row": row, "philo": pref}
        citations_out.append(cit)

    # citation ids par position / philosophe
    cits_by_pos: dict[str, list[str]] = {}
    cits_by_philo: dict[str, list[str]] = {}
    for cit in citations_out:
        cits_by_philo.setdefault(cit["philosopheId"], []).append(cit["id"])
        if cit.get("positionId"):
            cits_by_pos.setdefault(cit["positionId"], []).append(cit["id"])
    # aussi depuis la relation inverse sur la position
    for rec in positions_kept:
        for u in url_list(rec["row"].get("Citations")):
            cref = cit_by_pid.get(page_id(u) or "")
            if cref:
                cits_by_pos.setdefault(rec["id"], [])
                if cref["id"] not in cits_by_pos[rec["id"]]:
                    cits_by_pos[rec["id"]].append(cref["id"])

    # Positions publiables (objets imbriqués + index)
    def build_position(rec: dict[str, Any]) -> dict[str, Any]:
        row = rec["row"]
        repond = pos_id_from(row.get("Répond à"))
        if url_list(row.get("Répond à")) and not repond:
            log_missing(f"{row.get('Intitulé')}: « Répond à » pointe vers une position non retenue")
        ordre = row.get("Ordre d'affichage")
        if ordre is not None:
            ordre = int(float(ordre))
        out = {
            "id": rec["id"],
            "ideeId": rec["idee"]["slug"],
            "these": empty_to_none(clean_text(row.get("Thèse"))),
            "maniere": empty_to_none(row.get("Manière d'aborder")),
            "manierePrecision": empty_to_none(clean_text(row.get("Manière d'aborder (précision)"))),
            "role": empty_to_none(row.get("Rôle")),
            "regardOnfray": empty_to_none(clean_text(row.get("Regard d'Onfray"))),
            "valeur": empty_to_none(row.get("Valeur")),
            "ordre": ordre,
            "repondA": repond,
            "citationIds": cits_by_pos.get(rec["id"], []),
        }
        return out

    positions_by_philo: dict[str, list[dict[str, Any]]] = {}
    positions_by_idee: dict[str, list[str]] = {}
    philos_by_idee: dict[str, list[str]] = {}
    for rec in positions_kept:
        obj = build_position(rec)
        positions_by_philo.setdefault(rec["philo"]["slug"], []).append(obj)
        positions_by_idee.setdefault(rec["idee"]["slug"], []).append(rec["id"])
        philos_by_idee.setdefault(rec["idee"]["slug"], []).append(rec["philo"]["slug"])

    for slug, lst in positions_by_philo.items():
        lst.sort(key=lambda p: (p["ordre"] is None, p["ordre"] if p["ordre"] is not None else 0, p["id"]))

    # --- Idées publiées ---
    for rec in sorted(idee_by_pid.values(), key=lambda r: r["slug"]):
        row = rec["row"]
        parent_ids = idee_ids_from(row.get("Idée parente"))
        voisines = list(dict.fromkeys(
            idee_ids_from(row.get("Idées voisines")) + idee_ids_from(row.get("Voisines de"))
        ))
        opposees = list(dict.fromkeys(
            idee_ids_from(row.get("Idées opposées")) + idee_ids_from(row.get("Opposées de"))
        ))
        # ne pas se citer soi-même
        voisines = [i for i in voisines if i != rec["slug"]]
        opposees = [i for i in opposees if i != rec["slug"]]
        premiere = row.get("Première apparition")
        if premiere is not None:
            premiere = int(float(premiere))
        idees_out.append({
            "id": rec["slug"],
            "slug": rec["slug"],
            "nom": rec["nom"],
            "definition": empty_to_none(clean_text(row.get("Définition selon Onfray"))),
            "domaines": as_list(row.get("Domaine")),
            "premiereApparition": premiere,
            "evolution": empty_to_none(clean_text(row.get("Évolution chronologique"))),
            "parentId": parent_ids[0] if parent_ids else None,
            "voisinesIds": voisines,
            "opposeesIds": opposees,
            "positionIds": positions_by_idee.get(rec["slug"], []),
            "philosopheIds": list(dict.fromkeys(philos_by_idee.get(rec["slug"], []))),
        })

    # --- Philosophes publiés ---
    def presence_of(row: dict[str, Any]) -> list[str]:
        pres = [p for p in as_list(row.get("Présence corpus")) if p]
        if pres:
            return list(dict.fromkeys(pres))
        inferred: list[str] = []
        if url_list(row.get("Fiches Contre-Histoire")):
            inferred.append("Contre-Histoire")
        if url_list(row.get("Fiches Brève encyclopédie")):
            inferred.append("Brève encyclopédie")
        if inferred:
            log_note(f"{row.get('Nom')}: Présence corpus vide, inférée des fiches liées ({', '.join(inferred)})")
        return inferred

    def roles_from_old(old: dict[str, Any] | None) -> list[dict[str, Any]]:
        if not old:
            return []
        out = []
        for role in old.get("rolesParSeance") or []:
            r = strip_notion_keys(role)
            # rattacher la séance au catalogue publié
            sid = r.get("seanceId")
            if sid and sid in used_seances:
                pass
            elif r.get("ordre") is not None and r.get("corpus"):
                info = catalog["by_corpus_ordre"].get((r["corpus"], int(r["ordre"])))
                if info and info.get("id"):
                    r["seanceId"] = info["id"]
                    used_seances[info["id"]] = {k: v for k, v in info.items() if v is not None}
            out.append(r)
        return out

    def citations_from_old(old: dict[str, Any] | None) -> list[dict[str, Any]]:
        if not old:
            return []
        out = []
        for cit in old.get("citations") or []:
            c = strip_notion_keys(cit)
            # ne pas republier une note de minutage « à aligner »
            if isinstance(c.get("note"), str) and "aligner" in c["note"].lower():
                c.pop("note", None)
            out.append(c)
        return out

    philosophes_out: list[dict[str, Any]] = []
    for meta in sorted(philo_meta, key=lambda m: (m["row"].get("Rang chronologique") is None, m["row"].get("Rang chronologique") or 0, m["slug"])):
        row = meta["row"]
        nom = meta["nom"]
        slug = meta["slug"]
        refondu = meta["refondu"]
        old = old_by_nom.get(nom)
        body = bodies.get(nom) or {}

        qid, wurl = extract_qid_and_url(row.get("Identifiant Wikidata"))
        wiki = empty_to_none(row.get("URL Wikipédia (FR)"))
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

        ch_urls = url_list(row.get("Fiches Contre-Histoire"))
        enc_urls = url_list(row.get("Fiches Brève encyclopédie"))

        presentation = empty_to_none(clean_text(row.get("Présentation")))
        contexte = empty_to_none(clean_text(row.get("Contexte")))
        projet = empty_to_none(clean_text(row.get("Projet philosophique selon Onfray")))
        jugement = empty_to_none(clean_text(row.get("Jugement d'Onfray")))
        periode = empty_to_none(row.get("Période"))
        region = empty_to_none(clean_text(row.get("Région principale")))
        pays = empty_to_none(clean_text(row.get("Pays principal")))
        residences = split_residences(row.get("Pays/villes de résidence")) if refondu or empty_to_none(row.get("Pays/villes de résidence")) else None
        volume_ch = empty_to_none(row.get("Volume Contre-Histoire"))
        rang = row.get("Rang chronologique")
        if rang is not None:
            rang = int(float(rang))

        if not refondu:
            # Ne rien inventer : null si le champ n'est pas renseigné
            if not periode:
                periode = None
            if not region:
                region = None
            if not pays:
                pays = None
            if not residences:
                residences = None
            if not volume_ch:
                volume_ch = None
            if rang is None:
                rang = None

        if refondu:
            resume = presentation or ""
            pensee = clean_text(find_section(body, "Idées et manière de les traiter"))
            jugements = jugement or ""
            citations_fiche: list[Any] = []
            roles = roles_from_old(old)
            if not roles and body:
                log_note(f"{nom}: rôles par séance non repris d'un instantané antérieur (fiche refondue, section résumée)")
        else:
            # Pour les fiches Validé, le champ Présentation (rédigé par Saga) prime
            # sur le résumé repris d'un instantané antérieur. Rien n'est inventé :
            # si les deux sont vides, la fiche reste non publiée.
            resume = presentation or (old or {}).get("resume") or ""
            pensee = (old or {}).get("penseeSelonOnfray") or ""
            jugements = (old or {}).get("jugements") or ""
            citations_fiche = citations_from_old(old)
            roles = roles_from_old(old)

        if not est_publiable(refondu, resume):
            UNPUBLISHED.append({"nom": nom, "slug": slug, "motif": "corps non relu"})
            continue

        # Les relations Fiches servent au comptage et au diagnostic ;
        # elles n'alimentent pas à elles seules le catalogue publié.
        _diag_seances: dict[str, dict[str, Any]] = {}
        for u in ch_urls + enc_urls:
            if not seance_ref(u, catalog, _diag_seances):
                deleted = deleted_seances.get(page_id(u) or "")
                if deleted:
                    log_missing(
                        f"{nom}: encore liée à une séance supprimée (corbeille) : "
                        f"{deleted.get('titre')} "
                        f"({'CH' if deleted.get('corpus')=='Contre-Histoire' else 'ENCY'} "
                        f"{deleted.get('ordre')}, vol. {deleted.get('volume')}). "
                        "Non publiée dans le catalogue."
                    )
                else:
                    log_missing(f"{nom}: fiche liée absente du catalogue des séances (id interne {page_id(u)})")

        # Contrôle des 10 fiches refondues : champs attendus
        if refondu:
            for label, val in [
                ("Période", periode),
                ("Région principale", region),
                ("Pays principal", pays),
                ("Pays/villes de résidence", residences),
                ("Volume Contre-Histoire", volume_ch),
                ("Rang chronologique", rang),
                ("Présentation", presentation),
                ("Contexte", contexte),
                ("Projet philosophique selon Onfray", projet),
                ("Jugement d'Onfray", jugement),
            ]:
                if val is None or val == "" or val == []:
                    log_missing(f"{nom} (refondu): champ vide: {label}")

        person: dict[str, Any] = {
            "id": slug,
            "nom": nom,
            "nomNormalise": (row.get("Nom normalisé") or "").strip() or nom,
            "variantes": as_list(row.get("Variantes de graphie")),
            "ecole": as_list(row.get("École / courant")),
            "statut": "Validé",
            "confiance": row.get("Confiance (personnage)") or "haute",
            "roleCorpus": row.get("Rôle dans le corpus") or "à classer",
            "presenceCorpus": presence_of(row),
            "resume": resume,
            "penseeSelonOnfray": pensee,
            "jugements": jugements,
            "citations": citations_fiche,
            "rolesParSeance": roles,
            "nFichesLiees": len(ch_urls) + len(enc_urls),
            "refondu": refondu,
            "periode": periode,
            "regionPrincipale": region,
            "paysPrincipal": pays,
            "residences": residences,
            "volumeCH": volume_ch,
            "rangChronologique": rang,
            "presentation": presentation,
            "contexte": contexte,
            "projetPhilosophique": projet,
            "jugementOnfray": jugement,
            "positions": positions_by_philo.get(slug, []),
            "citationIds": cits_by_philo.get(slug, []),
        }
        if naissance:
            person["naissance"] = naissance
        if mort:
            person["mort"] = mort
        lieu_n = empty_to_none(clean_text(row.get("Lieu de naissance")))
        lieu_m = empty_to_none(clean_text(row.get("Lieu de mort")))
        if lieu_n:
            person["lieuNaissance"] = lieu_n
        if lieu_m:
            person["lieuMort"] = lieu_m
        if qid:
            person["wikidataQid"] = qid
        if wurl:
            person["wikidataUrl"] = wurl
        if wiki:
            person["wikipediaUrl"] = wiki
        src = empty_to_none(row.get("Source identifiants"))
        if src:
            person["source"] = src
        consult = pad_date(row.get("date:Date de consultation source:start"))
        if consult:
            person["dateConsultation"] = consult
        # portrait : uniquement si un fichier est réellement présent ; droits inconnus → on omet
        if row.get("Portrait"):
            log_note(f"{nom}: propriété Portrait renseignée mais droits non vérifiés, champ omis")
        philosophes_out.append(person)

    published_slugs = {p["id"] for p in philosophes_out}
    UNPUBLISHED.sort(key=lambda x: x["nom"].casefold())

    # Citations, idées et positions : uniquement celles des philosophes publiés
    citations_out = [c for c in citations_out if c.get("philosopheId") in published_slugs]
    published_cit_ids = {c["id"] for c in citations_out}
    published_pos_ids = {pos["id"] for p in philosophes_out for pos in p.get("positions") or []}

    for person in philosophes_out:
        person["citationIds"] = [cid for cid in person.get("citationIds") or [] if cid in published_cit_ids]
        for pos in person.get("positions") or []:
            pos["citationIds"] = [cid for cid in pos.get("citationIds") or [] if cid in published_cit_ids]
            if pos.get("repondA") and pos["repondA"] not in published_pos_ids:
                log_missing(f"{person['nom']}: position {pos['id']} « Répond à » {pos['repondA']} hors sous-ensemble publié ; lien retiré")
                pos["repondA"] = None

    idees_filtrees: list[dict[str, Any]] = []
    for idee in idees_out:
        idee["philosopheIds"] = [i for i in idee.get("philosopheIds") or [] if i in published_slugs]
        idee["positionIds"] = [i for i in idee.get("positionIds") or [] if i in published_pos_ids]
        if idee["philosopheIds"] or idee["positionIds"]:
            idees_filtrees.append(idee)
    published_idee_ids = {i["id"] for i in idees_filtrees}
    for idee in idees_filtrees:
        if idee.get("parentId") and idee["parentId"] not in published_idee_ids:
            idee["parentId"] = None
        idee["voisinesIds"] = [i for i in idee.get("voisinesIds") or [] if i in published_idee_ids]
        idee["opposeesIds"] = [i for i in idee.get("opposeesIds") or [] if i in published_idee_ids]
    idees_out = idees_filtrees

    for cit in citations_out:
        cit["ideeIds"] = [i for i in cit.get("ideeIds") or [] if i in published_idee_ids]
        if cit.get("positionId") and cit["positionId"] not in published_pos_ids:
            cit["positionId"] = None

    # --- Liens ---
    lien_ids_used: set[str] = set()
    liens_out: list[dict[str, Any]] = []
    for row in lien_rows:
        intitule = row.get("Intitulé") or ""
        typologie = row.get("Typologie")
        if typologie not in TYPOLOGIES:
            EXCLUDED_LINKS.append({"intitule": intitule, "raison": f"typologie inconnue: {typologie}"})
            continue
        de_urls = url_list(row.get("De"))
        vers_urls = url_list(row.get("Vers"))
        de = philo_by_pid.get(page_id(de_urls[0]) or "") if de_urls else None
        vers = philo_by_pid.get(page_id(vers_urls[0]) or "") if vers_urls else None
        if not de or not vers:
            EXCLUDED_LINKS.append({
                "intitule": intitule,
                "raison": "une extrémité n'est pas Validé",
            })
            continue
        if de["slug"] not in published_slugs or vers["slug"] not in published_slugs:
            EXCLUDED_LINKS.append({
                "intitule": intitule,
                "raison": "une extrémité Validé n'est pas publiée (corps non relu)",
            })
            continue
        sous_ok: list[str] = []
        for s in as_list(row.get("Sous-type")):
            if s in SOUS_TYPES:
                sous_ok.append(s)
            elif s:
                sous_ok.append("autre")
        sous_ok = list(dict.fromkeys(sous_ok))
        ch_urls = url_list(row.get("Séance CH"))
        enc_urls = url_list(row.get("Séance Encyclopédie"))
        ref_ch = seance_ref(ch_urls[0], catalog, used_seances) if ch_urls else None
        ref_enc = seance_ref(enc_urls[0], catalog, used_seances) if enc_urls else None
        if ch_urls and not ref_ch:
            log_missing(f"lien {intitule}: séance CH inconnue")
        if enc_urls and not ref_enc:
            log_missing(f"lien {intitule}: séance Encyclopédie inconnue")
        ordre_for_id = (ref_ch or {}).get("ordre") or (ref_enc or {}).get("ordre")
        if ordre_for_id is not None:
            suffix = str(int(ordre_for_id))
        elif typologie == "Historique externe":
            suffix = "historique"
        elif typologie.startswith("Onfray implicite"):
            suffix = "implicite"
        else:
            suffix = None
        base = f"lien-{de['slug']}-{vers['slug']}" + (f"-{suffix}" if suffix else "")
        lid = unique_id(base, lien_ids_used)
        src_raw = row.get("Source du fait")
        source = SOURCE_FAIT.get(src_raw)
        if not source:
            EXCLUDED_LINKS.append({"intitule": intitule, "raison": f"source du fait inconnue: {src_raw}"})
            continue
        lien: dict[str, Any] = {
            "id": lid,
            "de": de["slug"],
            "vers": vers["slug"],
            "typologie": typologie,
            "sousType": sous_ok,
            "confiance": row.get("Confiance (lien)"),
            "statut": "Validé",
            "sourceDuFait": source,
        }
        if src_raw == "autre (à préciser)":
            lien["sourcePrecision"] = "autre (à préciser)"
        marqueur = clean_text(row.get("Marqueur linguistique"))
        if marqueur:
            lien["marqueur"] = marqueur
        citation = clean_text(row.get("Citation"))
        if citation:
            lien["citation"] = citation
        commentaire = clean_text(row.get("Commentaire"))
        if commentaire:
            lien["commentaire"] = commentaire
        if ref_ch:
            lien["seanceContreHistoire"] = {
                k: v for k, v in ref_ch.items() if k in {"id", "titre", "ordre", "volume"} and v is not None
            }
        if ref_enc:
            lien["seanceEncyclopedie"] = {
                k: v for k, v in ref_enc.items() if k in {"id", "titre", "ordre", "volume"} and v is not None
            }
        debut = parse_horloge(row.get("Minutage début"))
        fin = parse_horloge(row.get("Minutage fin"))
        if row.get("Minutage début") and not debut:
            if "aligner" in str(row.get("Minutage début")).lower():
                log_note(f"lien {intitule}: minutage « à aligner » → null / omis")
            else:
                log_warn(f"lien {intitule}: minutage début non horloge ({row.get('Minutage début')!r})")
        if debut or fin:
            minutage = {}
            if debut:
                minutage["debut"] = debut
            if fin:
                minutage["fin"] = fin
            lien["minutage"] = minutage
        sec = row.get("Minutage (secondes)")
        if sec is not None and sec != "":
            try:
                lien["secondes"] = {"debut": float(sec)}
            except (TypeError, ValueError):
                log_warn(f"lien {intitule}: secondes invalides ({sec!r})")
        forme = clean_text(row.get("Forme ASR (si divergente)"))
        if forme:
            lien["formeAsr"] = forme
        liens_out.append(lien)

    liens_out.sort(key=lambda l: l["id"])
    typo_counts = Counter(l["typologie"] for l in liens_out)

    # Catalogue des séances : uniquement celles citées dans les rôles, citations
    # (fiche ou base Citations) et liens du sous-ensemble publié.
    used_seances = {}
    for person in philosophes_out:
        for role in person.get("rolesParSeance") or []:
            info = catalog["by_corpus_ordre"].get((role.get("corpus"), role.get("ordre"))) if role.get("ordre") is not None and role.get("corpus") else None
            if not info and role.get("seanceId"):
                # retomber sur une entrée déjà connue du catalogue
                for cand in catalog["by_url"].values():
                    if cand.get("id") == role["seanceId"]:
                        info = cand
                        break
            if info and info.get("id"):
                used_seances[info["id"]] = {k: v for k, v in info.items() if v is not None}
        for cit in person.get("citations") or []:
            info = None
            if cit.get("seanceId"):
                for cand in catalog["by_url"].values():
                    if cand.get("id") == cit["seanceId"]:
                        info = cand
                        break
            if not info:
                info = lookup_seance_courte(
                    {"titre": cit.get("seance"), "numero": cit.get("ordre"), "volume": None}
                    if isinstance(cit.get("seance"), str)
                    else None,
                    catalog,
                )
            if info and info.get("id"):
                used_seances[info["id"]] = {k: v for k, v in info.items() if v is not None}
    for cit in citations_out:
        info = lookup_seance_courte(cit.get("seance"), catalog)
        if info and info.get("id"):
            used_seances[info["id"]] = {k: v for k, v in info.items() if v is not None}
    for lien in liens_out:
        for key in ("seanceContreHistoire", "seanceEncyclopedie"):
            ref = lien.get(key) or {}
            sid = ref.get("id")
            if not sid:
                continue
            info = None
            for cand in catalog["by_url"].values():
                if cand.get("id") == sid:
                    info = cand
                    break
            if info and info.get("id"):
                used_seances[info["id"]] = {k: v for k, v in info.items() if v is not None}

    seances_out = []
    for sid, info in sorted(used_seances.items(), key=lambda kv: (0 if kv[1].get("corpus") == "Contre-Histoire" else 1, kv[1].get("ordre") or 0, kv[0])):
        item = {
            "id": info["id"],
            "titre": info["titre"],
            "corpus": info["corpus"],
        }
        if info.get("ordre") is not None:
            item["ordre"] = info["ordre"]
        if info.get("volume") is not None:
            item["volume"] = info["volume"]
        if info.get("anneeEnregistrement") is not None:
            item["anneeEnregistrement"] = info["anneeEnregistrement"]
        seances_out.append(item)

    generated_from = (
        "Export lecture seule des bases Philosophes, Idées, Positions, Citations, "
        "Liens d'influence, et catalogues de séances Contre-Histoire et Brève encyclopédie. "
        "Instantané schemaVersion 1.1.0, uniquement Statut = Validé, "
        "et seulement les fiches exploitables (refondues ou résumé non vide)."
    )
    description = (
        "Corpus des philosophes, idées, positions, citations et liens d'influence "
        "selon la lecture de Michel Onfray (Contre-histoire de la philosophie et "
        "Brève encyclopédie du monde). Une fiche Validé n'est publiée que si elle "
        "est refondue ou si son résumé est non vide. Dix fiches portent le drapeau "
        "refondu=true, avec période, région et positions imbriquées. Aucune URL "
        "d'espace de travail n'est publiée."
    )

    philo_doc = {
        "schemaVersion": SCHEMA_VERSION,
        "generatedFrom": generated_from,
        "generatedAt": generated_at,
        "fixture": False,
        "description": description,
        "philosophes": philosophes_out,
        "seances": seances_out,
    }
    idees_doc = {
        "schemaVersion": SCHEMA_VERSION,
        "generatedFrom": generated_from,
        "generatedAt": generated_at,
        "fixture": False,
        "idees": idees_out,
    }
    citations_doc = {
        "schemaVersion": SCHEMA_VERSION,
        "generatedFrom": generated_from,
        "generatedAt": generated_at,
        "fixture": False,
        "citations": citations_out,
    }
    liens_doc = {
        "schemaVersion": SCHEMA_VERSION,
        "generatedFrom": generated_from,
        "generatedAt": generated_at,
        "fixture": False,
        "liens": liens_out,
    }

    counts = {
        "philosophes": len(philosophes_out),
        "refondus": sum(1 for p in philosophes_out if p["refondu"]),
        "idees": len(idees_out),
        "positions": sum(len(p["positions"]) for p in philosophes_out),
        "citations": len(citations_out),
        "liens": len(liens_out),
        "liensParCategorie": dict(typo_counts),
        "seances": len(seances_out),
        "liensExclus": len(EXCLUDED_LINKS),
        "valides": len(philo_meta),
        "nonPublies": len(UNPUBLISHED),
    }
    return {
        "philo": philo_doc,
        "idees": idees_doc,
        "citations": citations_doc,
        "liens": liens_doc,
        "counts": counts,
        "generatedAt": generated_at,
    }


NOTION_URL_RE = re.compile(
    r"(?:https?://)?(?:[\w.-]*\.)?notion\.(?:so|com|site)\b|notion://|app\.notion",
    re.I,
)
NOTION_WORD_RE = re.compile(r"notion", re.I)


def walk_strings(obj: Any, path: str = "$"):
    if isinstance(obj, dict):
        for k, v in obj.items():
            yield from walk_strings(v, f"{path}.{k}")
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            yield from walk_strings(v, f"{path}[{i}]")
    elif isinstance(obj, str):
        yield path, obj


def check_no_notion(docs: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    words: list[str] = []
    for name in ("philo", "idees", "citations", "liens"):
        for path, val in walk_strings(docs[name]):
            if NOTION_URL_RE.search(val):
                errors.append(f"{name}{path}: URL ou hôte Notion détecté")
            elif NOTION_WORD_RE.search(val):
                words.append(f"{name}{path}")
    if words:
        errors.extend(f"{path}: le mot « notion » apparaît dans une valeur publiée" for path in words)
    return errors


def write_report(path: Path, counts: dict[str, Any], generated_at: str, validation: list[str], notion_errors: list[str]) -> None:
    lines = [
        f"# Rapport de génération — {generated_at} (Europe/Luxembourg, UTC+1)",
        "",
        f"- Validité schéma : {'OK' if not validation else 'ÉCHEC'}",
        f"- Contrôle aucun lien Notion : {'OK' if not notion_errors else 'ÉCHEC'}",
        f"- Philosophes Validé dans la source : {counts.get('valides', counts['philosophes'] + counts.get('nonPublies', 0))}",
        f"- Philosophes publiés : {counts['philosophes']} dont refondus : {counts['refondus']}",
        f"- Philosophes Validé non publiés : {counts.get('nonPublies', 0)} (corps non relu)",
        f"- Idées : {counts['idees']}",
        f"- Positions imbriquées : {counts['positions']}",
        f"- Citations : {counts['citations']}",
        f"- Liens retenus : {counts['liens']} "
        + f"(Onfray explicite {counts['liensParCategorie'].get('Onfray explicite', 0)}, "
        + f"Onfray implicite (suggéré) {counts['liensParCategorie'].get('Onfray implicite (suggéré)', 0)}, "
        + f"Historique externe {counts['liensParCategorie'].get('Historique externe', 0)})",
        f"- Séances du catalogue (citées ou liées par le sous-ensemble publié) : {counts['seances']}",
        "",
        "## Fiches Validé non publiées",
        "Règle : une fiche Validé n'est publiée que si elle est refondue (`refondu`) ou si son `resume` est non vide. Cette liste n'apparaît pas dans les JSON publiés.",
    ]
    if UNPUBLISHED:
        for item in UNPUBLISHED:
            lines.append(f"- {item['nom']} ({item['slug']}) — {item['motif']}")
    else:
        lines.append("- Aucune.")
    lines += [
        "",
        "## Liens exclus",
    ]
    if EXCLUDED_LINKS:
        for item in EXCLUDED_LINKS:
            lines.append(f"- {item.get('intitule')}: {item.get('raison')}")
    else:
        lines.append("- Aucun.")
    lines += ["", "## Champs manquants ou relations cassées"]
    if MISSING:
        for msg in MISSING:
            lines.append(f"- {msg}")
    else:
        lines.append("- Aucun.")
    lines += ["", "## Trous / limites"]
    if GAPS:
        for msg in GAPS:
            lines.append(f"- {msg}")
    else:
        lines.append("- Aucun.")
    lines += ["", "## Notes"]
    if NOTES:
        for msg in NOTES:
            lines.append(f"- {msg}")
    else:
        lines.append("- Aucune.")
    lines += ["", "## Avertissements"]
    if WARNINGS:
        for msg in WARNINGS:
            lines.append(f"- {msg}")
    else:
        lines.append("- Aucun.")
    if validation:
        lines += ["", "## Erreurs de schéma"]
        lines.extend(f"- {e}" for e in validation)
    if notion_errors:
        lines += ["", "## Erreurs contrôle Notion"]
        lines.extend(f"- {e}" for e in notion_errors)
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def validate(docs: dict[str, Any], schema_dir: Path) -> list[str]:
    try:
        import jsonschema
    except ImportError:
        return ["jsonschema n'est pas installé"]
    errors: list[str] = []
    mapping = {
        "philo": "philo.schema.json",
        "idees": "idees.schema.json",
        "citations": "citations.schema.json",
        "liens": "liens.schema.json",
    }
    for key, fname in mapping.items():
        schema_path = schema_dir / fname
        if not schema_path.exists():
            errors.append(f"schéma manquant: {schema_path}")
            continue
        schema = load_json(schema_path)
        validator = jsonschema.Draft202012Validator(schema)
        for err in sorted(validator.iter_errors(docs[key]), key=lambda e: list(e.path)):
            loc = "/".join(str(p) for p in err.path) or "$"
            errors.append(f"{key}: {loc}: {err.message}")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--out-dir", type=Path, default=None)
    parser.add_argument("--raw-dir", type=Path, default=None)
    args = parser.parse_args()
    out_dir = (args.out_dir or (ROOT / "data")).resolve()
    raw_dir = (args.raw_dir or RAW).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    docs = build(out_dir, raw_dir)
    notion_errors = check_no_notion(docs)
    validation = validate(docs, out_dir)

    def dump(name: str, obj: Any) -> None:
        path = out_dir / name
        path.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    if validation or notion_errors:
        dump("philo.invalid.json", docs["philo"])
        dump("idees.invalid.json", docs["idees"])
        dump("citations.invalid.json", docs["citations"])
        dump("liens.invalid.json", docs["liens"])
        write_report(ROOT / "GENERATION_REPORT.md", docs["counts"], docs["generatedAt"], validation, notion_errors)
        print("ÉCHEC de validation ou du contrôle Notion. Voir GENERATION_REPORT.md", file=sys.stderr)
        for e in validation + notion_errors:
            print(" -", e, file=sys.stderr)
        return 1

    dump("philo.json", docs["philo"])
    dump("idees.json", docs["idees"])
    dump("citations.json", docs["citations"])
    dump("liens.json", docs["liens"])
    write_report(ROOT / "GENERATION_REPORT.md", docs["counts"], docs["generatedAt"], validation, notion_errors)
    print(json.dumps(docs["counts"], ensure_ascii=False, indent=2))
    print(f"Écrit dans {out_dir}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
