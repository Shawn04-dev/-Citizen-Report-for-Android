(function () {
  "use strict";

  const STORAGE_KEY = "citizenReport.pendingIncidentLocation";
  const cordovaReady = new Promise((resolve) => {
    document.addEventListener("deviceready", resolve, { once: true });
  });

  function toGeolocationError(error) {
    let message = "Unable to get your location. Please try again.";
    if (error && error.code === 1) {
      message = "Location permission was denied. Allow location access and try again.";
    } else if (error && error.code === 2) {
      message = "Your location is unavailable. Check your device location settings and try again.";
    } else if (error && error.code === 3) {
      message = "Getting your location timed out. Please try again.";
    }

    const locationError = new Error(message);
    if (error && typeof error.code === "number") {
      locationError.code = error.code;
    }
    return locationError;
  }

  async function captureCurrentPosition() {
    if (window.cordova) {
      await cordovaReady;
    }

    if (!navigator.geolocation || typeof navigator.geolocation.getCurrentPosition !== "function") {
      throw new Error("Location services are not available in this environment.");
    }

    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude, accuracy } = position.coords;
          if (![latitude, longitude, accuracy].every(Number.isFinite)) {
            reject(new Error("The location service returned invalid coordinates."));
            return;
          }

          resolve({
            latitude: Number(latitude.toFixed(6)),
            longitude: Number(longitude.toFixed(6)),
            accuracy: Number(accuracy.toFixed(2))
          });
        },
        (error) => reject(toGeolocationError(error)),
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0
        }
      );
    });
  }

  function savePosition(position) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(position));
    } catch (error) {
      console.error("Unable to save the captured location for navigation.", error);
      throw new Error("Your location was captured but could not be saved. Check app storage and try again.");
    }
  }

  function readSavedPosition() {
    const serialized = sessionStorage.getItem(STORAGE_KEY);
    if (!serialized) return null;

    const position = JSON.parse(serialized);
    if (!position || ![position.latitude, position.longitude, position.accuracy].every(Number.isFinite)) {
      throw new Error("The saved location data is invalid.");
    }
    return position;
  }

  window.citizenReportGeolocation = {
    storageKey: STORAGE_KEY,
    captureCurrentPosition,
    savePosition,
    readSavedPosition
  };
})();
