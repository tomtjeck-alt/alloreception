/* Animation interactive Réceptionniste Virtuelle inspirée de Solma */
(() => {
  const cartes = Array.from(document.querySelectorAll(".solma-carte"));
  const etatEl = document.getElementById("solma-etat");
  const phraseEl = document.getElementById("solma-phrase");
  if (!cartes.length || !etatEl || !phraseEl) return;

  const etapes = [
    {
      etat: "● Appel entrant · Décroché en 1,8 s",
      phrase: "« Bonjour, ici votre réceptionniste Allo Réception ! Comment puis-je vous aider aujourd'hui ? »",
    },
    {
      etat: "● Agenda synchronisé · Rappel SMS",
      phrase: "« Parfait, votre rendez-vous est confirmé pour demain à 10 h 30. Je vous envoie le SMS tout de suite. »",
    },
    {
      etat: "● Allo Gestion · Fiche & contrat prêts",
      phrase: "« La fiche client est créée dans votre CRM et le devis avec lien de signature vient de partir. »",
    },
  ];

  let idx = 0;
  function activer(i) {
    idx = i % etapes.length;
    cartes.forEach((c, k) => c.classList.toggle("actif", k === idx));
    etatEl.textContent = etapes[idx].etat;
    phraseEl.style.opacity = "0";
    setTimeout(() => {
      phraseEl.textContent = etapes[idx].phrase;
      phraseEl.style.opacity = "1";
    }, 160);
  }

  cartes.forEach((c, i) => {
    c.addEventListener("click", () => {
      activer(i);
      clearInterval(timer);
      timer = setInterval(() => activer(idx + 1), 4600);
    });
  });

  let timer = setInterval(() => activer(idx + 1), 4600);
})();
