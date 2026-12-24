(function () {
  "use strict";

  const CATEGORY_STYLES = {
    accident: { label: "Accident", color: "#DC2626", icon: "car_crash" },
    fighting: { label: "Fighting", color: "#D97706", icon: "sports_martial_arts" },
    rioting: { label: "Rioting", color: "#7C3AED", icon: "emergency_share" },
    other: { label: "Other", color: "#2BC48A", icon: "warning" }
  };
  const categories = ["accident", "fighting", "rioting", "other"];
  let reports = [];
  let activeCategory = "all";
  let currentReport = null;
  let toastTimer = null;

  const element = (id) => document.getElementById(id);

  function setProfile(user) {
    const metadata = user.user_metadata || {};
    const name = typeof metadata.full_name === "string" && metadata.full_name.trim()
      ? metadata.full_name.trim()
      : (user.email || "Citizen Report");
    const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
    const nameNode = element("profileName");
    const emailNode = element("profileEmail");
    const initialsNode = element("profileInitials");
    if (nameNode) nameNode.textContent = name;
    if (emailNode) emailNode.textContent = user.email || "";
    if (initialsNode) initialsNode.textContent = initials || "CR";
  }

  function initializeProfileMenu() {
    const profileButton = element("headerProfileBtn");
    const dropdown = element("profileDropdown");
    if (!profileButton || !dropdown) return;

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

  function showToast(message) {
    const toast = element("myReportsToast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.remove("hidden");
    toast.classList.add("flex");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.add("hidden");
      toast.classList.remove("flex");
    }, 2600);
  }

  function categoryFor(value) {
    const key = typeof value === "string" ? value.toLowerCase() : "";
    return CATEGORY_STYLES[key] || { label: key || "Other", color: "#525A65", icon: "report" };
  }

  function formatCoordinates(report) {
    if (report.latitude == null || report.longitude == null) return "Coordinates unavailable";
    return `${report.latitude}, ${report.longitude}`;
  }

  function mapUrlFor(report) {
    if (report.latitude == null || report.longitude == null) return "";
    const latitude = Number(report.latitude);
    const longitude = Number(report.longitude);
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

  function makeText(tag, className, value) {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = value;
    return node;
  }

  function createReportCard(report) {
    const style = categoryFor(report.category);
    const card = document.createElement("button");
    card.type = "button";
    card.className = "w-full text-left group relative bg-white rounded-xl p-3 border border-[#D5DBE1] shadow-sm hover:shadow-md transition-all overflow-hidden flex gap-3";
    card.dataset.id = String(report.id);
    card.dataset.category = String(report.category || "").toLowerCase();
    card.setAttribute("aria-label", `View report: ${report.title || "Untitled incident"}`);

    const accent = document.createElement("span");
    accent.className = "absolute left-0 top-0 bottom-0 w-[3px]";
    accent.style.backgroundColor = style.color;
    card.appendChild(accent);

    const details = document.createElement("span");
    details.className = "pl-1 flex-1 min-w-0 flex flex-col gap-1";
    const category = makeText("span", "text-[11px] font-bold uppercase tracking-wider", style.label);
    category.style.color = style.color;
    details.appendChild(category);
    details.appendChild(makeText("span", "font-['Plus_Jakarta_Sans'] font-semibold text-[15px] leading-snug text-[#0B0D0F] line-clamp-2", report.title || "Untitled incident"));
    details.appendChild(makeText("span", "text-[13px] text-[#525A65] leading-relaxed line-clamp-2", report.description || ""));
    const meta = document.createElement("span");
    meta.className = "mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#525A65] tabular-nums";
    meta.appendChild(makeText("span", "", formatCoordinates(report)));
    meta.appendChild(makeText("span", "text-[#CFD5DC]", "•"));
    meta.appendChild(makeText("span", "", formatRelativeTime(report.created_at)));
    details.appendChild(meta);
    card.appendChild(details);

    if (report.signedImageUrl) {
      const image = document.createElement("img");
      image.className = "w-[76px] h-[76px] rounded-lg object-cover flex-shrink-0";
      image.src = report.signedImageUrl;
      image.alt = `Photo attached to ${report.title || "incident report"}`;
      image.loading = "lazy";
      card.appendChild(image);
    }

    card.addEventListener("click", () => openReport(report));
    return card;
  }

  function updateCounts() {
    const counts = new Map(categories.map((category) => [category, 0]));
    reports.forEach((report) => {
      const category = String(report.category || "").toLowerCase();
      if (counts.has(category)) counts.set(category, counts.get(category) + 1);
    });

    document.querySelectorAll(".report-category-tab").forEach((tab) => {
      const count = tab.dataset.category === "all" ? reports.length : counts.get(tab.dataset.category) || 0;
      const countNode = tab.querySelector(".report-category-count");
      if (countNode) countNode.textContent = `(${count})`;
    });
    const total = element("myReportsCount");
    if (total) total.textContent = `${reports.length} Report${reports.length === 1 ? "" : "s"}`;
  }

  function applyFilter(category) {
    activeCategory = category;
    document.querySelectorAll(".report-category-tab").forEach((tab) => {
      const selected = tab.dataset.category === category;
      const indicator = tab.querySelector(".tab-indicator");
      tab.setAttribute("aria-selected", selected ? "true" : "false");
      tab.classList.toggle("text-[#0B0D0F]", selected);
      tab.classList.toggle("font-semibold", selected);
      tab.classList.toggle("text-[#525A65]", !selected);
      tab.classList.toggle("font-medium", !selected);
      if (indicator) indicator.classList.toggle("hidden", !selected);
    });

    const list = element("myReportsList");
    const empty = element("myReportsEmpty");
    const filterEmpty = element("myReportsFilterEmpty");
    if (!list || !empty || !filterEmpty) return;

    list.replaceChildren();
    const visibleReports = reports.filter((report) => {
      return category === "all" || String(report.category || "").toLowerCase() === category;
    });
    visibleReports.forEach((report) => list.appendChild(createReportCard(report)));
    const noReports = reports.length === 0;
    empty.classList.toggle("hidden", !noReports);
    empty.classList.toggle("flex", noReports);
    filterEmpty.classList.toggle("hidden", noReports || visibleReports.length !== 0);
    filterEmpty.classList.toggle("flex", !noReports && visibleReports.length === 0);
  }

  function openReport(report) {
    currentReport = report;
    const style = categoryFor(report.category);
    const dot = element("myReportCategoryDot");
    if (dot) dot.style.backgroundColor = style.color;
    const category = element("myReportDetailCategory");
    if (category) category.textContent = style.label;
    const title = element("myReportDetailTitle");
    if (title) title.textContent = report.title || "Untitled incident";
    const description = element("myReportDetailDescription");
    if (description) description.textContent = report.description || "";
    const coordinates = element("myReportDetailCoordinates");
    if (coordinates) coordinates.textContent = formatCoordinates(report);
    const mapLink = element("openMyReportMapBtn");
    const mapUrl = mapUrlFor(report);
    if (mapLink) {
      mapLink.href = mapUrl || "#";
      mapLink.classList.toggle("hidden", !mapUrl);
    }
    const time = element("myReportDetailTime");
    if (time) time.textContent = formatRelativeTime(report.created_at);

    const imageWrap = element("myReportDetailImageWrap");
    const image = element("myReportDetailImage");
    if (imageWrap && image && report.signedImageUrl) {
      image.src = report.signedImageUrl;
      image.alt = `Incident photo: ${report.title || "incident"}`;
      imageWrap.classList.remove("hidden");
    } else if (imageWrap && image) {
      image.removeAttribute("src");
      imageWrap.classList.add("hidden");
    }
    const dialog = element("myReportDetailDialog");
    if (dialog && typeof dialog.showModal === "function") dialog.showModal();
  }

  async function shareCurrentReport() {
    if (!currentReport) return;
    const coordinates = formatCoordinates(currentReport);
    const locationUrl = mapUrlFor(currentReport);
    const text = [
      `${categoryFor(currentReport.category).label}: ${currentReport.title || "Untitled incident"}`,
      currentReport.description || "",
      `Location: ${coordinates}`
    ].filter(Boolean).join("\n");
    const shareUrl = locationUrl || window.location.href;

    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: currentReport.title || "Citizen Report incident", text, url: shareUrl });
        return;
      }
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(`${text}\n${shareUrl}`);
        showToast("Report details copied. You can paste them into a message.");
        return;
      }
      window.prompt("Copy and share this report:", `${text}\n${shareUrl}`);
    } catch (error) {
      if (error.name === "AbortError") return;
      console.warn("Unable to share the report with the native share sheet.", error);
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          await navigator.clipboard.writeText(`${text}\n${shareUrl}`);
          showToast("Report details copied. You can paste them into a message.");
          return;
        }
        window.prompt("Copy and share this report:", `${text}\n${shareUrl}`);
      } catch (fallbackError) {
        console.error("Unable to copy the report details for sharing.", fallbackError);
        showToast("Unable to share this report.");
      }
    }
  }

  async function loadMyReports(userId) {
    const status = element("myReportsStatus");
    const errorState = element("myReportsError");
    if (status) {
      status.textContent = "Loading your reports...";
      status.classList.remove("hidden");
    }
    if (errorState) errorState.classList.add("hidden");

    try {
      const { data, error } = await window.supabaseClient
        .from("incidents")
        .select("id,user_id,author_name,title,description,category,latitude,longitude,image_url,created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;

      const imageErrors = [];
      reports = await Promise.all((data || []).map(async (row) => {
        const report = { ...row, signedImageUrl: null };
        if (typeof row.image_url === "string" && row.image_url.trim()) {
          const { data: signedImage, error: imageError } = await window.supabaseClient
            .storage
            .from("incident-images")
            .createSignedUrl(row.image_url, 3600);
          if (imageError) {
            imageErrors.push({ id: row.id, error: imageError });
          } else {
            report.signedImageUrl = signedImage.signedUrl;
          }
        }
        return report;
      }));
      updateCounts();
      applyFilter(activeCategory);
      if (imageErrors.length) {
        imageErrors.forEach(({ id, error: imageError }) => {
          console.error(`Unable to create a signed image URL for report ${id}.`, imageError);
        });
      }
    } catch (error) {
      console.error("Unable to load the authenticated user's incidents.", error);
      if (errorState) {
        errorState.textContent = "Unable to load your reports. Please check your connection and try again.";
        errorState.classList.remove("hidden");
      }
      reports = [];
      updateCounts();
      applyFilter("all");
      const empty = element("myReportsEmpty");
      const filterEmpty = element("myReportsFilterEmpty");
      if (empty) {
        empty.classList.add("hidden");
        empty.classList.remove("flex");
      }
      if (filterEmpty) {
        filterEmpty.classList.add("hidden");
        filterEmpty.classList.remove("flex");
      }
    } finally {
      if (status) status.classList.add("hidden");
    }
  }

  async function initializeMyReports() {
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
      initializeProfileMenu();
      document.querySelectorAll(".report-category-tab").forEach((tab) => {
        tab.addEventListener("click", () => applyFilter(tab.dataset.category));
      });
      const showAllButton = element("showAllReportsBtn");
      if (showAllButton) showAllButton.addEventListener("click", () => applyFilter("all"));
      const dialog = element("myReportDetailDialog");
      const closeButton = element("closeMyReportDetailBtn");
      if (closeButton && dialog) closeButton.addEventListener("click", () => dialog.close());
      const shareButton = element("shareMyReportBtn");
      if (shareButton) shareButton.addEventListener("click", shareCurrentReport);
      if (dialog) {
        dialog.addEventListener("click", (event) => {
          if (event.target === dialog) dialog.close();
        });
      }
      window.supabaseClient.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT") window.location.replace("index.html");
      });
      await loadMyReports(data.session.user.id);
    } catch (error) {
      console.error("Unable to initialize My Reports.", error);
      const errorState = element("myReportsError");
      if (errorState) {
        errorState.textContent = "Unable to verify your sign-in. Please sign in again.";
        errorState.classList.remove("hidden");
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeMyReports, { once: true });
  } else {
    initializeMyReports();
  }
})();
