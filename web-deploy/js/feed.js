(function () {
  "use strict";

  const CATEGORY_STYLES = {
    accident: { label: "Accident", color: "#DC2626", icon: "car_crash" },
    fighting: { label: "Fighting", color: "#D97706", icon: "sports_martial_arts" },
    rioting: { label: "Rioting", color: "#7C3AED", icon: "emergency_share" },
    other: { label: "Other", color: "#2BC48A", icon: "warning" }
  };
  const CATEGORIES = ["accident", "fighting", "rioting", "other"];
  const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
  let incidents = [];
  let activeCategory = "all";
  let currentIncident = null;
  let isLoading = false;
  let isReportSubmitting = false;

  const element = (id) => document.getElementById(id);

  function showToast(message) {
    const toast = element("statusToast");
    const text = element("toastMessage");
    if (!toast || !text) return;

    text.textContent = message;
    toast.classList.remove("hidden");
    toast.classList.add("flex");
    window.setTimeout(() => {
      toast.classList.add("hidden");
      toast.classList.remove("flex");
    }, 2400);
  }

  function setReportStatus(message, isError) {
    const status = element("reportSubmissionStatus");
    if (!status) return;

    status.textContent = message;
    status.setAttribute("role", isError ? "alert" : "status");
    status.classList.toggle("hidden", !message);
  }

  function setReportFormBusy(isBusy) {
    isReportSubmitting = isBusy;
    const form = element("reportSubmissionForm");
    const closeButton = element("closeReportSubmissionBtn");
    const submitButton = element("reportSubmitBtn");
    const submitLabel = element("reportSubmitLabel");
    const spinner = element("reportSubmitSpinner");
    const captureButton = element("captureReportLocationBtn");

    if (form) {
      Array.from(form.elements).forEach((control) => {
        control.disabled = isBusy;
      });
    }
    if (closeButton) closeButton.disabled = isBusy;
    if (submitButton) submitButton.disabled = isBusy;
    if (captureButton) captureButton.disabled = isBusy;
    if (submitLabel) submitLabel.textContent = isBusy ? "Submitting..." : "Submit report";
    if (spinner) spinner.classList.toggle("hidden", !isBusy);
  }

  function setReportLocation(position, message, preserveExisting) {
    const latitude = element("reportLatitudeInput");
    const longitude = element("reportLongitudeInput");
    const status = element("reportLocationStatus");
    if (latitude && (!preserveExisting || !latitude.value.trim())) {
      latitude.value = String(position.latitude);
    }
    if (longitude && (!preserveExisting || !longitude.value.trim())) {
      longitude.value = String(position.longitude);
    }
    if (status) {
      status.textContent = message || "Location captured. You can edit the coordinates if needed.";
    }
  }

  async function captureReportLocation(preserveExisting) {
    const status = element("reportLocationStatus");
    if (!window.citizenReportGeolocation) {
      if (status) status.textContent = "Location services are unavailable. Enter coordinates manually.";
      return;
    }

    if (status) status.textContent = "Getting your location...";
    try {
      const position = await window.citizenReportGeolocation.captureCurrentPosition();
      window.citizenReportGeolocation.savePosition(position);
      const locationMessage = preserveExisting
        ? `Location captured (±${position.accuracy} m). Existing coordinate entries were kept.`
        : `Location captured (±${position.accuracy} m).`;
      setReportLocation(position, locationMessage, preserveExisting);
    } catch (error) {
      console.warn("Unable to capture the incident location.", error);
      if (status) {
        status.textContent = `${error.message || "Unable to get your location."} You can enter coordinates manually.`;
      }
    }
  }

  async function initializeReportLocation() {
    const helper = window.citizenReportGeolocation;
    if (!helper) {
      const status = element("reportLocationStatus");
      if (status) status.textContent = "Location services are unavailable. Enter coordinates manually.";
      return;
    }

    try {
      const savedPosition = helper.readSavedPosition();
      if (savedPosition) {
        setReportLocation(savedPosition, `Saved location loaded (±${savedPosition.accuracy} m).`);
        return;
      }
    } catch (error) {
      console.warn("Unable to read the saved incident location.", error);
    }

    const status = element("reportLocationStatus");
    if (status) status.textContent = "Choose Use current location to capture coordinates, or enter them manually.";
  }

  function openReportSubmission() {
    const modal = element("reportSubmissionModal");
    if (!modal) return;
    setReportStatus("", false);
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    document.body.style.overflow = "hidden";
    const title = element("reportTitleInput");
    if (title) title.focus();
    initializeReportLocation();
  }

  function closeReportSubmission(force) {
    if (isReportSubmitting && !force) return;
    const modal = element("reportSubmissionModal");
    if (!modal) return;
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    document.body.style.overflow = "";
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("The selected photo could not be read."));
      reader.readAsDataURL(file);
    });
  }

  function loadImage(dataUrl) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("The selected photo could not be decoded."));
      image.src = dataUrl;
    });
  }

  function canvasToJpeg(canvas, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("The selected photo could not be compressed."));
      }, "image/jpeg", quality);
    });
  }

  function safeImageBaseName(fileName) {
    const baseName = fileName.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^\.+/, "");
    return baseName || "incident-image";
  }

  async function prepareIncidentImage(file) {
    if (!file.type || !/^image\/[^/]+$/i.test(file.type)) {
      throw new Error("Choose a valid image file.");
    }
    if (file.size <= 0) {
      throw new Error("The selected photo is empty.");
    }
    if (file.size <= MAX_IMAGE_SIZE) {
      return {
        body: file,
        contentType: file.type,
        fileName: file.name
      };
    }

    const dataUrl = await readFileAsDataUrl(file);
    const image = await loadImage(dataUrl);
    const maxDimension = 1920;
    const initialScale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
    let width = Math.max(1, Math.round(image.naturalWidth * initialScale));
    let height = Math.max(1, Math.round(image.naturalHeight * initialScale));
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Photo compression is unavailable in this environment.");

    for (let attempt = 0; attempt < 20; attempt += 1) {
      if (attempt > 0 && attempt % 5 === 0) {
        width = Math.max(1, Math.floor(width * 0.8));
        height = Math.max(1, Math.floor(height * 0.8));
      }
      canvas.width = width;
      canvas.height = height;
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);
      context.drawImage(image, 0, 0, width, height);

      const quality = Math.max(0.5, 0.9 - (attempt % 5) * 0.1);
      const blob = await canvasToJpeg(canvas, quality);
      if (blob.size <= MAX_IMAGE_SIZE) {
        return {
          body: blob,
          contentType: "image/jpeg",
          fileName: `${safeImageBaseName(file.name)}.jpg`
        };
      }
    }

    throw new Error("This photo is still larger than 2 MB after compression. Choose a smaller image.");
  }

  function getIncidentFormValues() {
    const title = element("reportTitleInput").value.trim();
    const description = element("reportDescriptionInput").value.trim();
    const category = element("reportCategoryInput").value;
    const latitudeValue = element("reportLatitudeInput").value.trim();
    const longitudeValue = element("reportLongitudeInput").value.trim();
    const latitude = Number(latitudeValue);
    const longitude = Number(longitudeValue);

    if (!title) throw new Error("Enter an incident title.");
    if (!description) throw new Error("Enter an incident description.");
    if (!CATEGORIES.includes(category)) throw new Error("Choose a valid incident category.");
    if (!latitudeValue || !Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      throw new Error("Enter a valid latitude between -90 and 90.");
    }
    if (!longitudeValue || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      throw new Error("Enter a valid longitude between -180 and 180.");
    }

    return { title, description, category, latitude, longitude };
  }

  async function submitIncident(event) {
    event.preventDefault();
    const form = element("reportSubmissionForm");
    if (!form || !form.reportValidity()) return;

    let values;
    try {
      values = getIncidentFormValues();
    } catch (error) {
      setReportStatus(error.message, true);
      return;
    }

    setReportStatus("", false);
    setReportFormBusy(true);
    let uploadedPath = null;

    try {
      let authResult;
      try {
        authResult = await window.supabaseClient.auth.getUser();
      } catch (error) {
        console.error("Unable to verify the current user before report submission.", error);
        throw new Error("Your session could not be verified because of a network error. Try again.");
      }
      const { data: userData, error: userError } = authResult;
      if (userError) {
        console.error("Unable to verify the current user before report submission.", userError);
        if (userError.status === 401 || userError.code === "AuthSessionMissingError") {
          throw new Error("Your session has expired. Sign in again before submitting a report.");
        }
        throw new Error("Your session could not be verified. Check your connection and try again.");
      }
      const user = userData && userData.user;
      if (!user) throw new Error("Your session has expired. Sign in again before submitting a report.");

      let imagePath = null;
      const photoInput = element("reportPhotoInput");
      const selectedFile = photoInput && photoInput.files && photoInput.files[0];
      if (selectedFile) {
        const image = await prepareIncidentImage(selectedFile);
        const safeName = safeImageBaseName(image.fileName);
        const uniquePart = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        const objectPath = `${user.id}/${uniquePart}-${safeName}`;
        let uploadResult;
        try {
          uploadResult = await window.supabaseClient
            .storage
            .from("incident-images")
            .upload(objectPath, image.body, {
              cacheControl: "3600",
              upsert: false,
              contentType: image.contentType
            });
        } catch (error) {
          console.error("Unable to upload the incident photo.", error);
          throw new Error("Photo upload failed because of a network or storage error. Please try again.");
        }
        const { data: uploaded, error: uploadError } = uploadResult;
        if (uploadError) {
          console.error("Unable to upload the incident photo.", uploadError);
          throw new Error("Photo upload failed. Check your connection and try again.");
        }
        uploadedPath = uploaded && uploaded.path ? uploaded.path : objectPath;
        imagePath = uploadedPath;
      }

      const metadata = user.user_metadata || {};
      const displayName = typeof metadata.full_name === "string" && metadata.full_name.trim()
        ? metadata.full_name.trim()
        : ((user.email || "").split("@")[0] || "Citizen Reporter");
      let insertError;
      try {
        const insertResult = await window.supabaseClient
          .from("incidents")
          .insert({
            user_id: user.id,
            author_name: displayName,
            title: values.title,
            description: values.description,
            category: values.category,
            latitude: values.latitude,
            longitude: values.longitude,
            image_url: imagePath
          });
        insertError = insertResult.error;
      } catch (error) {
        insertError = error;
      }

      if (insertError) {
        console.error("Unable to insert the incident report.", insertError);
        if (uploadedPath) {
          let cleanupError = null;
          try {
            const cleanupResult = await window.supabaseClient
              .storage
              .from("incident-images")
              .remove([uploadedPath]);
            cleanupError = cleanupResult.error;
          } catch (error) {
            cleanupError = error;
          }
          if (cleanupError) {
            console.error("Unable to remove the uploaded photo after report insertion failed.", cleanupError);
            throw new Error("The report could not be saved, and its uploaded photo could not be removed. Please contact support.");
          }
        }
        throw new Error("The report could not be saved. Check your connection and try again.");
      }

      try {
        const locationHelper = window.citizenReportGeolocation;
        if (locationHelper) sessionStorage.removeItem(locationHelper.storageKey);
      } catch (error) {
        console.warn("Unable to clear the saved incident location after submission.", error);
      }
      form.reset();
      setReportStatus("", false);
      closeReportSubmission(true);
      applyFilter("all");
      const refreshed = await loadIncidents();
      showToast(refreshed ? "Report submitted successfully." : "Report submitted, but the feed could not be refreshed.");
    } catch (error) {
      console.error("Incident report submission failed.", error);
      setReportStatus(error.message || "Unable to submit the report. Please try again.", true);
    } finally {
      setReportFormBusy(false);
    }
  }

  function setText(id, value) {
    const target = element(id);
    if (target) target.textContent = value;
  }

  function setProfile(user) {
    const metadata = user.user_metadata || {};
    const name = typeof metadata.full_name === "string" && metadata.full_name.trim()
      ? metadata.full_name.trim()
      : (user.email || "Citizen Report");
    const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

    setText("profileName", name);
    setText("profileEmail", user.email || "");
    setText("profileInitials", initials || "CR");
  }

  function categoryFor(value) {
    const key = typeof value === "string" ? value.toLowerCase() : "";
    return CATEGORY_STYLES[key] || {
      label: key ? key.charAt(0).toUpperCase() + key.slice(1) : "Other",
      color: "#525A65",
      icon: "report"
    };
  }

  function formatCoordinates(incident) {
    if (incident.latitude == null || incident.longitude == null) {
      return "Coordinates unavailable";
    }

    return `${incident.latitude}, ${incident.longitude}`;
  }

  function mapUrlFor(incident) {
    if (incident.latitude == null || incident.longitude == null) return "";
    const latitude = Number(incident.latitude);
    const longitude = Number(incident.longitude);
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
        !Number.isFinite(longitude) || longitude < -180 || longitude > 180) return "";
    return `https://maps.google.com/?q=${encodeURIComponent(`${latitude},${longitude}`)}`;
  }

  function formatRelativeTime(value) {
    const timestamp = Date.parse(value);
    if (!Number.isFinite(timestamp)) return "Time unavailable";

    const seconds = Math.round((timestamp - Date.now()) / 1000);
    const units = [
      ["year", 31536000],
      ["month", 2592000],
      ["week", 604800],
      ["day", 86400],
      ["hour", 3600],
      ["minute", 60],
      ["second", 1]
    ];
    const [unit, unitSeconds] = units.find(([, size]) => Math.abs(seconds) >= size) || units[units.length - 1];
    return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(Math.round(seconds / unitSeconds), unit);
  }

  function updateCategoryCounts() {
    const counts = new Map(CATEGORIES.map((category) => [category, 0]));
    incidents.forEach((incident) => {
      const category = typeof incident.category === "string" ? incident.category.toLowerCase() : "";
      if (counts.has(category)) counts.set(category, counts.get(category) + 1);
    });

    document.querySelectorAll(".category-tab").forEach((tab) => {
      const category = tab.dataset.category;
      const count = category === "all" ? incidents.length : counts.get(category) || 0;
      const countElement = tab.querySelector(".category-count");
      if (countElement) countElement.textContent = String(count);
    });
  }

  function appendMetadata(parent, content, className) {
    const item = document.createElement("span");
    item.className = className || "";
    item.textContent = content;
    parent.appendChild(item);
    return item;
  }

  function createIncidentCard(incident) {
    const style = categoryFor(incident.category);
    const card = document.createElement("article");
    card.className = "incident-card group cursor-pointer bg-white rounded-[12px] p-3 border border-[#D5DBE1] shadow-[0_1px_4px_rgba(0,0,0,0.02)] hover:border-[#0B0D0F]/30 hover:shadow-md transition-all relative overflow-hidden flex gap-3";
    card.dataset.category = typeof incident.category === "string" ? incident.category.toLowerCase() : "";
    card.dataset.id = String(incident.id);
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `View incident: ${incident.title || "Untitled incident"}`);

    const accent = document.createElement("div");
    accent.className = "absolute left-0 top-0 bottom-0 w-[3px]";
    accent.style.backgroundColor = style.color;
    card.appendChild(accent);

    const details = document.createElement("div");
    details.className = "flex-1 min-w-0 pl-1 flex flex-col justify-between";
    const top = document.createElement("div");
    top.className = "mb-2";

    const category = document.createElement("div");
    category.className = "flex items-center gap-2 mb-1";
    const categoryLabel = appendMetadata(category, style.label, "text-[11px] font-bold tracking-wider uppercase");
    categoryLabel.style.color = style.color;
    top.appendChild(category);

    const title = document.createElement("h3");
    title.className = "font-['Plus_Jakarta_Sans'] font-semibold text-[15px] tracking-[-0.02em] text-[#0B0D0F] leading-snug group-hover:text-[#2BC48A] transition-colors line-clamp-2 mb-1";
    title.textContent = incident.title || "Untitled incident";
    top.appendChild(title);

    const description = document.createElement("p");
    description.className = "text-[13px] text-[#525A65] leading-[1.45] line-clamp-2 mb-2 font-['Inter']";
    description.textContent = incident.description || "";
    top.appendChild(description);
    details.appendChild(top);

    const metadata = document.createElement("div");
    metadata.className = "flex items-center gap-1.5 text-[12px] font-['Open_Sans'] text-[#525A65] tabular-nums flex-wrap pt-1 border-t border-[#F0F2F5]";
    const locationIcon = appendMetadata(metadata, "location_on", "material-symbols-outlined text-[14px] flex-shrink-0");
    locationIcon.style.color = style.color;
    appendMetadata(metadata, formatCoordinates(incident), "truncate");
    appendMetadata(metadata, "/", "text-[#CFD5DC]");
    appendMetadata(metadata, formatRelativeTime(incident.created_at));
    details.appendChild(metadata);
    card.appendChild(details);

    if (incident.signedImageUrl) {
      const media = document.createElement("div");
      media.className = "w-[76px] h-[76px] rounded-[10px] overflow-hidden bg-[#E6E9EC] relative flex-shrink-0 self-start border border-black/5";
      const image = document.createElement("img");
      image.className = "w-full h-full object-cover group-hover:scale-105 transition-transform duration-300";
      image.alt = `Incident photo: ${incident.title || "incident"}`;
      image.loading = "lazy";
      image.src = incident.signedImageUrl;
      media.appendChild(image);
      card.appendChild(media);
    } else {
      const media = document.createElement("div");
      media.className = "w-[76px] h-[76px] rounded-[10px] bg-[#F7F8FA] border border-[#CFD5DC] flex flex-col items-center justify-center flex-shrink-0 self-start";
      media.style.color = style.color;
      const icon = appendMetadata(media, style.icon, "material-symbols-outlined text-[26px]");
      const label = appendMetadata(media, style.label, "text-[10px] font-semibold text-[#525A65] mt-1 font-['Open_Sans']");
      label.style.color = "#525A65";
      card.appendChild(media);
    }

    const open = () => openIncident(incident);
    card.addEventListener("click", open);
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open();
      }
    });
    return card;
  }

  function renderIncidents() {
    const stream = element("incidentStream");
    const emptyFeed = element("emptyFeedState");
    const emptyFilter = element("emptyFilterState");
    if (!stream || !emptyFeed || !emptyFilter) {
      throw new Error("The incident feed containers are missing.");
    }

    stream.replaceChildren();
    incidents.forEach((incident) => {
      stream.appendChild(createIncidentCard(incident));
    });

    updateCategoryCounts();
    applyFilter(activeCategory);
    emptyFeed.classList.toggle("hidden", incidents.length !== 0);
    emptyFeed.classList.toggle("flex", incidents.length === 0);
    if (incidents.length === 0) {
      emptyFilter.classList.add("hidden");
      emptyFilter.classList.remove("flex");
    }
  }

  function applyFilter(category) {
    activeCategory = category;
    document.querySelectorAll(".category-tab").forEach((tab) => {
      const selected = tab.dataset.category === category;
      const indicator = tab.querySelector(".tab-indicator");
      tab.setAttribute("aria-selected", selected ? "true" : "false");
      tab.classList.toggle("text-[#0B0D0F]", selected);
      tab.classList.toggle("font-semibold", selected);
      tab.classList.toggle("text-[#525A65]", !selected);
      tab.classList.toggle("font-medium", !selected);
      if (indicator) indicator.classList.toggle("hidden", !selected);
    });

    const visibleIncidents = incidents.filter((incident) => {
      return category === "all" || (typeof incident.category === "string" && incident.category.toLowerCase() === category);
    });
    document.querySelectorAll(".incident-card").forEach((card) => {
      card.style.display = category === "all" || card.dataset.category === category ? "flex" : "none";
    });
    setText("activeCountDisplay", `${visibleIncidents.length} Incident${visibleIncidents.length === 1 ? "" : "s"}`);

    const emptyFilter = element("emptyFilterState");
    const emptyFeed = element("emptyFeedState");
    if (emptyFilter && emptyFeed && incidents.length > 0) {
      const noMatches = visibleIncidents.length === 0;
      emptyFilter.classList.toggle("hidden", !noMatches);
      emptyFilter.classList.toggle("flex", noMatches);
    }
  }

  function openIncident(incident) {
    const modal = element("incidentModal");
    if (!modal) return;
    currentIncident = incident;

    const style = categoryFor(incident.category);
    const badge = element("modalCategoryBadge");
    if (badge) {
      badge.textContent = style.label;
      badge.style.backgroundColor = style.color;
    }
    setText("modalTimestamp", formatRelativeTime(incident.created_at));
    setText("modalTitle", incident.title || "Untitled incident");
    setText("modalDescription", incident.description || "");
    setText("modalCoordinates", formatCoordinates(incident));
    setText("modalReporterName", incident.author_name || "—");
    const mapLink = element("openIncidentMapBtn");
    const mapUrl = mapUrlFor(incident);
    if (mapLink) {
      mapLink.href = mapUrl || "#";
      mapLink.classList.toggle("hidden", !mapUrl);
    }

    const media = element("modalMediaContainer");
    const image = element("modalMediaImg");
    if (media && image && incident.signedImageUrl) {
      image.src = incident.signedImageUrl;
      media.classList.remove("hidden");
    } else if (media) {
      media.classList.add("hidden");
      if (image) image.removeAttribute("src");
    }

    modal.classList.remove("hidden");
    modal.classList.add("flex");
    document.body.style.overflow = "hidden";
  }

  function closeIncident() {
    const modal = element("incidentModal");
    if (!modal) return;
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    document.body.style.overflow = "";
    currentIncident = null;
  }

  async function loadIncidents() {
    if (isLoading) return false;
    isLoading = true;
    const loadButton = element("loadNewBtn");
    const loadIcon = element("loadNewIcon");
    const errorState = element("feedErrorState");
    if (loadButton) loadButton.disabled = true;
    if (loadIcon) loadIcon.classList.add("animate-spin");
    if (errorState) errorState.classList.add("hidden");
    setText("feedStatusText", "Loading incidents...");

    try {
      const { data, error } = await window.supabaseClient
        .from("incidents")
        .select("id,user_id,author_name,title,description,category,latitude,longitude,image_url,created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;

      const imageErrors = [];
      incidents = await Promise.all((data || []).map(async (row) => {
        const incident = { ...row, signedImageUrl: null };
        if (typeof row.image_url === "string" && row.image_url.trim()) {
          const { data: signedImage, error: imageError } = await window.supabaseClient
            .storage
            .from("incident-images")
            .createSignedUrl(row.image_url, 3600);
          if (imageError) {
            imageErrors.push({ id: row.id, error: imageError });
          } else {
            incident.signedImageUrl = signedImage.signedUrl;
          }
        }
        return incident;
      }));

      renderIncidents();
      setText("feedStatusText", incidents.length === 0 ? "No current incident reports" : "Incident feed updated");
      if (imageErrors.length > 0) {
        imageErrors.forEach(({ id, error: imageError }) => {
          console.error(`Unable to create a signed image URL for incident ${id}.`, imageError);
        });
        showToast("Some incident images could not be loaded.");
      } else if (loadButton && loadButton.dataset.userRefresh === "true") {
        showToast("Feed refreshed - All incident streams up to date");
      }
      return true;
    } catch (error) {
      incidents = [];
      renderIncidents();
      const emptyFeed = element("emptyFeedState");
      const emptyFilter = element("emptyFilterState");
      if (emptyFeed) {
        emptyFeed.classList.add("hidden");
        emptyFeed.classList.remove("flex");
      }
      if (emptyFilter) {
        emptyFilter.classList.add("hidden");
        emptyFilter.classList.remove("flex");
      }
      if (errorState) {
        errorState.textContent = "Unable to load incidents. Please check your connection and try again.";
        errorState.classList.remove("hidden");
      }
      setText("feedStatusText", "Unable to load incidents");
      console.error("Unable to load public.incidents.", error);
      return false;
    } finally {
      isLoading = false;
      if (loadButton) {
        loadButton.disabled = false;
        if (loadButton.dataset.userRefresh === "true") delete loadButton.dataset.userRefresh;
      }
      if (loadIcon) loadIcon.classList.remove("animate-spin");
    }
  }

  function initializeInteractions() {
    document.querySelectorAll(".category-tab").forEach((tab) => {
      tab.addEventListener("click", () => applyFilter(tab.dataset.category));
    });

    const resetTabs = element("resetTabsBtn");
    if (resetTabs) resetTabs.addEventListener("click", () => applyFilter("all"));

    const refresh = element("loadNewBtn");
    if (refresh) {
      refresh.addEventListener("click", () => {
        refresh.dataset.userRefresh = "true";
        loadIncidents();
      });
    }

    const profileButton = element("headerProfileBtn");
    const dropdown = element("profileDropdown");
    if (profileButton && dropdown) {
      profileButton.addEventListener("click", (event) => {
        event.stopPropagation();
        const isHidden = dropdown.classList.toggle("hidden");
        profileButton.setAttribute("aria-expanded", isHidden ? "false" : "true");
      });
      document.addEventListener("click", (event) => {
        if (!dropdown.contains(event.target) && !profileButton.contains(event.target)) {
          dropdown.classList.add("hidden");
          profileButton.setAttribute("aria-expanded", "false");
        }
      });
    }

    const privacyLocationButton = element("openPrivacyLocationBtn");
    const privacyLocationDialog = element("privacyLocationDialog");
    const closePrivacyLocationButton = element("closePrivacyLocationBtn");
    const getCurrentLocationButton = element("getCurrentLocationBtn");
    if (privacyLocationButton && privacyLocationDialog) {
      privacyLocationButton.addEventListener("click", () => {
        if (dropdown) {
          dropdown.classList.add("hidden");
          if (profileButton) profileButton.setAttribute("aria-expanded", "false");
        }
        privacyLocationDialog.showModal();
      });
    }
    if (closePrivacyLocationButton && privacyLocationDialog) {
      closePrivacyLocationButton.addEventListener("click", () => privacyLocationDialog.close());
      privacyLocationDialog.addEventListener("click", (event) => {
        if (event.target === privacyLocationDialog) privacyLocationDialog.close();
      });
    }
    if (getCurrentLocationButton) {
      getCurrentLocationButton.addEventListener("click", async () => {
        const status = element("privacyLocationStatus");
        const coordinates = element("privacyLocationCoordinates");
        const mapLink = element("openCurrentLocationMapBtn");
        if (!status || !coordinates || !mapLink) return;

        getCurrentLocationButton.disabled = true;
        status.textContent = "Requesting your current location...";
        coordinates.classList.add("hidden");
        mapLink.classList.add("hidden");
        try {
          if (!window.citizenReportGeolocation) {
            throw new Error("Location services are unavailable in this environment.");
          }
          const position = await window.citizenReportGeolocation.captureCurrentPosition();
          coordinates.textContent = `Latitude ${position.latitude}, longitude ${position.longitude}`;
          coordinates.classList.remove("hidden");
          status.textContent = `Location found (±${position.accuracy} m accuracy). This check was not saved.`;
          mapLink.href = mapUrlFor(position);
          mapLink.classList.remove("hidden");
        } catch (error) {
          status.textContent = error.message || "Unable to get your current location.";
        } finally {
          getCurrentLocationButton.disabled = false;
        }
      });
    }

    const closeButton = element("closeModalBtn");
    const modal = element("incidentModal");
    if (closeButton) closeButton.addEventListener("click", closeIncident);
    if (modal) {
      modal.addEventListener("click", (event) => {
        if (event.target === modal) closeIncident();
      });
    }

    const submissionModal = element("reportSubmissionModal");
    const submissionForm = element("reportSubmissionForm");
    const closeSubmissionButton = element("closeReportSubmissionBtn");
    const captureLocationButton = element("captureReportLocationBtn");
    if (closeSubmissionButton) closeSubmissionButton.addEventListener("click", () => closeReportSubmission());
    if (submissionModal) {
      submissionModal.addEventListener("click", (event) => {
        if (event.target === submissionModal) closeReportSubmission();
      });
    }
    if (submissionForm) submissionForm.addEventListener("submit", submitIncident);
    if (captureLocationButton) {
      captureLocationButton.addEventListener("click", () => captureReportLocation(false));
    }
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && submissionModal && !submissionModal.classList.contains("hidden")) {
        closeReportSubmission();
      }
    });

    const copyCoordinates = element("copyGpsBtn");
    if (copyCoordinates) {
      copyCoordinates.addEventListener("click", async () => {
        const coordinates = element("modalCoordinates");
        if (!coordinates) return;
        const value = coordinates.textContent.trim();
        try {
          if (!navigator.clipboard) throw new Error("Clipboard access is unavailable.");
          await navigator.clipboard.writeText(value);
          showToast("Coordinates copied to clipboard");
        } catch (error) {
          console.warn("Unable to copy incident coordinates.", error);
          showToast(value);
        }
      });
    }

    const shareButton = element("modalShareBtn");
    if (shareButton) {
      shareButton.addEventListener("click", async () => {
        if (!currentIncident) return;
        const incident = currentIncident;
        const coordinates = incident.latitude != null && incident.longitude != null
          ? `${incident.latitude}, ${incident.longitude}`
          : "Coordinates unavailable";
        const locationUrl = mapUrlFor(incident);
        const shareText = [
          `${categoryFor(incident.category).label}: ${incident.title || "Untitled incident"}`,
          incident.description || "",
          `Location: ${coordinates}`
        ].filter(Boolean).join("\n");

        try {
          if (typeof navigator.share === "function") {
            await navigator.share({
            title: currentIncident.title || "Citizen Report incident",
              text: shareText,
              url: locationUrl || window.location.href
            });
            return;
          }
          if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
            await navigator.clipboard.writeText(`${shareText}${locationUrl ? `\n${locationUrl}` : ""}`);
            showToast("Incident details copied. You can paste them into a message.");
            return;
          }
          window.prompt("Copy and share this incident:", `${shareText}${locationUrl ? `\n${locationUrl}` : ""}`);
        } catch (error) {
          if (error.name === "AbortError") return;
          console.warn("Unable to share the incident with the native share sheet.", error);
          try {
            if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
              await navigator.clipboard.writeText(`${shareText}${locationUrl ? `\n${locationUrl}` : ""}`);
              showToast("Incident details copied. You can paste them into a message.");
              return;
            }
            window.prompt("Copy and share this incident:", `${shareText}${locationUrl ? `\n${locationUrl}` : ""}`);
          } catch (fallbackError) {
            console.error("Unable to copy the incident details for sharing.", fallbackError);
            showToast("Unable to share this incident.");
          }
        }
      });
    }

    const quickReport = element("quickReportBtn");
    if (quickReport) {
      quickReport.addEventListener("click", (event) => {
        event.preventDefault();
        openReportSubmission();
      });
    }
  }

  async function initializeFeed() {
    if (!window.supabaseClient) {
      window.location.replace("index.html");
      return;
    }

    try {
      const { data, error } = await window.supabaseClient.auth.getSession();
      if (error) throw error;
      if (!data.session) {
        window.location.replace("index.html");
        return;
      }

      setProfile(data.session.user);
      initializeInteractions();
      window.supabaseClient.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT") {
          window.location.replace("index.html");
        }
      });
      await loadIncidents();
    } catch (error) {
      console.error("Unable to initialize the authenticated Home Feed.", error);
      window.location.replace("index.html");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeFeed, { once: true });
  } else {
    initializeFeed();
  }
})();
