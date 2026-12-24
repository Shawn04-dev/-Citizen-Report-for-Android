import type { User } from '@supabase/supabase-js';
import type { CategoryKey, IncidentRecord, PreparedImage, SharePayload, UserProfileSummary } from '../types';

export const CATEGORIES: CategoryKey[] = ['accident', 'fighting', 'rioting', 'other'];
export const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
export const VISITED_KEY = 'hasVisitedCitizenReport';

export interface CategoryMeta {
  key: CategoryKey | 'fallback';
  label: string;
  color: string;
  textColor: string;
  softBg: string;
}

export const CATEGORY_META: Record<CategoryKey, CategoryMeta> = {
  accident: {
    key: 'accident',
    label: 'Accident',
    color: '#DC2626',
    textColor: '#B91C1C',
    softBg: '#FEF2F2',
  },
  fighting: {
    key: 'fighting',
    label: 'Fighting',
    color: '#D97706',
    textColor: '#B45309',
    softBg: '#FFFBEB',
  },
  rioting: {
    key: 'rioting',
    label: 'Rioting',
    color: '#7C3AED',
    textColor: '#6D28D9',
    softBg: '#F5F3FF',
  },
  other: {
    key: 'other',
    label: 'Other',
    color: '#2BC48A',
    textColor: '#006C49',
    softBg: '#ECFDF5',
  },
};

export function getCategoryMeta(value: string | null | undefined): CategoryMeta {
  const key = typeof value === 'string' ? value.toLowerCase().trim() : '';
  if (key in CATEGORY_META) {
    return CATEGORY_META[key as CategoryKey];
  }
  return {
    key: 'fallback',
    label: key ? key.charAt(0).toUpperCase() + key.slice(1) : 'Other',
    color: '#525A65',
    textColor: '#374151',
    softBg: '#F3F4F6',
  };
}

export function buildUserProfile(user: User): UserProfileSummary {
  const metadata = (user.user_metadata || {}) as Record<string, unknown>;
  const fullName =
    typeof metadata.full_name === 'string' && metadata.full_name.trim()
      ? metadata.full_name.trim()
      : user.email || 'Citizen Report';

  const initials =
    fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || 'CR';

  return {
    id: user.id,
    name: fullName,
    email: user.email || '',
    initials,
  };
}

export function formatCoordinates(
  latitude: number | string | null | undefined,
  longitude: number | string | null | undefined
): string {
  if (latitude == null || longitude == null || latitude === '' || longitude === '') {
    return 'Coordinates unavailable';
  }
  return `${latitude}, ${longitude}`;
}

export function getGoogleMapsUrl(
  latitude: number | string | null | undefined,
  longitude: number | string | null | undefined
): string {
  if (latitude == null || longitude == null || latitude === '' || longitude === '') {
    return '';
  }
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
    return '';
  }
  return `https://maps.google.com/?q=${encodeURIComponent(`${lat},${lng}`)}`;
}

export function formatRelativeTime(value: string | null | undefined): string {
  if (!value) return 'Time unavailable';
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return 'Time unavailable';

  const seconds = Math.round((timestamp - Date.now()) / 1000);
  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
    ['second', 1],
  ];

  const [unit, unitSeconds] =
    units.find(([, size]) => Math.abs(seconds) >= size) || units[units.length - 1];
  return new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(
    Math.round(seconds / unitSeconds),
    unit
  );
}

export function formatExactTimestamp(value: string | null | undefined): string {
  if (!value) return 'Time unavailable';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Time unavailable';
  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function safeImageBaseName(fileName: string): string {
  const cleaned = fileName
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/^\.+/, '');
  return cleaned || 'incident-image';
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('The selected photo could not be read.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('The selected photo could not be decoded.'));
    image.src = dataUrl;
  });
}

function canvasToJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('The selected photo could not be compressed.'));
      },
      'image/jpeg',
      quality
    );
  });
}

export async function prepareIncidentImage(file: File): Promise<PreparedImage> {
  if (!file.type || !/^image\/[^/]+$/i.test(file.type)) {
    throw new Error('Choose a valid image file.');
  }
  if (file.size <= 0) {
    throw new Error('The selected photo is empty.');
  }
  if (file.size <= MAX_IMAGE_SIZE) {
    return {
      body: file,
      contentType: file.type,
      fileName: file.name,
    };
  }

  const dataUrl = await readFileAsDataUrl(file);
  const image = await loadImage(dataUrl);
  const maxDimension = 1920;
  const initialScale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
  let width = Math.max(1, Math.round(image.naturalWidth * initialScale));
  let height = Math.max(1, Math.round(image.naturalHeight * initialScale));
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Photo compression is unavailable in this browser.');
  }

  for (let attempt = 0; attempt < 20; attempt += 1) {
    if (attempt > 0 && attempt % 5 === 0) {
      width = Math.max(1, Math.floor(width * 0.8));
      height = Math.max(1, Math.floor(height * 0.8));
    }
    canvas.width = width;
    canvas.height = height;
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);

    const quality = Math.max(0.5, 0.9 - (attempt % 5) * 0.1);
    const blob = await canvasToJpeg(canvas, quality);
    if (blob.size <= MAX_IMAGE_SIZE) {
      return {
        body: blob,
        contentType: 'image/jpeg',
        fileName: `${safeImageBaseName(file.name)}.jpg`,
      };
    }
  }

  throw new Error('This photo is still larger than 2 MB after compression. Choose a smaller image.');
}

export function buildSharePayload(incident: IncidentRecord): SharePayload {
  const category = getCategoryMeta(incident.category);
  const coords = formatCoordinates(incident.latitude, incident.longitude);
  const mapUrl = getGoogleMapsUrl(incident.latitude, incident.longitude);
  const title = incident.title || 'Untitled incident';
  const text = [
    `${category.label}: ${title}`,
    incident.description || '',
    `Location: ${coords}`,
  ]
    .filter(Boolean)
    .join('\n');
  const url = mapUrl || window.location.href;
  const fullText = mapUrl ? `${text}\n${mapUrl}` : `${text}\n${url}`;

  return { title, text, url, fullText };
}
