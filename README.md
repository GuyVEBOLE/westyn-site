# westyn.fr

Le site du langage de programmation Westyn : https://westyn.fr

Pages statiques (HTML et CSS, sans outil de construction), publiées par GitHub Pages
depuis la branche `main`. Le fichier `CNAME` donne le domaine `westyn.fr`.

- `index.html` : accueil
- `apprendre.html` : les guides (`guide.html`, `reference.html` et leurs PDF dans `docs/`)
- `galerie.html` : dessins produits par des programmes Westyn (`images/`)
- `telecharger.html`, `mentions-legales.html`, `404.html`

Les guides et les images viennent du dépôt du langage : ils y sont générés, puis recopiés ici.

## Le défi de la semaine

- `assets/defis.json` : les défis et leurs dates (envoi du lundi au dimanche, vote la semaine suivante) ; `defi.html` et `assets/defi.js` les affichent.
- Une participation est un ticket. Elle apparaît sur le site quand elle porte l'étiquette `accepté`.
- Chaque lundi, `.github/defi.py` compte les votes, pose les étiquettes du résultat et `médaille`, puis ferme les tickets.
