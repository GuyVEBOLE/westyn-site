// L'adresse e-mail est assemblée à l'affichage : elle n'est pas écrite en clair dans les pages,
// ce qui gêne les robots qui ramassent les adresses pour envoyer du spam.
document.querySelectorAll("a.courriel").forEach(function (a) {
  var adresse = a.dataset.u + "@" + a.dataset.d;
  a.href = "mailto:" + adresse;
  a.textContent = adresse;
});
