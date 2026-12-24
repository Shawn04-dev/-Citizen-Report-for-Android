import type { SavedLocation } from '../types';

export const PENDING_LOCATION_STORAGE_KEY = 'citizenReport.pendingIncidentLocation';

function toGeolocationError(error: GeolocationPositionError | null): Error {
  let message = 'Unable to get your location. Please try again.';
  if (error?.code === 1) {
    message = 'Location permission was denied. Allow location access and try again.';
  } else if (error?.code === 2) {
    message = 'Your location is unavailable. Check your device location settings and try again.';
  } else if (error?.code === 3) {
    message = 'Getting your location timed out. Please try again.';
  }
  return new Error(message);
}

export function captureCurrentPosition(): Promise<SavedLocation> {
  if (typeof navigator === 'undefined' || !navigator.geolocation?.getCurrentPosition) {
    return Promise.reject(new Error('Location services are not available in this browser.'));
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        if (![latitude, longitude, accuracy].every(Number.isFinite)) {
          reject(new Error('The location service returned invalid coordinates.'));
          return;
        }
        resolve({
          latitude: Number(latitude.toFixed(6)),
          longitude: Number(longitude.toFixed(6)),
          accuracy: Number(accuracy.toFixed(2)),
        });
      },
      (error) => reject(toGeolocationError(error)),
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  });
}

export function savePendingPosition(position: SavedLocation): void {
  try {
    sessionStorage.setItem(PENDING_LOCATION_STORAGE_KEY, JSON.stringify(position));
  } catch {
    throw new Error('Your location was captured but could not be saved. Check browser storage and try again.');
  }
}

export function readPendingPosition(): SavedLocation | null {
  try {
    const serialized = sessionStorage.getItem(PENDING_LOCATION_STORAGE_KEY);
    if (!serialized) return null;
    const parsed = JSON.parse(serialized) as Partial<SavedLocation>;
    if (
      parsed == null ||
      typeof parsed.latitude !== 'number' ||
      typeof parsed.longitude !== 'number' ||
      typeof parsed.accuracy !== 'number' ||
      ![parsed.latitude, parsed.longitude, parsed.accuracy].every(Number.isFinite)
    ) {
      return null;
    }
    return {
      latitude: parsed.latitude,
      longitude: parsed.longitude,
      accuracy: parsed.accuracy,
    };
  } catch {
    return null;
  }
}

export function clearPendingPosition(): void {
  try {
    sessionStorage.removeItem(PENDING_LOCATION_STORAGE_KEY);
  } catch {
    // Ignore storage cleanup errors.
  }
}
