// Démo interactive en direct de la vitrine Bento (index.html)
(function () {
  "use strict";
  const demo = document.getElementById("vb-demo");
  if (!demo) return;

  const SCENARIOS = {
    garage: {
      chat: [
        { qui: "client", txt: "Bonjour, j'ai besoin d'un changement de pneus et d'une vérification de freins cette semaine." },
        { qui: "ia", txt: "Bonjour ! Avec plaisir. J'ai une disponibilité jeudi à 9 h 30 ou vendredi à 14 h. Qu'est-ce qui vous convient le mieux ?" },
        { qui: "client", txt: "Jeudi 9 h 30 c'est parfait, je m'appelle Marc Tremblay." },
        { qui: "ia", txt: "C'est confirmé jeudi à 9 h 30, Marc ! Vous recevez la confirmation par SMS à l'instant." },
      ],
      actions: [
        "📅 RDV ajouté dans Google Agenda (Jeu 9 h 30)",
        "💬 SMS anti-no-show 24 h / 2 h programmé",
        "👥 Fiche « Marc Tremblay » créée dans le CRM",
        "🧾 Devis + facture TPS/TVQ prêts en 1 clic",
      ],
    },
    clinique: {
      chat: [
        { qui: "client", txt: "Hi, do you have an opening for a dental cleaning tomorrow afternoon?" },
        { qui: "ia", txt: "Hello! Yes, we have an opening tomorrow at 2:15 PM with our hygienist. May I have your name to book it?" },
        { qui: "client", txt: "Sarah Wilson. Thanks so much!" },
        { qui: "ia", txt: "You're all set for tomorrow at 2:15 PM, Sarah. A reminder SMS is on its way." },
      ],
      actions: [
        "🌍 Bascule automatique en anglais naturel",
        "📅 RDV synchronisé dans l'agenda clinique",
        "✉️ Résumé complet + transcription envoyés",
        "🔒 Données hébergées à Montréal (Loi 25)",
      ],
    },
    urgence: {
      chat: [
        { qui: "client", txt: "Allô ! Mon chauffe-eau coule partout dans le sous-sol, avez-vous quelqu'un tout de suite ?" },
        { qui: "ia", txt: "Je comprends l'urgence ! Je crée un ticket prioritaire immédiatement et je vous transfère directement au technicien de garde." },
        { qui: "client", txt: "Merci tellement, je reste en ligne !" },
      ],
      actions: [
        "🔴 Ticket SAV « Urgence » créé en 1 seconde",
        "📲 Transfert d'appel direct au technicien de garde",
        "📷 Lien MMS ouvert pour recevoir une photo de la fuite",
        "✍️ Contrat d'intervention façon DocuSign prêt",
      ],
    },
  };

  const chatEl = document.getElementById("vb-chat");
  const actEl = document.getElementById("vb-actions");
  const tabs = Array.from(demo.querySelectorAll(".vb-tab"));

  function afficher(cle) {
    const sc = SCENARIOS[cle] || SCENARIOS.garage;
    tabs.forEach((b) => b.classList.toggle("actif", b.dataset.sc === cle));
    chatEl.textContent = "";
    sc.chat.forEach((m, i) => {
      const d = document.createElement("div");
      d.className = "vb-msg " + m.qui;
      d.style.animationDelay = (i * 0.08) + "s";
      d.textContent = m.txt;
      chatEl.appendChild(d);
    });
    actEl.textContent = "";
    const h = document.createElement("h4");
    h.textContent = "⚡ Actions exécutées automatiquement";
    actEl.appendChild(h);
    sc.actions.forEach((a) => {
      const item = document.createElement("div");
      item.className = "vb-action-item";
      item.textContent = a;
      actEl.appendChild(item);
    });
  }

  tabs.forEach((b) => b.addEventListener("click", () => afficher(b.dataset.sc)));
  afficher("garage");
})();
