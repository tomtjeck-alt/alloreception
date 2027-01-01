/* Thème Bleu Ciel & Blanc Perlé Doré par défaut partout + bascule vers Saphir (mémorisé dans localStorage) */
(() => {
  if (window.__alloThemeInit) return;
  window.__alloThemeInit = true;

  const CLE = "allo_theme_v2";
  let theme = "clair";
  try {
    const sauve = localStorage.getItem(CLE);
    if (sauve === "clair" || sauve === "saphir") theme = sauve;
  } catch (_) {}

  function appliquer(t) {
    theme = t;
    if (t === "clair") document.documentElement.setAttribute("data-theme", "clair");
    else document.documentElement.removeAttribute("data-theme");
    try { localStorage.setItem(CLE, t); } catch (_) {}
    const btn = document.getElementById("btn-theme-toggle");
    if (btn) {
      // Le dessin montre le mode où l'on va : lune = sombre, soleil = clair
      const anglais = /^en/i.test(document.documentElement.lang || "");
      const libelle = t === "clair"
        ? (anglais ? "Switch to dark mode" : "Passer en mode sombre")
        : (anglais ? "Switch to light mode" : "Passer en mode clair");
      btn.innerHTML = t === "clair"
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z" fill="currentColor"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.500" fill="currentColor"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300 7 7M17 17l1.700 1.700M18.700 5.300 17 7M7 17l-1.700 1.700" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
      btn.title = libelle;
      btn.setAttribute("aria-label", libelle);
    }
  }

  appliquer(theme);

  function ajouterDrapeauLogo() {
    const svgDrapeau =
      '<svg class="drapeau-ca" viewBox="0 0 28 16" width="22" height="13" aria-label="Canada" role="img">' +
      '<rect width="28" height="16" fill="#FFFFFF"/>' +
      '<rect width="7" height="16" fill="#D80621"/>' +
      '<rect x="21" width="7" height="16" fill="#D80621"/>' +
      '<path d="M14 2.6l1 2.7 1.9-.7-.6 2.1 2.2.4-1.4 1.5.6 1.3-2.3-.2.2 2.4h-1.2l-.4 1.3-.4-1.3h-1.2l.2-2.4-2.3.2.6-1.3-1.4-1.5 2.2-.4-.6-2.1 1.9.7z" fill="#D80621"/>' +
      '</svg>';
    document.querySelectorAll("header .logo, .entete .logo").forEach((el) => {
      if (!el.querySelector(".drapeau-ca")) el.insertAdjacentHTML("beforeend", svgDrapeau);
    });
  }

  function monterBouton() {
    ajouterDrapeauLogo();
    const menu = document.getElementById("menu");
    if (!menu || document.getElementById("btn-theme-toggle")) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "btn-theme-toggle";
    btn.className = "btn-theme-toggle";
    btn.addEventListener("click", () => appliquer(theme === "clair" ? "saphir" : "clair"));
    menu.appendChild(btn);
    appliquer(theme);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", monterBouton);
  else monterBouton();
})();
