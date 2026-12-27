// Boutons « Copier » : le texte de la case va dans le presse-papiers. Si le navigateur le refuse,
// le texte est sélectionné, prêt pour Ctrl+C.
document.querySelectorAll(".copier").forEach(function (b) {
  b.addEventListener("click", function () {
    var pre = b.parentNode.querySelector("pre");
    function dire(t) {
      b.textContent = t;
      setTimeout(function () { b.textContent = "Copier"; }, 2000);
    }
    function choisir() {
      getSelection().selectAllChildren(pre);
      dire("Ctrl+C");
    }
    if (!navigator.clipboard) return choisir();
    navigator.clipboard.writeText(pre.textContent).then(function () { dire("Copié"); }, choisir);
  });
});
