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
      btn.textContent = t === "clair" ? "🌙 Saphir" : "☀️ Ciel clair";
      btn.title = t === "clair" ? "Passer en thème bleu saphir" : "Passer en thème bleu ciel clair";
    }
  }

  appliquer(theme);

  function monterBouton() {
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
