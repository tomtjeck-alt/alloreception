// Lecteur animé interactif en 5 scènes pour solution.html (façon Story Structure SaaS)
(function () {
  "use strict";
  const wrap = document.getElementById("sp-promo-player");
  if (!wrap) return;

  const scenes = Array.from(wrap.querySelectorAll(".sp-scene"));
  const chaps = Array.from(wrap.querySelectorAll(".sp-chap"));
  const barre = document.getElementById("sp-progres");
  const btnPlay = document.getElementById("sp-toggle-play");
  const chrono = document.getElementById("sp-chrono");
  if (!scenes.length) return;

  const DUREE_MS = 6500;
  let idx = 0;
  let enLecture = true;
  let debut = performance.now();

  function afficher(nouvelIdx) {
    idx = (nouvelIdx + scenes.length) % scenes.length;
    scenes.forEach((s, i) => s.classList.toggle("active", i === idx));
    chaps.forEach((c, i) => {
      c.classList.toggle("actif", i === idx);
      c.setAttribute("aria-selected", i === idx ? "true" : "false");
    });
    if (chrono) chrono.textContent = "Scène " + (idx + 1) + " / " + scenes.length;
    debut = performance.now();
    if (barre) barre.style.width = "0%";
  }

  chaps.forEach((c, i) => {
    c.addEventListener("click", () => afficher(i));
  });

  if (btnPlay) {
    btnPlay.addEventListener("click", () => {
      enLecture = !enLecture;
      btnPlay.textContent = enLecture ? "⏸ Pause" : "▶ Lire";
      debut = performance.now();
    });
  }

  function tick(now) {
    if (enLecture) {
      const ecoule = now - debut;
      const pct = Math.min(100, (ecoule / DUREE_MS) * 100);
      if (barre) barre.style.width = pct.toFixed(1) + "%";
      if (ecoule >= DUREE_MS) afficher(idx + 1);
    }
    requestAnimationFrame(tick);
  }

  afficher(0);
  requestAnimationFrame(tick);
})();
