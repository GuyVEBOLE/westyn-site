"""Compte les votes des défis terminés, donne la médaille et ferme les participations.

Un vote est un 👍 posé avant la fin du vote par quelqu'un d'autre que l'auteur.
À égalité, tous les premiers ont la médaille. Sans aucun vote, personne ne l'a.
Relancer ce programme ne change rien : un défi déjà clos n'a plus de participation ouverte.
"""
import datetime as dt
import json
import os
import urllib.parse
import urllib.request
from zoneinfo import ZoneInfo

API = os.environ.get("GITHUB_API_URL", "https://api.github.com") + "/repos/" + os.environ["GITHUB_REPOSITORY"]
PARIS = ZoneInfo("Europe/Paris")


def appel(chemin, methode="GET", corps=None):
    r = urllib.request.Request(API + chemin, method=methode, data=None if corps is None else json.dumps(corps).encode(),
                               headers={"Authorization": "Bearer " + os.environ["GITHUB_TOKEN"], "Accept": "application/vnd.github+json"})
    with urllib.request.urlopen(r, timeout=30) as h:
        return json.load(h)


def tout(chemin):
    page = 1
    while True:
        l = appel(f"{chemin}{'&' if '?' in chemin else '?'}per_page=100&page={page}")
        yield from l
        if len(l) < 100:
            return
        page += 1


def jour(t):
    return dt.datetime.fromisoformat(t.replace("Z", "+00:00")).astimezone(PARIS).date().isoformat()


def s(n, mot):
    return f"{n} {mot}{'s' if n > 1 else ''}"


def main(aujourdhui):
    defis = json.load(open(os.path.join(os.path.dirname(__file__), "..", "assets", "defis.json"), encoding="utf-8"))
    ouverts = [i for i in tout("/issues?state=open&labels=" + urllib.parse.quote("accepté")) if "pull_request" not in i]
    for d in defis:
        if d["vote"] >= aujourdhui:
            continue
        ps = [i for i in ouverts if d["debut"] <= jour(i["created_at"]) <= d["fin"]]
        if not ps:
            continue
        for p in ps:
            p["votes"] = sum(r["content"] == "+1" and r["user"] and r["user"]["id"] != p["user"]["id"] and jour(r["created_at"]) <= d["vote"]
                             for r in tout(f"/issues/{p['number']}/reactions"))
        total, haut = sum(p["votes"] for p in ps), max(p["votes"] for p in ps)
        for p in ps:
            gagne = haut > 0 and p["votes"] == haut
            resultat = f"{s(p['votes'], 'vote')} sur {total}, pour {s(len(ps), 'participation')}."
            if gagne:
                texte = f"<img src=\"https://westyn.fr/images/medaille.svg\" width=\"120\" alt=\"Médaille de mérite Westyn\">\n\n**Médaille de mérite Westyn** pour le défi « {d['titre']} » : {resultat} Bravo !"
            else:
                texte = f"Le défi « {d['titre']} » est terminé : {resultat} Merci d'avoir participé. Le prochain défi est sur https://westyn.fr/defi.html"
            # l'étiquette « 2 votes sur 5 » est le compte officiel, affiché par assets/defi.js
            appel(f"/issues/{p['number']}/labels", "POST", {"labels": [f"{s(p['votes'], 'vote')} sur {total}"] + ["médaille"] * gagne})
            appel(f"/issues/{p['number']}/comments", "POST", {"body": texte})
            appel(f"/issues/{p['number']}", "PATCH", {"state": "closed", "state_reason": "completed"})
            print(d["titre"], "#%d" % p["number"], resultat, "MÉDAILLE" if gagne else "")


if __name__ == "__main__":
    main(os.environ.get("JOUR") or dt.datetime.now(PARIS).date().isoformat())
