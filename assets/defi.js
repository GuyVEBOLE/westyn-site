// Le défi de la semaine. Les participations sont des tickets GitHub acceptés, les votes sont leurs 👍.
// Aucun chiffre n'est estimé : si GitHub ne répond pas, la page le dit.
(function () {
  var DEPOT = "GuyVEBOLE/westyn-site";
  var LISTE = "https://github.com/" + DEPOT + "/issues?q=" + encodeURIComponent("is:issue label:accepté");
  function el(t, a) {
    var e = document.createElement(t);
    for (var k in a || {}) { if (k === "class") e.className = a[k]; else e.setAttribute(k, a[k]); }
    for (var i = 2; i < arguments.length; i++) if (arguments[i]) e.append(arguments[i]);
    return e;
  }
  // le jour à Paris, écrit AAAA-MM-JJ : les textes se comparent comme des dates
  function jour(d) { return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(d); }
  function dire(j) { return new Date(j + "T12:00:00Z").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).replace(/ 1 /, " 1er "); }
  function pluriel(n, m) { return n + " " + m + (n > 1 ? "s" : ""); }
  var force = /^#jour-(\d{4}-\d\d-\d\d)$/.exec(location.hash);           // pour vérifier la page à une autre date
  var auj = force ? force[1] : jour(new Date());

  function champ(corps, titre) {
    var m = new RegExp("### " + titre + "[^\\n]*\\n+([\\s\\S]*?)(?=\\n### |$)").exec((corps || "").replace(/\r/g, ""));
    var t = m ? m[1].trim() : "";
    return t === "_No response_" ? "" : t;
  }
  function lire(i) {
    var img = /https:\/\/github\.com\/user-attachments\/assets\/[\w-]+/.exec(champ(i.body, "L'image"));
    // le compte officiel est une étiquette posée par .github/defi.py (« 2 votes sur 5 »)
    var compte = i.labels.map(function (l) { return l.name; }).filter(function (n) { return /^\d+ votes? sur \d+$/.test(n); })[0];
    return { ouvert: i.state === "open", compte: compte, jour: jour(new Date(i.created_at)), url: i.html_url, image: img && img[0], votes: i.reactions ? i.reactions["+1"] : 0,
      nom: (champ(i.body, "Votre pseudo") || i.user.login).slice(0, 40), mot: champ(i.body, "Un mot sur votre programme").slice(0, 200),
      medaille: i.labels.some(function (l) { return l.name === "médaille"; }) };
  }
  function vignette(p, total, vote) {
    var f = el("figure", { "class": "participation" + (p.medaille ? " gagnante" : "") });
    if (p.image) { var im = el("img", { src: p.image, alt: "Dessin de " + p.nom, loading: "lazy" }); im.onerror = function () { im.remove(); }; f.append(im); }
    var c = el("figcaption", null, el("strong", null, p.nom));
    if (p.medaille) c.append(el("span", { "class": "prix" }, el("img", { src: "images/medaille.svg", alt: "", width: 26, height: 34 }), "Médaille de mérite"));
    if (p.mot) c.append(el("p", null, p.mot));
    if (vote === "oui") c.append(el("p", { "class": "votes" }, pluriel(p.votes, "vote") + " sur " + total));
    if (vote === "fini") c.append(el("p", { "class": "votes" }, p.compte || "Décompte en cours"));
    c.append(el("a", { href: p.url }, vote === "oui" ? "Voir le programme et voter" : "Voir le programme"));
    f.append(c);
    return f;
  }
  function mur(ps, vote) {
    var total = ps.reduce(function (s, p) { return s + p.votes; }, 0);
    ps.sort(function (a, b) { return b.medaille - a.medaille || (vote === "non" ? 0 : vote === "fini" ? parseInt(b.compte || 0) - parseInt(a.compte || 0) : b.votes - a.votes); });
    var m = el("div", { "class": "mur" });
    ps.forEach(function (p) { m.append(vignette(p, total, vote)); });
    return m;
  }

  fetch("assets/defis.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (defis) {
    var cree = defis.filter(function (d) { return d.debut <= auj && auj <= d.fin; })[0];
    var suivant = defis.filter(function (d) { return d.debut > auj; })[0];
    var bande = document.getElementById("defi-bande");
    if (bande) {
      if (cree) { bande.querySelector("strong").textContent = cree.titre; bande.querySelector("span").textContent = "Le défi de la semaine, jusqu'au " + dire(cree.fin) + "."; }
      else bande.hidden = true;
      return;
    }
    var Z = document.getElementById("defi"), V = document.getElementById("defi-vote"), F = document.getElementById("defi-finis");
    if (cree) {
      var t = document.getElementById("defi-modele").content.cloneNode(true);
      t.querySelector(".defi-titre").textContent = cree.titre;
      t.querySelector(".defi-texte").textContent = cree.texte;
      t.querySelector(".defi-genre").textContent = cree.genre;
      t.querySelector(".defi-contrainte").textContent = cree.contrainte;
      t.querySelector(".defi-fin").textContent = "Envoi jusqu'au " + dire(cree.fin) + " minuit, puis vote jusqu'au " + dire(cree.vote) + ".";
      cree.mots.forEach(function (m, i) { t.querySelector(".defi-mots").append(i ? ", " : "", el("code", null, m)); });
      t.querySelector(".defi-lien").href = "https://github.com/" + DEPOT + "/issues/new?template=defi.yml&title=" + encodeURIComponent("Défi " + cree.n + " : " + cree.titre);
      var im = t.querySelector(".defi-exemple");
      if (cree.n !== 1) im.remove();
      Z.replaceChildren(t);
    } else Z.replaceChildren(el("p", { "class": "chapeau" }, suivant ? "Le prochain défi commence " + dire(suivant.debut) + "." : "Le prochain défi se prépare."));

    fetch("https://api.github.com/repos/" + DEPOT + "/issues?state=all&per_page=100&labels=" + encodeURIComponent("accepté")).then(function (r) {
      if (!r.ok) throw r.status;
      return r.json();
    }).then(function (l) {
      var ps = l.filter(function (i) { return !i.pull_request; }).map(lire).filter(function (p) { return p.ouvert || p.compte; });   // fermé sans décompte : retiré
      function de(d) { return ps.filter(function (p) { return d.debut <= p.jour && p.jour <= d.fin; }); }
      if (cree) {
        var c = de(cree);
        Z.append(el("h3", null, "Déjà reçu"), c.length ? mur(c, "non") : el("p", null, "Aucune participation acceptée pour l'instant. La vôtre peut être la première."));
      }
      defis.filter(function (d) { return d.fin < auj && auj <= d.vote; }).forEach(function (d) {
        var c = de(d);
        V.append(el("h2", null, "Au vote : " + d.titre), el("p", null, c.length ? "Mettez un 👍 sous les programmes que vous préférez, jusqu'au " + dire(d.vote) + ". Le compte final ne retient pas le vote d'un auteur pour lui-même." : "Aucune participation pour ce défi."), c.length ? mur(c, "oui") : null);
      });
      var finis = defis.filter(function (d) { return d.vote < auj; }).reverse().map(function (d) { return [d, de(d)]; }).filter(function (x) { return x[1].length; });
      if (finis.length) F.append(el("h2", null, "Les défis passés"));
      finis.forEach(function (x) { F.append(el("h3", null, x[0].titre), mur(x[1], "fini")); });
    }).catch(function () {
      V.append(el("p", null, "Les participations ne peuvent pas s'afficher pour l'instant. ", el("a", { href: LISTE }, "Les voir sur GitHub")));
    });
  }).catch(function () {
    var Z = document.getElementById("defi");
    if (Z) Z.textContent = "Le défi ne peut pas s'afficher pour l'instant. Rechargez la page.";
  });
})();
