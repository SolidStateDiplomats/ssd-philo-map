#!/usr/bin/env python3
"""Génère data/scenes.json (contrat 1.2.0) à partir des scènes publiées.

Commande unique, rejouable :

    python3 scripts/snapshot/generate_scenes.py

Entrées (dans l'ordre de priorité) :
  sources/scenes/scene_NNN.meta.json + scene_NNN.md   propriétés + corps d'une scène Publiée
  sources/editorial/scene_NNN.json                    époque, région, ambiance, palette, image
                                                       (flag derive=true : déduit par Phi-Chronos)
  --import-local                                      (repli) construit sources/scenes/ depuis les
                                                       copies locales fiche_decouverte_NNN.md et notion_ids.json
Références : philo.json, idees.json (instantané publié) pour résoudre les ids.

Sorties : data/scenes.json, prompts_images.md, manques_pour_saga.md (lu par Phi-Saga).
Le script refuse d'écraser scenes.json si un contrôle échoue (écrit *.invalid.json).
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import unicodedata
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
SCHEMA_VERSION = "1.2.0"
LEGENDE = "Illustration générée par IA"
PARIS = timezone(timedelta(hours=1))  # Europe/Paris, hiver (UTC+1)


# ───────────────────────── utilitaires ─────────────────────────
def norm(s: str) -> str:
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = s.lower().replace("œ", "oe").replace("æ", "ae")
    s = re.sub(r"[’'`´]", " ", s)
    s = re.sub(r"[^a-z0-9]+", " ", s)
    return s.strip()


def slugify(s: str) -> str:
    return norm(s).replace(" ", "-")


def load(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def now_iso() -> str:
    return datetime.now(PARIS).replace(microsecond=0).isoformat()


def srgb_lin(c: float) -> float:
    c /= 255
    return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4


def luminance(hexcol: str) -> float:
    h = hexcol.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return 0.2126 * srgb_lin(r) + 0.7152 * srgb_lin(g) + 0.0722 * srgb_lin(b)


def contraste(a: str, b: str) -> float:
    la, lb = luminance(a), luminance(b)
    hi, lo = max(la, lb), min(la, lb)
    return round((hi + 0.05) / (lo + 0.05), 2)


# ───────────────────────── référentiels publiés ─────────────────────────
class Ref:
    def __init__(self, data_dir: Path):
        philo = load(data_dir / "philo.json")
        idees = load(data_dir / "idees.json")
        self.generated_from = philo.get("generatedFrom", "instantané")
        self.philo_ids: dict[str, dict] = {p["id"]: p for p in philo["philosophes"]}
        self.idee_ids: dict[str, dict] = {i["id"]: i for i in idees["idees"]}
        self.seances = philo.get("seances", [])
        self.philo_alias: dict[str, str] = {}
        for p in philo["philosophes"]:
            for a in [p["nom"], p.get("nomNormalise") or "", p["id"], *(p.get("variantes") or [])]:
                if a:
                    self.philo_alias.setdefault(norm(a), p["id"])
        self.idee_alias: dict[str, str] = {norm(i["nom"]): i["id"] for i in idees["idees"]}

    def philo(self, name: str) -> str | None:
        return self.philo_alias.get(norm(name))

    def idee(self, name: str) -> str | None:
        return self.idee_alias.get(norm(name))

    def philo_loose(self, name: str) -> str | None:
        """Résolution tolérante (nom de famille unique parmi les fiches publiées) : liens d'influence seulement."""
        pid = self.philo(name)
        if pid:
            return pid
        n = norm(name)
        cands = {p["id"] for p in self.philo_ids.values() if norm(p["nom"]).split()[-1:] == [n] or norm(p["nom"]).endswith(" " + n)}
        return next(iter(cands)) if len(cands) == 1 and len(n.split()) == 1 else None

    def seance(self, volume: int | None, titre: str | None) -> dict | None:
        if not titre:
            return None
        t = norm(titre)
        for s in self.seances:
            if s.get("corpus") == "Contre-Histoire" and norm(s["titre"]) == t and (volume is None or s["volume"] == volume):
                return {"id": s["id"], "volume": s["volume"], "numero": s["ordre"] % 100, "titre": s["titre"]}
        return None


def aliases_of(name: str) -> set[str]:
    """Formes sous lesquelles un philosophe déclaré peut apparaître en italique dans le corps."""
    n = norm(name)
    toks = n.split()
    out = {n}
    if len(toks) > 1:
        out.add(toks[0])
        out.add(toks[-1])
        # « Clément d'Alexandrie », « Diogène Laërce » : prénom + particule
    return {a for a in out if len(a) > 2}


# ───────────────────────── analyse du corps ─────────────────────────
INLINE = re.compile(r"\*\*(.+?)\*\*|\*(.+?)\*", re.S)


class Scene:
    def __init__(self, meta: dict, body: str, ref: Ref, editorial: dict):
        self.meta, self.body, self.ref, self.ed = meta, body, ref, editorial
        self.declared: dict[str, dict] = {}  # alias normalisé -> {libelle,id,phare}
        self.unresolved_italics: set[str] = set()
        self._declare()

    def _declare(self) -> None:
        for phare, key in ((True, "philosophes_phares"), (False, "autres_philosophes")):
            for name in self.meta.get(key, []):
                pid = self.ref.philo(name)
                rec = {"libelle": name, "id": pid, "phare": phare}
                for a in aliases_of(name):
                    cur = self.declared.get(a)
                    if cur is None or (phare and not cur["phare"]):
                        self.declared[a] = rec

    # --- segments
    def segments(self, text: str) -> list[dict]:
        segs: list[dict] = []
        pos = 0
        for m in INLINE.finditer(text):
            if m.start() > pos:
                segs.append({"type": "texte", "texte": text[pos:m.start()]})
            if m.group(1) is not None:  # gras : conservé comme texte simple
                segs.append({"type": "texte", "texte": m.group(1)})
            else:
                it = m.group(2)
                key = norm(it)
                rec = self.declared.get(key)
                if rec is not None:
                    segs.append({"type": "philosophe", "texte": it, "libelle": rec["libelle"], "id": rec["id"], "cliquable": rec["id"] is not None})
                else:
                    pid = self.ref.philo(it)
                    if pid:
                        segs.append({"type": "philosophe", "texte": it, "libelle": self.ref.philo_ids[pid]["nom"], "id": pid, "cliquable": True})
                    else:
                        segs.append({"type": "italique", "texte": it})
                        if it[:1].isupper() and not self.ref.idee(it):
                            self.unresolved_italics.add(it)
            pos = m.end()
        if pos < len(text):
            segs.append({"type": "texte", "texte": text[pos:]})
        # fusion des textes adjacents
        out: list[dict] = []
        for s in segs:
            if out and s["type"] == "texte" and out[-1]["type"] == "texte":
                out[-1]["texte"] += s["texte"]
            else:
                out.append(s)
        return out

    @staticmethod
    def plain(text: str) -> str:
        return INLINE.sub(lambda m: m.group(1) or m.group(2), text)

    # --- parsing
    def parse(self) -> dict:
        lines = self.body.replace("\r\n", "\n").split("\n")
        paras: list[str] = []
        cur: list[str] = []
        for ln in lines:
            if ln.strip() == "":
                if cur:
                    paras.append(" ".join(cur).strip())
                    cur = []
            else:
                cur.append(ln.strip())
        if cur:
            paras.append(" ".join(cur).strip())
        if paras and paras[0].startswith("# "):
            paras = paras[1:]
        if not paras:
            raise ValueError("corps vide")
        accroche_md = paras[0]
        if accroche_md.startswith("#"):
            raise ValueError("pas d'accroche avant le premier intertitre")
        rest = paras[1:]
        question_md = ""
        if rest and rest[-1].startswith("Et maintenant"):
            q = rest.pop()
            question_md = q.split(" : ", 1)[1] if " : " in q else q
            question_md = question_md[:1].upper() + question_md[1:]
        blocs: list[dict] = []
        role = "corps"
        i = 0
        while i < len(rest):
            p = rest[i]
            if p.startswith("## "):
                title = p[3:].strip()
                t = norm(title)
                role = "voix" if t.startswith("les voix") else "reste" if "reste a penser" in t else "corps"
                blocs.append({"type": "intertitre", "texte": title, "role": role})
            elif p.startswith("**Portes latérales"):
                blocs.append(self.portes(p))
            elif p.startswith("«") and p.count("«") > p.count("»"):
                parts = [p]
                while i + 1 < len(rest) and sum(x.count("«") for x in parts) > sum(x.count("»") for x in parts):
                    i += 1
                    parts.append(rest[i])
                blocs.append({"type": "citation", "paragraphes": [self.unquote(x, k, len(parts)) for k, x in enumerate(parts)]})
            elif p.startswith("«") and p.endswith("»") and p.count("«") == p.count("»") == 1:
                blocs.append({"type": "citation", "paragraphes": [self.unquote(p, 0, 1)]})
            else:
                blocs.append({"type": "paragraphe", "texte": self.plain(p), "segments": self.segments(p)})
            i += 1
        return {
            "accroche": self.plain(accroche_md),
            "accrocheSegments": self.segments(accroche_md),
            "blocs": blocs,
            "question": self.plain(question_md),
            "questionSegments": self.segments(question_md),
        }

    @staticmethod
    def unquote(p: str, k: int, n: int) -> str:
        t = p.strip()
        if k == 0 and t.startswith("«"):
            t = t[1:].strip()
        if k == n - 1 and t.endswith("»"):
            t = t[:-1].strip()
        return t

    def portes(self, p: str) -> dict:
        text = re.sub(r"^\*\*Portes latérales\.?\*\*\s*", "", p).strip()
        parts = re.split(r"(?<=[.!?…])\s+(?=[A-ZÀ-ÖØ-Þ*«])", text)
        pistes = []
        for part in parts:
            segs = self.segments(part)
            ids = []
            for s in segs:
                if s["type"] == "philosophe" and s["id"] and s["id"] not in ids:
                    ids.append(s["id"])
            plain = self.plain(part)
            np_ = " " + norm(plain) + " "
            idee_ids = [iid for nm, iid in self.ref.idee_alias.items() if f" {nm} " in np_]
            pistes.append({"texte": plain, "segments": segs, "philosopheIds": ids, "ideeIds": sorted(set(idee_ids))})
        return {"type": "portes", "pistes": pistes}


# ───────────────────────── construction ─────────────────────────
def build_scene(meta: dict, body: str, ed: dict, ref: Ref, ordre_default: int) -> tuple[dict, Scene]:
    sc = Scene(meta, body, ref, ed)
    parsed = sc.parse()
    numero = int(meta["numero"])
    sid = f"scene-{numero:03d}"
    phares_pub = [ref.philo(n) for n in meta.get("philosophes_phares", [])]
    phares_ids = [x for x in phares_pub if x]
    autres = []
    for n in meta.get("philosophes_phares", []):
        pid = ref.philo(n)
        if not pid:
            autres.append({"libelle": n, "id": None, "cliquable": False, "phare": True})
    for n in meta.get("autres_philosophes", []):
        pid = ref.philo(n)
        autres.append({"libelle": ref.philo_ids[pid]["nom"] if pid else n, "id": pid, "cliquable": pid is not None, "phare": False})
    idees = []
    for n in meta.get("idees", []):
        iid = ref.idee(n)
        idees.append({"libelle": ref.idee_ids[iid]["nom"] if iid else n, "id": iid, "cliquable": iid is not None})
    seance = ref.seance(meta.get("volume_ch"), meta.get("seance_titre") or meta["titre"])
    img = dict(ed["image"])
    img["legende"] = LEGENDE
    pal = dict(ed["palette"])
    pal["contrastes"] = {
        "texteSurFond": contraste(pal["texte"], pal["fond"]),
        "texteSurFondSecondaire": contraste(pal["texte"], pal["fondSecondaire"]),
        "texteDiscretSurFond": contraste(pal["texteDiscret"], pal["fond"]),
        "accentSurFond": contraste(pal["accent"], pal["fond"]),
        "accent2SurFond": contraste(pal["accent2"], pal["fond"]),
    }
    scene = {
        "id": sid,
        "numero": numero,
        "ordre": int(meta.get("ordre", ordre_default)),
        "titre": meta["titre"],
        **parsed,
        "volume": int(meta.get("volume_ch") or 1),
        "seance": seance,
        "philosophesPhares": phares_ids,
        "autresPhilosophes": autres,
        "idees": idees,
        "epoque": ed["epoque"],
        "region": ed["region"],
        "ambiance": ed["ambiance"],
        "palette": pal,
        "image": img,
        "derive": ed["derive"],
    }
    return scene, sc


# ───────────────────────── contrôles ─────────────────────────
FORBIDDEN = [
    (re.compile(r"notion", re.I), "mot « notion » ou URL de l'espace de travail"),
    (re.compile(r"https?://|www\.", re.I), "URL"),
    (re.compile(r"(?<!\d)\d{1,2}:\d{2}(?::\d{2})?(?!\d)"), "minutage hh:mm"),
    (re.compile(r"minutage|durée de lecture|temps de lecture|min\.? de lecture|minutes de lecture", re.I), "durée de lecture / minutage"),
]


def strings(obj: Any, path: str = "$"):
    if isinstance(obj, str):
        yield path, obj
    elif isinstance(obj, dict):
        for k, v in obj.items():
            yield from strings(v, f"{path}.{k}")
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            yield from strings(v, f"{path}[{i}]")


def check(doc: dict, ref: Ref, schema_path: Path, public_dir: Path) -> list[str]:
    errs: list[str] = []
    try:
        import jsonschema
        v = jsonschema.Draft202012Validator(load(schema_path), format_checker=jsonschema.FormatChecker())
        for e in sorted(v.iter_errors(doc), key=lambda e: list(e.path)):
            errs.append("schéma " + "/".join(map(str, e.path)) + " : " + e.message[:200])
    except ImportError:
        errs.append("jsonschema non installé (python3 -m venv .venv && .venv/bin/pip install jsonschema pillow)")
    for p, s in strings(doc["scenes"], "$.scenes"):
        for rx, label in FORBIDDEN:
            if rx.search(s):
                errs.append(f"{p} : {label} → {s[:60]!r}")
    seen_ordre: set[int] = set()
    for sc in doc["scenes"]:
        sid = sc["id"]
        if sc["ordre"] in seen_ordre:
            errs.append(f"{sid} : ordre en double ({sc['ordre']})")
        seen_ordre.add(sc["ordre"])
        # un mot entre guillemets (« présocratiques ») est toléré ; une vraie citation (≥ 5 mots) ne l'est pas
        for m in re.finditer(r"«([^»]*)»", sc["accroche"]):
            if len(m.group(1).split()) >= 5:
                errs.append(f"{sid} : l'accroche contient une citation ({m.group(1)[:40]!r}…)")
        if sc["accroche"].count("«") != sc["accroche"].count("»"):
            errs.append(f"{sid} : guillemets de l'accroche non appariés")
        c = sc["palette"]["contrastes"]
        if c["texteSurFond"] < 4.5 or c["texteSurFondSecondaire"] < 4.5 or c["texteDiscretSurFond"] < 4.5:
            errs.append(f"{sid} : contraste texte < 4,5 ({c})")
        if c["accent2SurFond"] < 3:
            errs.append(f"{sid} : contraste accent2/fond < 3 ({c['accent2SurFond']})")
        if c["accentSurFond"] < 3:
            errs.append(f"{sid} : contraste accent/fond < 3 ({c['accentSurFond']})")
        if sc["epoque"]["anneeDebut"] > sc["epoque"]["anneeFin"]:
            errs.append(f"{sid} : anneeDebut > anneeFin")
        for pid in sc["philosophesPhares"]:
            if pid not in ref.philo_ids:
                errs.append(f"{sid} : phare {pid} non publié")
        for a in sc["autresPhilosophes"]:
            if (a["id"] is None) == a["cliquable"]:
                errs.append(f"{sid} : balise {a['libelle']} incohérente (id/cliquable)")
            if a["id"] and a["id"] not in ref.philo_ids:
                errs.append(f"{sid} : {a['id']} non publié")
        for i in sc["idees"]:
            if i["id"] and i["id"] not in ref.idee_ids:
                errs.append(f"{sid} : idée {i['id']} non publiée")
        def seg_check(segs):
            for s in segs:
                if s["type"] == "philosophe":
                    if (s["id"] is None) == s["cliquable"]:
                        errs.append(f"{sid} : segment {s['texte']} incohérent")
                    if s["id"] and s["id"] not in ref.philo_ids:
                        errs.append(f"{sid} : segment vers un philosophe non publié ({s['id']})")
        seg_check(sc["accrocheSegments"]); seg_check(sc["questionSegments"])
        for b in sc["blocs"]:
            if b["type"] == "paragraphe":
                seg_check(b["segments"])
            if b["type"] == "portes":
                for pi in b["pistes"]:
                    seg_check(pi["segments"])
                    for iid in pi["ideeIds"]:
                        if iid not in ref.idee_ids:
                            errs.append(f"{sid} : piste vers idée non publiée {iid}")
        img = sc["image"]
        if img["statut"] == "genere":
            files = []
            if "large" in img:
                files.append(img["large"]["fichier"])
            files += [p["fichier"] for p in img.get("plans", [])]
            if "profondeur" in img:
                files.append(img["profondeur"]["fichier"])
            if not files:
                errs.append(f"{sid} : image 'genere' sans fichier")
            for f in files:
                fp = public_dir / f
                if not fp.exists():
                    errs.append(f"{sid} : fichier image absent {f}")
                elif fp.stat().st_size > 300 * 1024:
                    errs.append(f"{sid} : {f} dépasse 300 Ko ({fp.stat().st_size // 1024} Ko)")
    return errs


# ───────────────────────── manques pour Saga ─────────────────────────
def parse_liens(raw_dir: Path) -> list[dict]:
    p = raw_dir / "liens_valides_sql.json"
    if not p.exists():
        return []
    out = []
    for r in load(p).get("results", []):
        m = re.split(r"\s*(?:→|->)\s*", r.get("Intitulé") or "")
        if len(m) == 2 and r.get("Statut") == "Validé":
            clean = [re.sub(r"\s*\([^)]*\)\s*$", "", x).strip() for x in m]  # « (707, tradition) » : qualificatif de lien
            out.append({"de": clean[0], "vers": clean[1], "typologie": r.get("Typologie")})
    return out


def write_manques(path: Path, built: list[tuple[dict, Scene]], ref: Ref, liens: list[dict], generated_at: str) -> None:
    L = ["# Manques pour Phi-Saga",
         "",
         f"Généré par Phi-Chronos le {generated_at} (Europe/Paris) depuis `generate_scenes.py`. **Lecture seule côté site : rien n'est modifié dans Notion.**",
         "",
         "Ce fichier liste, par scène, ce qui empêche le site de rendre une balise cliquable ou un lien. Dès qu'une fiche passe en Validé avec résumé non vide (ou refondue), elle devient cliquable à la prochaine génération. Les liens du bloc « Portes latérales » ne mélangent jamais les trois catégories de liens d'influence.",
         ""]
    agg_p: dict[str, list[int]] = {}
    agg_i: dict[str, list[int]] = {}
    body: list[str] = []
    for scene, sc in built:
        n = scene["numero"]
        miss_p = [a for a in scene["autresPhilosophes"] if a["id"] is None]
        miss_i = [i for i in scene["idees"] if i["id"] is None]
        for a in miss_p:
            agg_p.setdefault(a["libelle"], []).append(n)
        for i in miss_i:
            agg_i.setdefault(i["libelle"], []).append(n)
        body.append(f"## Scène {n} — {scene['titre']}")
        body.append("")
        ph = [a for a in miss_p if a["phare"]]
        ot = [a for a in miss_p if not a["phare"]]
        body.append("**Philosophes phares non publiés** (affichés en balise non cliquable) : " + (", ".join(a["libelle"] for a in ph) if ph else "aucun"))
        body.append("")
        body.append("**Autres philosophes non publiés** : " + (", ".join(a["libelle"] for a in ot) if ot else "aucun"))
        body.append("")
        body.append("**Idées non publiées** (libellé seul) : " + (", ".join(i["libelle"] for i in miss_i) if miss_i else "aucune"))
        body.append("")
        # liens d'influence bloqués : les deux extrémités sont dans la scène, l'une n'est pas publiée
        full = {norm(n) for k in ("philosophes_phares", "autres_philosophes") for n in sc.meta.get(k, [])}
        full_pub = {ref.philo(n) for n in sc.meta.get("philosophes_phares", []) + sc.meta.get("autres_philosophes", [])} - {None}
        def in_scene(nm: str) -> bool:
            return norm(nm) in full or (ref.philo_loose(nm) in full_pub)
        blocked, voisins = [], set()
        for l in liens:
            a, b = l["de"], l["vers"]
            miss = [x for x in (a, b) if ref.philo_loose(x) is None]
            if not miss:
                continue
            if in_scene(a) and in_scene(b):
                blocked.append(f"{a} → {b} ({l['typologie']}) : fiche manquante pour {', '.join(miss)}")
            elif in_scene(a) or in_scene(b):
                voisins.update(x for x in miss if not in_scene(x))
        body.append("**Liens d'influence dont une extrémité n'est pas publiée, les deux extrémités étant dans la scène** (liens bloqués) : " + ("" if blocked else "aucun"))
        for x in blocked:
            body.append(f"- {x}")
        body.append("")
        body.append("**Voisinage** (fiches absentes reliées à un philosophe de la scène par un lien Validé, hors scène ; à titre indicatif pour prioriser) : " + (", ".join(sorted(voisins)) if voisins else "aucune"))
        body.append("")
        it = sorted(sc.unresolved_italics)
        body.append("**Mots en italique non rattachés** (noms propres possibles : à relier dans la fiche, sinon ignorer) : " + (", ".join(it) if it else "aucun"))
        body.append("")
        dv = [k for k, v in scene["derive"].items() if v]
        body.append("**Champs déduits par Phi-Chronos, à confirmer ou remplacer** : " + (", ".join(dv) if dv else "aucun"))
        body.append("")
    L.append("## Synthèse (demandes par ordre de fréquence)")
    L.append("")
    L.append("### Philosophes à publier")
    for k, v in sorted(agg_p.items(), key=lambda kv: (-len(kv[1]), kv[0])):
        L.append(f"- {k} — scènes {', '.join(map(str, v))}")
    L.append("")
    L.append("### Idées à publier")
    for k, v in sorted(agg_i.items(), key=lambda kv: (-len(kv[1]), kv[0])):
        L.append(f"- {k} — scènes {', '.join(map(str, v))}")
    L.append("")
    L.extend(body)
    path.write_text("\n".join(L) + "\n", encoding="utf-8")


def write_prompts(path: Path, scenes: list[dict]) -> None:
    L = ["# Prompts d'images (générés depuis data/scenes.json)", "",
         "Style commun : illustration peinte ou gravée stylisée, aucun visage réaliste de personnage réel, aucun texte, aucune signature, 16:9. Chaque scène a son propre registre.", ""]
    for s in scenes:
        img = s["image"]
        L += [f"## {s['id']} — {s['titre']}", "", f"Ambiance : {s['ambiance']}", "", f"Statut : {img['statut']}", "", f"Prompt directeur : {img['prompt']}", ""]
        if "large" in img:
            L += [f"- large : `{img['large']['fichier']}` — {img['large'].get('prompt', '')}"]
        for p in img.get("plans", []):
            L += [f"- plan {p['role']} : `{p['fichier']}` (transparent : {p['transparent']}) — {p['prompt']}"]
        if "profondeur" in img:
            L += [f"- profondeur : `{img['profondeur']['fichier']}` ({img['profondeur'].get('methode', '')})"]
        L.append("")
    path.write_text("\n".join(L), encoding="utf-8")


# ───────────────────────── import local de repli ─────────────────────────
def import_local(src_dir: Path, local_dir: Path, notion_ids: Path) -> list[str]:
    done = []
    ids = load(notion_ids)["fiches_decouvertes"]["lignes"]
    for titre, rec in ids.items():
        n = rec["numero"]
        md = local_dir / f"fiche_decouverte_{n:03d}.md"
        if not md.exists() or rec.get("statut") != "Publiée":
            continue
        t = re.sub(r"^Scène\s+\d+\s+—\s+", "", titre)
        meta = {
            "numero": n, "titre": t, "statut": rec["statut"], "volume_ch": rec.get("volume_ch"),
            "seance_titre": rec.get("seance_titre") or t,
            "philosophes_phares": rec.get("philosophes_phares", []),
            "autres_philosophes": rec.get("autres_philosophes", []),
            "idees": rec.get("idees", []),
        }
        (src_dir / f"scene_{n:03d}.meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        (src_dir / f"scene_{n:03d}.md").write_text(md.read_text(encoding="utf-8"), encoding="utf-8")
        done.append(f"scene_{n:03d}")
    return done


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", type=Path, default=ROOT)
    ap.add_argument("--ref-dir", type=Path, help="dossier contenant philo.json et idees.json (instantané publié)")
    ap.add_argument("--raw-dir", type=Path, help="dossier raw/ de l'instantané (liens Validé, pour le fichier de manques)")
    ap.add_argument("--manques", type=Path, default=Path("/workspace/phi-chronos/manques_pour_saga.md"))
    ap.add_argument("--import-local", action="store_true", help="repli : reconstruire sources/scenes depuis les copies locales + notion_ids.json")
    ap.add_argument("--local-dir", type=Path, default=Path("/workspace/phi-chronos"))
    args = ap.parse_args()
    root: Path = args.root
    ref_dir = args.ref_dir or next((d for d in (root / "data", root.parent / "snapshot-v2" / "data") if (d / "philo.json").exists()), None)
    if ref_dir is None:
        print("ERREUR : philo.json/idees.json introuvables (--ref-dir)", file=sys.stderr)
        return 2
    raw_dir = args.raw_dir or (root.parent / "snapshot-v2" / "raw")
    src = root / "sources" / "scenes"
    edd = root / "sources" / "editorial"
    src.mkdir(parents=True, exist_ok=True)
    if args.import_local:
        print("import local :", import_local(src, args.local_dir, args.local_dir / "notion_ids.json"))
    ref = Ref(ref_dir)
    built: list[tuple[dict, Scene]] = []
    problems: list[str] = []
    for mp in sorted(src.glob("scene_*.meta.json")):
        meta = load(mp)
        if meta.get("statut") != "Publiée":
            print(f"ignorée (statut {meta.get('statut')}) : {mp.name}")
            continue
        base = mp.name.replace(".meta.json", "")
        body = (src / f"{base}.md").read_text(encoding="utf-8")
        ep = edd / f"{base}.json"
        if not ep.exists():
            problems.append(f"{base} : fichier éditorial manquant sources/editorial/{base}.json (époque, région, ambiance, palette, image)")
            continue
        try:
            built.append(build_scene(meta, body, load(ep), ref, int(meta["numero"])))
        except Exception as exc:  # noqa: BLE001
            problems.append(f"{base} : {exc}")
    built.sort(key=lambda t: (t[0]["ordre"], t[0]["numero"]))
    scenes = [b[0] for b in built]
    idx_p: dict[str, list[str]] = {}
    idx_i: dict[str, list[str]] = {}
    for s in scenes:
        ids_p = set(s["philosophesPhares"]) | {a["id"] for a in s["autresPhilosophes"] if a["id"]}
        for b in s["blocs"]:
            if b["type"] == "paragraphe":
                ids_p |= {x["id"] for x in b["segments"] if x["type"] == "philosophe" and x["id"]}
        for pid in sorted(ids_p):
            idx_p.setdefault(pid, []).append(s["id"])
        for i in s["idees"]:
            if i["id"]:
                idx_i.setdefault(i["id"], []).append(s["id"])
    gen_at = now_iso()
    doc = {
        "schemaVersion": SCHEMA_VERSION,
        "generatedFrom": f"Fiches découvertes (Publiée) + éditorial Phi-Chronos ; références : {ref.generated_from}",
        "generatedAt": gen_at,
        "fixture": False,
        "scenes": scenes,
        "index": {"philosophes": dict(sorted(idx_p.items())), "idees": dict(sorted(idx_i.items()))},
    }
    errs = problems + check(doc, ref, root / "data" / "scenes.schema.json", root / "public")
    out = root / "data" / "scenes.json"
    if errs:
        (root / "data" / "scenes.invalid.json").write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print("ÉCHEC des contrôles (scenes.json non écrasé) :")
        for e in errs:
            print(" -", e)
        return 1
    out.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    inv = root / "data" / "scenes.invalid.json"
    if inv.exists():
        inv.unlink()
    write_prompts(root / "prompts_images.md", scenes)
    write_manques(args.manques, built, ref, parse_liens(raw_dir), gen_at)
    print(f"OK : {len(scenes)} scène(s) → {out}")
    print(f"     manques → {args.manques}")
    for s in scenes:
        c = s["palette"]["contrastes"]
        print(f"     {s['id']} contraste texte/fond {c['texteSurFond']} | secondaire {c['texteSurFondSecondaire']} | discret {c['texteDiscretSurFond']} | accent {c['accentSurFond']} | accent2 {c['accent2SurFond']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
