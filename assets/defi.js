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
    // une image déposée s'écrit ![…](adresse) ou <img src="adresse">, une vidéo est une adresse seule
    var img = /(\(|")?(https:\/\/github\.com\/user-attachments\/assets\/[\w-]+)/.exec(champ(i.body, "L'image"));
    // le compte officiel est une étiquette posée par .github/defi.py (« 2 votes sur 5 »)
    var compte = i.labels.map(function (l) { return l.name; }).filter(function (n) { return /^\d+ votes? sur \d+$/.test(n); })[0];
    return { ouvert: i.state === "open", compte: compte, jour: jour(new Date(i.created_at)), url: i.html_url, image: img && img[2], video: img && !img[1], votes: i.reactions ? i.reactions["+1"] : 0,
      nom: (champ(i.body, "Votre pseudo") || i.user.login).slice(0, 40), mot: champ(i.body, "Un mot sur votre programme").slice(0, 200),
      medaille: i.labels.some(function (l) { return l.name === "médaille"; }) };
  }
  // GitHub donne la même forme d'adresse aux images et aux vidéos : on essaie l'une, puis l'autre, puis un lien.
  // Une vidéo est muette et tourne en boucle quand elle est à l'écran ; sans animations demandées, on la lance soi-même.
  var regard = new IntersectionObserver(function (l) {
    l.forEach(function (x) { if (x.isIntersecting) x.target.play().catch(function () {}); else x.target.pause(); });
  }, { threshold: 0.4 });
  function media(p) {
    var ordre = p.video ? [film, dessin] : [dessin, film];
    function dessin() { return el("img", { src: p.image, alt: "Résultat du programme de " + p.nom, loading: "lazy" }); }
    function film() {
      var v = el("video", { src: p.image, controls: "", loop: "", playsinline: "", preload: "metadata", "aria-label": "Animation de " + p.nom });
      v.muted = true;
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) regard.observe(v);
      return v;
    }
    function lien() { return el("a", { "class": "sans-image", href: p.url }, "Voir le résultat sur GitHub"); }
    var e = ordre[0]();
    e.onerror = function () {
      var b = ordre[1]();
      b.onerror = function () { b.replaceWith(lien()); };
      e.replaceWith(b);
    };
    return e;
  }
  function vignette(p, total, vote) {
    var f = el("figure", { "class": "participation" + (p.medaille ? " gagnante" : "") });
    if (p.image) f.append(media(p));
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
      t.querySelector(".defi-filmer").hidden = !cree.anime;
      t.querySelector(".defi-capturer").hidden = !cree.capture;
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
        V.append(el("h2", null, "Au vote : " + d.titre), el("p", null, c.length ? "Mettez un 👍 sous les programmes que vous préférez, jusqu'au " + dire(d.vote) + ". Le compte final ne retient pas le vote d'un auteur pour lui-même." : "Aucune participation pour ce défi."));
        if (c.length) V.append(mur(c, "oui"));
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

// Le bandeau de l'accueil : des fusées montent et éclatent derrière le texte.
// Arrêté quand il n'est pas à l'écran, et absent si le visiteur a demandé moins d'animations.
(function () {
  var b = document.getElementById("defi-bande");
  if (!b || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var c = document.createElement("canvas"), g = c.getContext("2d"), L, H;
  c.setAttribute("aria-hidden", "true");
  b.prepend(c);
  function mesurer() {
    var r = Math.min(devicePixelRatio || 1, 2);
    L = b.clientWidth; H = b.clientHeight;
    c.width = L * r; c.height = H * r;
    g.setTransform(r, 0, 0, r, 0, 0);
  }
  new ResizeObserver(mesurer).observe(b);
  mesurer();
  var COULEURS = ["#ffd97a", "#2ec4b6", "#ff7fa0", "#ffffff", "#e9a23b"], fusees = [], suivante = 0, avant = 0, image = 0;
  function lancer(t) {
    var large = L > 700;
    fusees.push({ t: t, x: L * (large ? 0.5 + 0.32 * Math.random() : 0.1 + 0.85 * Math.random()), y: H * (0.3 + 0.25 * Math.random()),
      r: H * (0.4 + 0.25 * Math.random()), n: 18 + Math.floor(Math.random() * 8), c: COULEURS[Math.floor(Math.random() * COULEURS.length)] });
  }
  function point(x, y, r) { g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); }
  function dessiner(t) {
    t /= 1000;
    if (t - avant > 1) suivante = t;          // retour après une pause
    avant = t;
    if (t >= suivante) { lancer(t); suivante = t + 0.5 + Math.random() * 0.7; }
    g.clearRect(0, 0, L, H);
    var fort = L > 700 ? 1 : 0.45;            // plus discret quand il passe sous le texte
    fusees = fusees.filter(function (f) { return t - f.t < 2.5; });
    fusees.forEach(function (f) {
      var a = t - f.t;
      g.fillStyle = f.c;
      if (a < 0.6) {                          // la montée
        for (var k = 0; k < 6; k++) {
          var m = Math.max(0, a / 0.6 - k * 0.05);
          g.globalAlpha = fort * (1 - k / 6);
          point(f.x, H - (H - f.y) * m * (2 - m), 1.6);
        }
        return;
      }
      var e = (a - 0.6) / 1.9, d = 1 - Math.pow(1 - e, 3);   // l'éclatement, qui ralentit et retombe
      for (var i = 0; i < f.n; i++) for (var j = 0; j < 5; j++) {
        var q = f.r * d * (1 - j * 0.13), w = i * 2 * Math.PI / f.n;
        g.globalAlpha = fort * (1 - e) * (1 - j * 0.17);
        point(f.x + q * Math.cos(w), f.y + q * Math.sin(w) + 14 * e * e, 1.9 - j * 0.25);
      }
    });
    g.globalAlpha = 1;
    image = requestAnimationFrame(dessiner);
  }
  new IntersectionObserver(function (l) {
    var vu = l[l.length - 1].isIntersecting;
    if (vu && !image) image = requestAnimationFrame(dessiner);
    if (!vu) { cancelAnimationFrame(image); image = 0; }
  }).observe(b);
})();
