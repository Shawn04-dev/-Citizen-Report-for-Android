const VISITED_KEY = "hasVisitedCitizenReport";

window.tailwind = window.tailwind || {};
window.tailwind.config = {
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        "canvas-gray": "#E6E9EC",
        "ink-black": "#0B0D0F",
        "slate-gray": "#525A65",
        "fresh-green": "#2BC48A",
        "pressed-green": "#178A5E",
        outline: "#6c7a71",
        surface: "#f7fafd",
        "inverse-on-surface": "#eef1f4",
        "secondary-fixed-dim": "#c6c6c9",
        "surface-container": "#ebeef1",
        "inverse-primary": "#4fdea2",
        "on-tertiary-container": "#762617",
        "secondary-fixed": "#e2e2e5",
        "on-primary": "#ffffff",
        "on-background": "#181c1e",
        "surface-bright": "#f7fafd",
        "on-error-container": "#93000a",
        "primary-fixed-dim": "#4fdea2",
        "primary-fixed": "#70fbbd",
        "surface-container-lowest": "#ffffff",
        background: "#f7fafd",
        "on-error": "#ffffff",
        "surface-tint": "#006c49",
        "on-primary-container": "#004b31",
        "surface-dim": "#d7dadd",
        "tertiary-fixed": "#ffdad3",
        "on-tertiary-fixed": "#3e0400",
        tertiary: "#9d4230",
        "surface-container-high": "#e5e8eb",
        "on-secondary-fixed-variant": "#454749",
        "secondary-container": "#e2e2e5",
        secondary: "#5d5e61",
        "outline-variant": "#bbcabf",
        "inverse-surface": "#2d3133",
        error: "#ba1a1a",
        "on-surface": "#181c1e",
        "on-secondary": "#ffffff",
        "on-tertiary-fixed-variant": "#7e2b1c",
        "on-primary-fixed": "#002113",
        "primary-container": "#2bc48a",
        "tertiary-container": "#ff8e77",
        "on-surface-variant": "#3c4a42",
        "on-primary-fixed-variant": "#005236",
        "on-tertiary": "#ffffff",
        "error-container": "#ffdad6",
        "surface-variant": "#e0e3e6",
        "surface-container-low": "#f1f4f7",
        primary: "#006c49",
        "on-secondary-fixed": "#1a1c1e",
        "tertiary-fixed-dim": "#ffb4a5",
        "on-secondary-container": "#636467",
        "surface-container-highest": "#e0e3e6"
      },
      borderRadius: {
        DEFAULT: "0.25rem",
        lg: "0.5rem",
        xl: "0.75rem",
        full: "9999px"
      },
      spacing: {
        "space-md": "1rem",
        "space-lg": "1.25rem",
        "space-xs": "0.25rem",
        margin: "1rem",
        "space-xl": "1.5rem",
        gutter: "1rem",
        "space-sm": "0.5rem"
      },
      fontFamily: {
        headline: ['"Plus Jakarta Sans"', "sans-serif"],
        body: ["Inter", "sans-serif"],
        caption: ['"Open Sans"', "sans-serif"],
        "body-medium": ["Inter", "sans-serif"],
        "body-small": ["Inter", "sans-serif"],
        "label-field": ["Inter", "sans-serif"],
        "status-caption": ['"Open Sans"', "sans-serif"],
        "headline-sm": ['"Plus Jakarta Sans"', "sans-serif"],
        "label-interactive": ["Inter", "sans-serif"],
        "headline-md": ['"Plus Jakarta Sans"', "sans-serif"],
        "display-bold": ['"Plus Jakarta Sans"', "sans-serif"],
        "status-badge": ['"Open Sans"', "sans-serif"],
        "body-large": ["Inter", "sans-serif"]
      },
      fontSize: {
        "body-medium": ["14px", { lineHeight: "21px", fontWeight: "400" }],
        "body-small": ["13px", { lineHeight: "19.5px", fontWeight: "400" }],
        "label-field": ["13px", { lineHeight: "18px", fontWeight: "500" }],
        "status-caption": ["13px", { lineHeight: "18px", fontWeight: "600" }],
        "headline-sm": ["16px", { lineHeight: "22px", letterSpacing: "-0.01em", fontWeight: "600" }],
        "label-interactive": ["15px", { lineHeight: "20px", fontWeight: "600" }],
        "headline-md": ["20px", { lineHeight: "26px", letterSpacing: "-0.015em", fontWeight: "700" }],
        "display-bold": ["26px", { lineHeight: "32px", letterSpacing: "-0.02em", fontWeight: "700" }],
        "status-badge": ["12px", { lineHeight: "16px", letterSpacing: "0.02em", fontWeight: "700" }],
        "body-large": ["15px", { lineHeight: "22.5px", fontWeight: "400" }]
      }
    }
  }
};

let currentAuthMode = "login";
let appInitialized = false;

async function initApp() {
  clearLegacySessionOnLaunch();

  if (!appInitialized) {
    initLandingCarousel();
    initLandingActions();
    initAuthForm();
    appInitialized = true;
  }

  try {
    if (!window.supabaseClient) {
      throw new Error("Supabase authentication is unavailable.");
    }

    const { data, error } = await window.supabaseClient.auth.getSession();
    if (error) {
      throw error;
    }

    if (data.session) {
      window.location.replace("feed.html");
      return;
    }
  } catch (error) {
    console.error("Unable to check the current authentication session.", error);
    showView("auth-view");
    showAuthError("Unable to check your sign-in status. Please try again.");
    return;
  }

  let hasVisited = false;
  try {
    hasVisited = localStorage.getItem(VISITED_KEY) === "true";
  } catch (error) {
    console.warn("Unable to read the onboarding visit flag.", error);
  }

  if (hasVisited) {
    setAuthMode("login");
    showView("auth-view");
  } else {
    showView("landing-view");
  }
}

function initLandingActions() {
  const createAccount = document.getElementById("btnCreateAccount");
  const logIn = document.getElementById("btnLogin");
  const skip = document.getElementById("skipBtn");

  if (!createAccount || !logIn || !skip) {
    console.warn("The onboarding navigation controls could not be initialized.");
    return;
  }

  createAccount.addEventListener("click", () => completeOnboarding("signup"));
  logIn.addEventListener("click", () => completeOnboarding("login"));
  skip.addEventListener("click", () => completeOnboarding("login"));
}

function clearLegacySessionOnLaunch() {
  try {
    sessionStorage.removeItem("citizen_auth_token");
    sessionStorage.removeItem("citizen_active_user");
  } catch (error) {
    console.warn("Unable to clear legacy Citizen Report session storage on launch.", error);
  }
}

function showView(viewId) {
  const views = document.querySelectorAll(".app-view");
  views.forEach((view) => {
    view.classList.remove("active");
    view.setAttribute("aria-hidden", "true");
  });

  const targetView = document.getElementById(viewId);
  if (!targetView) {
    console.warn(`View not found: ${viewId}`);
    return;
  }

  targetView.classList.add("active");
  targetView.setAttribute("aria-hidden", "false");
}

function completeOnboarding(mode) {
  try {
    localStorage.setItem(VISITED_KEY, "true");
  } catch (error) {
    console.warn("Unable to save the onboarding visit flag.", error);
  }

  setAuthMode(mode);
  showView("auth-view");
}

function initLandingCarousel() {
  const track = document.getElementById("carouselTrack");
  const slides = document.querySelectorAll(".carousel-slide");
  const dots = document.querySelectorAll(".indicator-dot");
  const container = document.getElementById("carouselContainer");

  if (!track || !container || slides.length === 0 || dots.length === 0) {
    console.warn("The onboarding carousel could not be initialized.");
    return;
  }

  let currentIndex = 0;

  function goToSlide(index) {
    currentIndex = Math.max(0, Math.min(index, slides.length - 1));
    track.style.transform = `translateX(-${currentIndex * 100}%)`;

    slides.forEach((slide, slideIndex) => {
      if (slideIndex === currentIndex) {
        slide.classList.add("is-active");
        slide.querySelectorAll(".stroke-draw").forEach((element) => {
          element.style.strokeDashoffset = "0";
        });
      } else {
        slide.classList.remove("is-active");
      }
    });

    dots.forEach((dot, dotIndex) => {
      const active = dotIndex === currentIndex;
      dot.classList.toggle("w-6", active);
      dot.classList.toggle("w-2", !active);
      dot.classList.toggle("bg-[#2BC48A]", active);
      dot.classList.toggle("bg-[#D1D6DC]", !active);
      dot.setAttribute("aria-selected", String(active));
    });
  }

  dots.forEach((dot) => {
    dot.addEventListener("click", (event) => {
      const index = Number.parseInt(event.currentTarget.getAttribute("data-slide"), 10);
      if (Number.isInteger(index)) {
        goToSlide(index);
      }
    });
  });

  let startX = 0;
  let currentX = 0;
  let isDragging = false;

  container.addEventListener("touchstart", (event) => {
    startX = event.touches[0].clientX;
    isDragging = true;
  }, { passive: true });

  container.addEventListener("touchmove", (event) => {
    if (isDragging) {
      currentX = event.touches[0].clientX;
    }
  }, { passive: true });

  container.addEventListener("touchend", () => {
    if (!isDragging) {
      return;
    }
    handleSwipe(40);
  });

  container.addEventListener("mousedown", (event) => {
    startX = event.clientX;
    isDragging = true;
  });

  window.addEventListener("mousemove", (event) => {
    if (isDragging) {
      currentX = event.clientX;
    }
  });

  window.addEventListener("mouseup", () => {
    if (isDragging) {
      handleSwipe(45);
    }
  });

  function handleSwipe(threshold) {
    const difference = startX - currentX;
    isDragging = false;
    if (currentX !== 0 && Math.abs(difference) > threshold) {
      goToSlide(currentIndex + (difference > 0 ? 1 : -1));
    }
    startX = 0;
    currentX = 0;
  }

  goToSlide(0);
}

function initAuthForm() {
  const tabLogin = document.getElementById("tab-login");
  const tabSignup = document.getElementById("tab-signup");
  const switchAction = document.getElementById("switch-action-btn");
  const form = document.getElementById("auth-form");
  const inputFullName = document.getElementById("input-fullname");
  const inputEmail = document.getElementById("input-email");
  const inputPassword = document.getElementById("input-password");
  const togglePassword = document.getElementById("toggle-password");
  const iconEyeOpen = document.getElementById("icon-eye-open");
  const iconEyeClosed = document.getElementById("icon-eye-closed");

  if (!tabLogin || !tabSignup || !switchAction || !form || !inputFullName || !inputEmail || !inputPassword || !togglePassword) {
    console.warn("The authentication form could not be initialized.");
    return;
  }

  tabLogin.addEventListener("click", () => setAuthMode("login"));
  tabSignup.addEventListener("click", () => setAuthMode("signup"));
  switchAction.addEventListener("click", () => {
    setAuthMode(currentAuthMode === "login" ? "signup" : "login");
  });

  togglePassword.addEventListener("click", () => {
    const isVisible = inputPassword.type === "text";
    inputPassword.type = isVisible ? "password" : "text";
    if (iconEyeOpen && iconEyeClosed) {
      iconEyeOpen.classList.toggle("hidden", !isVisible);
      iconEyeClosed.classList.toggle("hidden", isVisible);
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formFeedback = document.getElementById("form-feedback");
    if (formFeedback) {
      formFeedback.classList.add("hidden");
    }

    const fullName = inputFullName.value.trim();
    const email = inputEmail.value.trim();
    const password = inputPassword.value;

    if (currentAuthMode === "signup" && !fullName) {
      showAuthError("Please enter your full name to proceed with registration.", inputFullName);
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailPattern.test(email)) {
      showAuthError("Please enter a valid email address.", inputEmail);
      return;
    }

    if (!password) {
      showAuthError("Please verify all required fields.", inputPassword);
      return;
    }

    const submitButton = document.getElementById("btn-submit");
    const submitSpinner = document.getElementById("submit-spinner");
    const submitText = document.getElementById("submit-text");
    const authMode = currentAuthMode;
    if (submitButton) {
      submitButton.disabled = true;
    }
    if (submitSpinner) {
      submitSpinner.classList.remove("hidden");
    }
    if (submitText) {
      submitText.textContent = authMode === "signup" ? "Creating account..." : "Signing in...";
    }

    try {
      if (!window.supabaseClient) {
        throw new Error("Supabase authentication is unavailable.");
      }

      const result = authMode === "signup"
        ? await window.supabaseClient.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName
            }
          }
        })
        : await window.supabaseClient.auth.signInWithPassword({ email, password });

      if (result.error) {
        throw result.error;
      }

      if (!result.data.session) {
        if (authMode === "signup") {
          setAuthMode("login");
          showAuthError("Your account was created, but no session was returned. Please sign in.", inputEmail);
        } else {
          showAuthError("Sign-in completed without an active session. Please try again.", inputEmail);
        }
        return;
      }

      window.location.replace("feed.html");
    } catch (error) {
      const message = error && typeof error.message === "string"
        ? error.message
        : "Authentication failed. Please try again.";
      console.error("Citizen Report authentication failed.", error);
      showAuthError(message, inputEmail);
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
      }
      if (submitSpinner) {
        submitSpinner.classList.add("hidden");
      }
      if (submitText) {
        submitText.textContent = currentAuthMode === "signup" ? "Create Account" : "Log In";
      }
    }
  });

  setAuthMode("login");
}

function setAuthMode(mode) {
  currentAuthMode = mode;

  const tabLogin = document.getElementById("tab-login");
  const tabSignup = document.getElementById("tab-signup");
  const screenTitle = document.getElementById("screen-title");
  const screenSubtitle = document.getElementById("screen-subtitle");
  const fieldFullName = document.getElementById("field-fullname-wrapper");
  const inputFullName = document.getElementById("input-fullname");
  const inputPassword = document.getElementById("input-password");
  const passwordHint = document.getElementById("password-hint");
  const termsContainer = document.getElementById("terms-container");
  const submitText = document.getElementById("submit-text");
  const switchPrompt = document.getElementById("switch-prompt");
  const switchAction = document.getElementById("switch-action-btn");
  const formFeedback = document.getElementById("form-feedback");

  if (!tabLogin || !tabSignup || !screenTitle || !screenSubtitle || !fieldFullName || !inputFullName || !inputPassword || !passwordHint || !termsContainer || !submitText || !switchPrompt || !switchAction || !formFeedback) {
    console.warn("The authentication view is incomplete.");
    return;
  }

  const isLogin = mode === "login";
  formFeedback.classList.add("hidden");

  if (isLogin) {
    tabLogin.setAttribute("aria-selected", "true");
    tabLogin.className = "flex-1 py-2 text-center rounded-lg font-label-field text-label-field font-semibold text-on-surface bg-surface shadow-xs transition-all duration-200";
    tabSignup.setAttribute("aria-selected", "false");
    tabSignup.className = "flex-1 py-2 text-center rounded-lg font-label-field text-label-field font-medium text-secondary hover:text-on-surface transition-all duration-200";
    screenTitle.textContent = "Sign in to continue";
    screenSubtitle.textContent = "Enter your details to view or report community incidents.";
    fieldFullName.classList.add("hidden");
    inputFullName.removeAttribute("required");
    passwordHint.classList.add("hidden");
    termsContainer.classList.add("hidden");
    inputPassword.setAttribute("autocomplete", "current-password");
    submitText.textContent = "Log In";
    switchPrompt.textContent = "New here?";
    switchAction.textContent = "Switch to Sign Up";
  } else {
    tabSignup.setAttribute("aria-selected", "true");
    tabSignup.className = "flex-1 py-2 text-center rounded-lg font-label-field text-label-field font-semibold text-on-surface bg-surface shadow-xs transition-all duration-200";
    tabLogin.setAttribute("aria-selected", "false");
    tabLogin.className = "flex-1 py-2 text-center rounded-lg font-label-field text-label-field font-medium text-secondary hover:text-on-surface transition-all duration-200";
    screenTitle.textContent = "Create your account";
    screenSubtitle.textContent = "Join verified local reporters in safeguarding your district.";
    fieldFullName.classList.remove("hidden");
    inputFullName.setAttribute("required", "true");
    passwordHint.classList.remove("hidden");
    termsContainer.classList.remove("hidden");
    inputPassword.setAttribute("autocomplete", "new-password");
    submitText.textContent = "Create Account";
    switchPrompt.textContent = "Already have an account?";
    switchAction.textContent = "Switch to Log In";
  }
}

function showAuthError(message, input) {
  const formFeedback = document.getElementById("form-feedback");
  const feedbackMessage = document.getElementById("feedback-message");
  if (!formFeedback || !feedbackMessage) {
    console.error("Authentication feedback elements are missing.");
    return;
  }

  formFeedback.className = "mb-5 p-3 rounded-lg bg-error-container text-on-error-container flex items-start space-x-2.5";
  feedbackMessage.textContent = message;
  if (input) {
    input.focus();
  }
}

window.initApp = initApp;
