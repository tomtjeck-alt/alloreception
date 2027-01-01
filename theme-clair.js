/* Bascule thème Clair (blanc perlé doré) / Saphir lumineux — mémorisé dans localStorage */
(() => {
  if (window.__alloThemeInit) return;
  window.__alloThemeInit = true;

  const CLE = "allo_theme";
  let theme = "saphir";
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
      btn.textContent = t === "clair" ? "🌙 Saphir" : "☀️ Clair";
      btn.title = t === "clair" ? "Passer en thème bleu saphir lumineux" : "Passer en thème blanc perlé clair";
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
