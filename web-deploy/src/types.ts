export type CategoryKey = 'accident' | 'fighting' | 'rioting' | 'other';
export type FilterCategory = 'all' | CategoryKey;
export type AppView = 'feed' | 'my-reports' | 'emergency';
export type AuthMode = 'login' | 'signup';

export interface IncidentRow {
  id: string | number;
  user_id: string;
  author_name: string | null;
  title: string | null;
  description: string | null;
  category: string | null;
  latitude: number | string | null;
  longitude: number | string | null;
  image_url: string | null;
  created_at: string;
}

export interface IncidentRecord extends IncidentRow {
  signedImageUrl: string | null;
}

export interface SavedLocation {
  latitude: number;
  longitude: number;
  accuracy: number;
}

export interface UserProfileSummary {
  id: string;
  name: string;
  email: string;
  initials: string;
}

export interface PreparedImage {
  body: Blob | File;
  contentType: string;
  fileName: string;
}

export interface SharePayload {
  title: string;
  text: string;
  url: string;
  fullText: string;
}
