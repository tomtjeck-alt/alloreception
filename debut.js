// Chargé dans <head>, avant le premier affichage : évite le changement de couleur et le saut de page à l'ouverture.
(function () {
  var racine = document.documentElement, theme = "clair";
  try { if (localStorage.getItem("allo_theme_v2") === "saphir") theme = "saphir"; } catch (_) {}
  if (theme === "clair") racine.setAttribute("data-theme", "clair");
  else racine.removeAttribute("data-theme");
  // Pages à volets : on attend que script.js ait choisi le bon volet (2 secondes au maximum)
  if (/^\/((index|solution|forfaits)(\.html)?)?$/.test(location.pathname)) {
    racine.classList.add("volet-en-attente");
    setTimeout(function () { racine.classList.remove("volet-en-attente"); }, 2000);
  }
})();
