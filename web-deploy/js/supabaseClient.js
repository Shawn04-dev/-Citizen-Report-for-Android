(function () {
  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    throw new Error("Supabase JS SDK did not load. Check the CDN request and Content Security Policy.");
  }

  const supabaseUrl = "https://hvajxyhwwdaclhydaccr.supabase.co";
  const supabaseAnonKey = "sb_publishable_C_Lc5QYL00WthwVrrFqXNw_s1mwqS5n";

  window.supabaseClient = window.supabase.createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      detectSessionInUrl: false
    }
  });

  document.addEventListener("click", async function (event) {
    const target = event.target;
    const logoutButton = target && typeof target.closest === "function"
      ? target.closest("#dropdownLogoutBtn")
      : null;

    if (!logoutButton) {
      return;
    }

    event.preventDefault();
    logoutButton.disabled = true;

    try {
      const { error } = await window.supabaseClient.auth.signOut();
      if (error) {
        throw error;
      }

      window.location.replace("index.html");
    } catch (error) {
      console.error("Unable to sign out of Citizen Report.", error);
      window.alert(`Unable to sign out: ${error.message || "Please try again."}`);
      logoutButton.disabled = false;
    }
  });
})();
