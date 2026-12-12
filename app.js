(() => {
  "use strict";
  const WA_NUMBER = "27620223129";
  const tabs = ["home", "diagnose", "services", "projects", "contact"];
  const views = tabs.map((name) => document.getElementById("view-" + name));
  const toastNode = document.getElementById("toast");
  let toastTimer = null;
  let deferredInstallPrompt = null;
  let selectedPhoto = null;
  let photoPreviewUrl = null;
  let compressedPhoto = null;
  let currentReportText = "";
  let currentStep = 1;

  function showToast(message) {
    toastNode.textContent = message;
    toastNode.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastNode.classList.remove("is-visible"), 3600);
  }

  function navigate(name) {
    if (!tabs.includes(name)) name = "home";
    views.forEach((view) => {
      const active = view.id === "view-" + name;
      view.classList.toggle("is-active", active);
      view.hidden = !active;
    });
    document.querySelectorAll("[data-nav]").forEach((item) => {
      const active = item.dataset.nav === name;
      item.classList.toggle("is-active", active);
      if (item.matches("button")) item.setAttribute("aria-current", active ? "page" : "false");
    });
    if (window.location.hash !== "#" + name) history.replaceState(null, "", "#" + name);
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-nav]");
    if (trigger) {
      event.preventDefault();
      navigate(trigger.dataset.nav);
    }
  });
  window.addEventListener("hashchange", () => {
    const name = window.location.hash.replace("#", "");
    if (tabs.includes(name)) navigate(name);
  });
  document.getElementById("current-year").textContent = String(new Date().getFullYear());
  const initialTab = window.location.hash.replace("#", "");
  navigate(tabs.includes(initialTab) ? initialTab : "home");

  const installButton = document.getElementById("install-button");
  const installDialog = document.getElementById("install-dialog");
  function closeInstall() {
    if (typeof installDialog.close === "function") installDialog.close();
    else installDialog.removeAttribute("open");
  }
  document.getElementById("close-install-dialog").addEventListener("click", closeInstall);
  document.getElementById("close-install-guide").addEventListener("click", closeInstall);
  function isInstalled() {
    return window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches ||
      window.navigator.standalone === true;
  }
  function syncInstallButton() { installButton.hidden = isInstalled(); }
  syncInstallButton();
  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    syncInstallButton();
    showToast("Genesis is now on your home screen.");
  });
  const standaloneQuery = window.matchMedia("(display-mode: standalone)");
  if (standaloneQuery.addEventListener) standaloneQuery.addEventListener("change", syncInstallButton);
  document.addEventListener("visibilitychange", syncInstallButton);
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    syncInstallButton();
  });
  installButton.addEventListener("click", async () => {
    if (isInstalled()) { syncInstallButton(); return; }
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice.catch(() => null);
      deferredInstallPrompt = null;
      if (choice && choice.outcome === "accepted") showToast("Genesis is being added to your home screen.");
      syncInstallButton();
      return;
    }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    document.getElementById("install-step-one").textContent = ios ? "Open this app in Safari, then tap the Share button." : "Open your browser menu (usually the three dots).";
    document.getElementById("install-step-two").textContent = ios ? "Scroll the share menu and choose “Add to Home Screen”." : "Choose “Install app” or “Add to Home Screen”.";
    document.getElementById("install-step-three").textContent = ios ? "Tap Add. Genesis will appear on your home screen." : "Confirm Install or Add to finish.";
    document.getElementById("install-instructions").textContent = ios ? "On iPhone and iPad, install Genesis from Safari using the Share menu." : "Your browser may show an install option in its menu when the app is ready to install.";
    if (typeof installDialog.showModal === "function") installDialog.showModal();
    else installDialog.setAttribute("open", "");
  });

  function openWhatsApp(message) {
    const url = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(message);
    window.open(url, "_blank", "noopener,noreferrer");
  }
  document.querySelectorAll("[data-service]").forEach((button) => {
    button.addEventListener("click", () => openWhatsApp("Hi Genesis Best Service, I would like help with: " + button.dataset.service + ". Please let me know the next step."));
  });

  const form = document.getElementById("diagnosis-form");
  const photoInput = document.getElementById("photo-input");
  const uploadZone = document.getElementById("upload-zone");
  const photoPreview = document.getElementById("photo-preview");
  const photoPreviewImage = document.getElementById("photo-preview-image");
  const feedback = document.getElementById("form-feedback");
  const loading = document.getElementById("assessment-loading");
  const result = document.getElementById("assessment-result");
  const submitButton = document.getElementById("assessment-submit");
  const submitButtonInitial = submitButton.innerHTML;

  function setFeedback(message, type) {
    feedback.textContent = message || "";
    feedback.className = "form-feedback" + (type ? " is-" + type : "");
  }
  function updateStep(step) {
    currentStep = step;
    document.querySelectorAll(".flow-step").forEach((panel) => {
      const active = Number(panel.dataset.step) === step;
      panel.hidden = !active;
      panel.classList.toggle("is-active", active);
    });
    document.querySelectorAll(".progress-step").forEach((node) => {
      const number = Number(node.dataset.progress);
      node.classList.toggle("is-current", number === step);
      node.classList.toggle("is-complete", number < step);
    });
    setFeedback("");
  }
  function clearPhoto() {
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    photoPreviewUrl = null;
    selectedPhoto = null;
    compressedPhoto = null;
    photoInput.value = "";
    photoPreviewImage.removeAttribute("src");
    photoPreview.hidden = true;
    uploadZone.hidden = false;
    uploadZone.classList.remove("is-dragging");
  }
  function previewPhoto(file) {
    if (!file) return;
    const validTypes = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "image/avif"];
    if (!validTypes.includes(file.type)) {
      clearPhoto();
      setFeedback("Choose a JPG, PNG or WEBP photo. Some HEIC photos may need to be saved as JPG first.", "error");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      clearPhoto();
      setFeedback("This photo is larger than 10 MB. Please choose a smaller photo.", "error");
      return;
    }
    selectedPhoto = file;
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    photoPreviewUrl = URL.createObjectURL(file);
    photoPreviewImage.src = photoPreviewUrl;
    document.getElementById("photo-file-name").textContent = file.name || "Plumbing issue photo";
    photoPreview.hidden = false;
    uploadZone.hidden = true;
    setFeedback("Photo added. You can continue to the next step.", "success");
  }
  photoInput.addEventListener("change", () => previewPhoto(photoInput.files && photoInput.files[0]));
  document.getElementById("remove-photo").addEventListener("click", () => {
    clearPhoto();
    setFeedback("Photo removed. Add another photo to continue.");
  });
  ["dragenter", "dragover"].forEach((name) => uploadZone.addEventListener(name, (event) => {
    event.preventDefault();
    uploadZone.classList.add("is-dragging");
  }));
  ["dragleave", "drop"].forEach((name) => uploadZone.addEventListener(name, (event) => {
    event.preventDefault();
    uploadZone.classList.remove("is-dragging");
  }));
  uploadZone.addEventListener("drop", (event) => {
    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    if (file) previewPhoto(file);
  });
  document.getElementById("photo-continue").addEventListener("click", () => {
    if (!selectedPhoto) { setFeedback("Please take or choose a photo first.", "error"); return; }
    updateStep(2);
  });
  document.getElementById("problem-continue").addEventListener("click", () => {
    const location = document.getElementById("issue-location");
    const type = document.getElementById("issue-type");
    if (!location.value || !type.value) {
      if (!location.value) location.focus();
      else type.focus();
      setFeedback("Please choose where the issue is and what you have noticed.", "error");
      return;
    }
    updateStep(3);
  });
  document.querySelectorAll("[data-back]").forEach((button) => button.addEventListener("click", () => updateStep(Number(button.dataset.back))));
  document.getElementById("issue-details").addEventListener("input", (event) => {
    document.getElementById("details-count").textContent = String(event.target.value.length);
  });

  function compressImage(file) {
    return new Promise((resolve, reject) => {
      if (!window.createImageBitmap) { reject(new Error("Photo preparation is not supported in this browser. Please use a recent browser or contact Genesis on WhatsApp.")); return; }
      createImageBitmap(file).then(async (bitmap) => {
        try {
          const maxSide = 1440;
          const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(bitmap.width * scale));
          canvas.height = Math.max(1, Math.round(bitmap.height * scale));
          const context = canvas.getContext("2d", { alpha: false });
          if (!context) throw new Error("Photo processing is not available in this browser.");
          context.fillStyle = "#ffffff";
          context.fillRect(0, 0, canvas.width, canvas.height);
          context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
          if (bitmap.close) bitmap.close();
          const makeBlob = (quality) => new Promise((res, rej) => canvas.toBlob((blob) => blob ? res(blob) : rej(new Error("Could not prepare this photo.")), "image/jpeg", quality));
          let blob = await makeBlob(.78);
          if (blob.size > 2.35 * 1024 * 1024) blob = await makeBlob(.62);
          if (blob.size > 2.5 * 1024 * 1024) throw new Error("This photo is still too large. Please take a closer photo.");
          resolve(new File([blob], "genesis-plumbing-photo.jpg", { type: "image/jpeg", lastModified: Date.now() }));
        } catch (error) { reject(error); }
      }).catch(reject);
    });
  }
  function readAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("We could not read your photo. Please try again."));
      reader.readAsDataURL(file);
    });
  }
  function makeReport(assessment) {
    const name = document.getElementById("customer-name").value.trim();
    const phone = document.getElementById("customer-phone").value.trim();
    const area = document.getElementById("customer-area").value.trim();
    const location = document.getElementById("issue-location").value;
    const issue = document.getElementById("issue-type").value;
    const details = document.getElementById("issue-details").value.trim();
    const lines = [
      "GENESIS BEST SERVICE — CUSTOMER PHOTO CHECK",
      "Please help me review this plumbing issue. This is an AI-assisted preliminary visual assessment, not a confirmed diagnosis.",
      "",
      "CUSTOMER DETAILS",
      "Name: " + name,
      "WhatsApp: " + phone,
      "Area: " + area,
      "Problem location: " + location,
      "What I noticed: " + issue,
      details ? "Extra details: " + details : "",
      "",
      "PRELIMINARY FIRST LOOK",
      "Issue: " + (assessment.issue_title || "Plumbing issue review"),
      "Suggested attention: " + String(assessment.urgency || "routine").toUpperCase(),
      "Reason: " + (assessment.urgency_reason || ""),
      "Summary: " + (assessment.summary || ""),
      "",
      "VISIBLE OBSERVATIONS",
      ...(assessment.visible_observations || []).map((item) => "- " + item),
      "",
      "POSSIBLE CAUSES (NOT CONFIRMED)",
      ...(assessment.possible_causes || []).map((item) => "- " + item.cause + " (" + item.likelihood + "): " + item.explanation),
      "",
      "SAFE NEXT STEPS",
      ...(assessment.safe_next_steps || []).map((item) => "- " + item),
      "",
      "Plumber should check: " + (assessment.professional_check || ""),
      "Safety note: " + (assessment.safety_notice || ""),
      "",
      "Please advise me on the next step. Thank you."
    ];
    return lines.filter((line) => line !== "").join("\n");
  }
  function fillTextList(node, items, fallback) {
    node.replaceChildren();
    const safeItems = Array.isArray(items) ? items.filter((item) => typeof item === "string" && item.trim()) : [];
    (safeItems.length ? safeItems : [fallback]).forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      node.append(li);
    });
  }
  function renderAssessment(assessment) {
    document.getElementById("result-title").textContent = assessment.is_plumbing_related ? (assessment.issue_title || "Preliminary plumbing assessment") : "We need a clearer plumbing photo";
    document.getElementById("result-summary").textContent = assessment.summary || "The photo gives us a starting point, but a plumber may need more information.";
    const urgency = document.getElementById("result-urgency");
    const urgencyPanel = document.getElementById("urgency-panel");
    urgency.textContent = String(assessment.urgency || "routine").replace(/_/g, " ").toUpperCase();
    urgencyPanel.dataset.level = assessment.urgency || "routine";
    document.getElementById("result-urgency-reason").textContent = assessment.urgency_reason || "A plumber should confirm how quickly this needs attention.";
    fillTextList(document.getElementById("result-observations"), assessment.visible_observations, "No clear plumbing features could be identified from this photo.");
    fillTextList(document.getElementById("result-next-steps"), assessment.safe_next_steps, "Ask a qualified plumber to assess the issue before attempting a repair.");
    const causes = document.getElementById("result-causes");
    causes.replaceChildren();
    const causeItems = Array.isArray(assessment.possible_causes) ? assessment.possible_causes : [];
    if (!causeItems.length) {
      const p = document.createElement("p");
      p.className = "report-summary";
      p.textContent = "There is not enough visual evidence to suggest a likely cause.";
      causes.append(p);
    } else {
      causeItems.forEach((item) => {
        const card = document.createElement("article");
        card.className = "cause-item";
        const title = document.createElement("strong");
        title.textContent = item.cause || "Possible cause";
        const explanation = document.createElement("p");
        explanation.textContent = item.explanation || "A plumber will need to confirm this.";
        const likelihood = document.createElement("small");
        likelihood.textContent = "POSSIBILITY: " + String(item.likelihood || "uncertain").toUpperCase();
        card.append(title, explanation, likelihood);
        causes.append(card);
      });
    }
    document.getElementById("result-professional-check").textContent = assessment.professional_check || "A plumber should inspect the source and surrounding pipework.";
    document.getElementById("result-safety-notice").textContent = assessment.safety_notice || "Do not attempt work that could expose you to water, electricity or sewage.";
    currentReportText = makeReport(assessment);
    result.hidden = false;
    result.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (currentStep !== 3) return;
    const name = document.getElementById("customer-name");
    const phone = document.getElementById("customer-phone");
    const area = document.getElementById("customer-area");
    const consent = document.getElementById("photo-consent");
    for (const field of [name, phone, area]) {
      if (!field.value.trim()) { field.focus(); setFeedback("Please complete your name, WhatsApp number and area.", "error"); return; }
    }
    if (phone.value.trim().replace(/[^0-9+]/g, "").length < 8) {
      phone.focus();
      setFeedback("Please enter a valid WhatsApp number so Genesis can reach you.", "error");
      return;
    }
    if (!consent.checked) { consent.focus(); setFeedback("Please confirm the photo and contact permission to continue.", "error"); return; }
    if (!selectedPhoto) { updateStep(1); setFeedback("Your photo is missing. Please add it again.", "error"); return; }

    const originalText = submitButtonInitial;
    submitButton.disabled = true;
    submitButton.textContent = "Preparing your photo…";
    form.hidden = true;
    loading.hidden = false;
    result.hidden = true;
    setFeedback("");
    const loadingStatus = document.getElementById("loading-status-text");
    try {
      loadingStatus.textContent = "Preparing your photo…";
      compressedPhoto = await compressImage(selectedPhoto);
      const imageDataUrl = await readAsDataUrl(compressedPhoto);
      loadingStatus.textContent = "Reviewing visible details…";
      const response = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageDataUrl: imageDataUrl,
          issueLocation: document.getElementById("issue-location").value,
          issueType: document.getElementById("issue-type").value,
          issueDetails: document.getElementById("issue-details").value.trim(),
          website: ""
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "The photo assessment could not be completed. Please try again.");
      if (!data.assessment) throw new Error("The assessment came back incomplete. Please try again.");
      loading.hidden = true;
      renderAssessment(data.assessment);
      setFeedback("Your first-look report is ready. Send it to Genesis for a plumber to review.", "success");
      document.getElementById("share-guidance").textContent = "Your report includes your contact details. Review the WhatsApp message before sending it to Genesis.";
    } catch (error) {
      loading.hidden = true;
      form.hidden = false;
      updateStep(3);
      setFeedback(error.message || "Something went wrong. Please try again or contact Genesis on WhatsApp.", "error");
      form.scrollIntoView({ behavior: "smooth", block: "start" });
    } finally {
      submitButton.disabled = false;
      submitButton.innerHTML = originalText;
    }
  });

  document.getElementById("share-report").addEventListener("click", async () => {
    if (!currentReportText) return;
    const shareText = currentReportText + "\n\nGenesis Best Service · 062 022 3129";
    const file = compressedPhoto;
    try {
      if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: "Genesis Best Service photo assessment", text: shareText, files: [file] });
        document.getElementById("share-guidance").textContent = "Share sheet opened. Choose WhatsApp, review the message and press Send.";
        return;
      }
      openWhatsApp(shareText + "\n\nI will attach my plumbing photo in this chat.");
      document.getElementById("share-guidance").textContent = "WhatsApp opened with your report. Please attach your plumbing photo in the chat before sending.";
    } catch (error) {
      if (error && error.name === "AbortError") document.getElementById("share-guidance").textContent = "Sharing was cancelled. Your report is still here whenever you are ready.";
      else showToast("WhatsApp could not be opened. Please copy the report and try again.");
    }
  });
  document.getElementById("copy-report").addEventListener("click", async () => {
    if (!currentReportText) return;
    try {
      await navigator.clipboard.writeText(currentReportText);
      showToast("Assessment report copied.");
    } catch (error) {
      const helper = document.createElement("textarea");
      helper.value = currentReportText;
      helper.style.position = "fixed";
      helper.style.opacity = "0";
      document.body.append(helper);
      helper.select();
      const copied = document.execCommand("copy");
      helper.remove();
      showToast(copied ? "Assessment report copied." : "Copy is not available in this browser.");
    }
  });
  document.getElementById("start-over").addEventListener("click", () => {
    currentReportText = "";
    result.hidden = true;
    form.hidden = false;
    form.reset();
    clearPhoto();
    document.getElementById("details-count").textContent = "0";
    submitButton.innerHTML = submitButtonInitial;
    updateStep(1);
    setFeedback("Your next photo will be prepared securely in your browser before it is sent for assessment.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/service-worker.js").catch((error) => console.warn("Genesis offline support could not be registered:", error));
    });
  }
})();