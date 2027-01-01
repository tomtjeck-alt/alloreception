/* Capture photo directe avec la caméra (hors appel) dans messagerie.html */
(() => {
  if (window.__alloPhotoCamInit) return;
  window.__alloPhotoCamInit = true;

  const btnPhoto = document.getElementById("btn-photo");
  const champPhoto = document.getElementById("champ-photo");
  if (!btnPhoto || !champPhoto) return;

  let flux = null;
  let face = "environment";
  let modale = null;
  let videoEl = null;
  let msgEl = null;

  function arreterFlux() {
    if (flux) {
      flux.getTracks().forEach((t) => t.stop());
      flux = null;
    }
    if (videoEl) videoEl.srcObject = null;
  }

  function fermer() {
    arreterFlux();
    if (modale && modale.open) modale.close();
  }

  async function ouvrirCamera() {
    arreterFlux();
    if (msgEl) msgEl.textContent = "Ouverture de la caméra…";
    try {
      flux = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: face }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      videoEl.srcObject = flux;
      await videoEl.play().catch(() => {});
      if (msgEl) msgEl.textContent = "";
    } catch (_) {
      // Essai sans contrainte facingMode (webcam PC)
      try {
        flux = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        videoEl.srcObject = flux;
        await videoEl.play().catch(() => {});
        if (msgEl) msgEl.textContent = "";
      } catch (err) {
        if (msgEl) msgEl.textContent = "Caméra indisponible ou non autorisée. Utilisez « Choisir une image ».";
      }
    }
  }

  function creerModale() {
    if (modale) return modale;
    modale = document.createElement("dialog");
    modale.className = "boite-dialogue photo-cam-modale";
    modale.setAttribute("aria-label", "Prendre une photo");
    modale.innerHTML =
      '<div class="photo-cam-boite">' +
      '  <div class="photo-cam-tete">' +
      '    <strong>📷 Prendre une photo</strong>' +
      '    <button type="button" class="photo-cam-fermer" aria-label="Fermer">✕</button>' +
      "  </div>" +
      '  <video class="photo-cam-video" autoplay playsinline muted></video>' +
      '  <p class="photo-cam-msg" role="status"></p>' +
      '  <div class="photo-cam-actions">' +
      '    <button type="button" class="bouton bouton-contour-clair bouton-petit photo-cam-flip" title="Changer de caméra">🔄 Caméra</button>' +
      '    <button type="button" class="bouton bouton-jaune photo-cam-capturer">📸 Capturer</button>' +
      '    <button type="button" class="bouton bouton-contour-clair bouton-petit photo-cam-fichier">📁 Fichier</button>' +
      "  </div>" +
      "</div>";
    document.body.appendChild(modale);

    videoEl = modale.querySelector(".photo-cam-video");
    msgEl = modale.querySelector(".photo-cam-msg");

    modale.querySelector(".photo-cam-fermer").addEventListener("click", fermer);
    modale.addEventListener("close", arreterFlux);

    modale.querySelector(".photo-cam-flip").addEventListener("click", () => {
      face = face === "environment" ? "user" : "environment";
      ouvrirCamera();
    });

    modale.querySelector(".photo-cam-fichier").addEventListener("click", () => {
      fermer();
      champPhoto.click();
    });

    modale.querySelector(".photo-cam-capturer").addEventListener("click", () => {
      if (!videoEl.videoWidth || !videoEl.videoHeight) return;
      const canvas = document.createElement("canvas");
      canvas.width = videoEl.videoWidth;
      canvas.height = videoEl.videoHeight;
      canvas.getContext("2d").drawImage(videoEl, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (!blob) return;
          const fichier = new File([blob], "photo-" + Date.now() + ".jpg", { type: "image/jpeg" });
          const dt = new DataTransfer();
          dt.items.add(fichier);
          champPhoto.files = dt.files;
          champPhoto.dispatchEvent(new Event("change", { bubbles: true }));
          fermer();
        },
        "image/jpeg",
        0.9
      );
    });

    return modale;
  }

  btnPhoto.addEventListener("click", (e) => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
    // Intercepte le clic sur le label/bouton (mais pas le déclenchement programmatique sur l'input)
    if (e.target === champPhoto) return;
    e.preventDefault();
    creerModale().showModal();
    ouvrirCamera();
  });
})();
