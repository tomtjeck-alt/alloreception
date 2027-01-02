// Coffre-fort privé de l'administration. La base refuse tout autre compte, et exige le code de vérification.
(function () {
  "use strict";
  var C = window.ALLO_CONFIG || {};
  var liste = document.getElementById("coffre-liste");
  if (!liste || !window.supabase || !C.supabaseUrl) return;
  var sb = window.supabase.createClient(C.supabaseUrl, C.supabaseCleAnon);
  var BAC = "coffre-fondateur";
  var NOMS = { juridique: "Juridique et Loi 25", finances: "Finances et subventions", contrats: "Contrats et ententes", administration: "Administration", autres: "Autres documents" };
  var statut = document.getElementById("coffre-statut");
  var form = document.getElementById("coffre-form");

  function dire(texte) { statut.textContent = texte; }
  function taille(o) {
    return o < 1024 * 1024 ? Math.max(1, Math.round(o / 1024)) + " Ko" : (o / 1048576).toFixed(1).replace(".", ",") + " Mo";
  }
  function bouton(texte, libelle, action) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bouton bouton-contour-clair bouton-petit";
    b.textContent = texte;
    b.setAttribute("aria-label", libelle);
    b.addEventListener("click", async function () {
      b.disabled = true;
      try { await action(); } catch (_) { dire("Une erreur est survenue. Réessayez dans un instant."); }
      b.disabled = false;
    });
    return b;
  }

  async function telecharger(d) {
    var r = await sb.storage.from(BAC).download(d.chemin_stockage);
    if (r.error || !r.data) return dire("Impossible de télécharger ce document.");
    var url = URL.createObjectURL(r.data);
    var a = document.createElement("a");
    a.href = url;
    a.download = d.nom_fichier;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
  }

  async function supprimer(d) {
    if (!window.confirm("Supprimer définitivement « " + d.nom_fichier + " » du coffre-fort ?")) return;
    var f = await sb.storage.from(BAC).remove([d.chemin_stockage]);
    if (f.error) return dire("Le document n'a pas pu être supprimé.");
    var r = await sb.from("coffre_documents").delete().eq("id", d.id);
    if (r.error) return dire("Le fichier est supprimé, mais son nom reste dans la liste. Réessayez.");
    await charger();
  }

  function ligne(d) {
    var li = document.createElement("li");
    var infos = document.createElement("div");
    var nom = document.createElement("strong");
    nom.textContent = d.nom_fichier;
    var detail = document.createElement("span");
    detail.textContent = (NOMS[d.categorie] || d.categorie) + " · " + taille(d.taille_octets || 0) + " · " + new Date(d.cree_le).toLocaleDateString("fr-CA", { day: "numeric", month: "long", year: "numeric" });
    infos.append(nom, detail);
    var actions = document.createElement("div");
    actions.className = "coffre-actions";
    actions.append(
      bouton("Télécharger", "Télécharger " + d.nom_fichier, function () { return telecharger(d); }),
      bouton("Supprimer", "Supprimer " + d.nom_fichier, function () { return supprimer(d); })
    );
    li.append(infos, actions);
    return li;
  }

  async function charger() {
    dire("Ouverture du coffre-fort…");
    var aal = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (!aal.data || aal.data.currentLevel !== "aal2") {
      liste.textContent = "";
      form.hidden = true;
      return dire("Connectez-vous avec votre code de vérification pour ouvrir le coffre-fort.");
    }
    var r = await sb.from("coffre_documents").select("id, nom_fichier, categorie, chemin_stockage, taille_octets, cree_le").order("cree_le", { ascending: false });
    liste.textContent = "";
    if (r.error) return dire("Impossible d'ouvrir le coffre-fort. Réessayez dans un instant.");
    form.hidden = false;
    (r.data || []).forEach(function (d) { liste.appendChild(ligne(d)); });
    var n = (r.data || []).length;
    dire(n ? n + (n > 1 ? " documents" : " document") : "Aucun document visible pour ce compte.");
  }

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var champ = document.getElementById("coffre-fichier");
    var b = document.getElementById("coffre-deposer");
    var f = champ.files && champ.files[0];
    if (!f || b.disabled) return;
    if (f.size > 20 * 1024 * 1024) return dire("Ce fichier dépasse 20 Mo.");
    var cat = document.getElementById("coffre-categorie").value;
    var chemin = cat + "/" + Date.now() + "-" + f.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-120);
    b.disabled = true;
    dire("Ajout en cours…");
    try {
      var up = await sb.storage.from(BAC).upload(chemin, f, { upsert: false });
      if (up.error) return dire("Le fichier n'a pas pu être ajouté.");
      var r = await sb.from("coffre_documents").insert({ nom_fichier: f.name.slice(0, 180), categorie: cat, chemin_stockage: chemin, taille_octets: f.size, type_mime: f.type || "application/octet-stream" });
      if (r.error) {
        await sb.storage.from(BAC).remove([chemin]);
        return dire("Le fichier n'a pas pu être ajouté.");
      }
      champ.value = "";
      await charger();
    } catch (_) {
      dire("Une erreur est survenue. Réessayez dans un instant.");
    } finally {
      b.disabled = false;
    }
  });

  // Rien n'est demandé au serveur tant que la page du coffre n'est pas ouverte.
  function siOuvert() {
    var page = document.querySelector('.admin-page[data-page="coffre"]');
    if (page && !page.hidden) charger().catch(function () { dire("Impossible d'ouvrir le coffre-fort. Réessayez dans un instant."); });
    else liste.textContent = "";
  }
  document.addEventListener("admin:page", siOuvert);
  siOuvert();
})();
