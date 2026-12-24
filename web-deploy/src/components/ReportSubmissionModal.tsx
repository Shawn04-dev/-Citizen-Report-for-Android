import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { AlertCircle, Crosshair, Image as ImageIcon, Loader2, X } from 'lucide-react';
import {
  captureCurrentPosition,
  clearPendingPosition,
  readPendingPosition,
  savePendingPosition,
} from '../lib/geolocation';
import { CATEGORIES, CATEGORY_META, prepareIncidentImage, safeImageBaseName } from '../lib/helpers';
import { supabase } from '../lib/supabaseClient';
import type { CategoryKey } from '../types';

interface ReportSubmissionModalProps {
  open: boolean;
  onClose: () => void;
  onSubmitted: () => Promise<void>;
}

export function ReportSubmissionModal({
  open,
  onClose,
  onSubmitted,
}: ReportSubmissionModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<CategoryKey | ''>('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [locationStatus, setLocationStatus] = useState(
    'Capture your current location or enter coordinates manually.'
  );
  const [isCapturingLocation, setIsCapturingLocation] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setStatusError(null);
    const saved = readPendingPosition();
    if (saved) {
      setLatitude(String(saved.latitude));
      setLongitude(String(saved.longitude));
      setLocationStatus(`Saved location loaded (±${saved.accuracy} m).`);
    } else {
      setLocationStatus('Choose Use current location to capture coordinates, or enter them manually.');
    }
    const timer = window.setTimeout(() => {
      titleInputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, isSubmitting, onClose]);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  if (!open) return null;

  const handleCaptureLocation = async () => {
    setIsCapturingLocation(true);
    setLocationStatus('Getting your location...');
    try {
      const position = await captureCurrentPosition();
      savePendingPosition(position);
      setLatitude(String(position.latitude));
      setLongitude(String(position.longitude));
      setLocationStatus(`Location captured (±${position.accuracy} m).`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to get your location.';
      setLocationStatus(`${message} You can enter coordinates manually.`);
    } finally {
      setIsCapturingLocation(false);
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    setSelectedFile(file);
    setStatusError(null);
  };

  const clearPhoto = () => {
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatusError(null);

    const cleanTitle = title.trim();
    const cleanDescription = description.trim();
    const latText = latitude.trim();
    const lngText = longitude.trim();
    const latNum = Number(latText);
    const lngNum = Number(lngText);

    if (!cleanTitle) {
      setStatusError('Enter an incident title.');
      return;
    }
    if (!cleanDescription) {
      setStatusError('Enter an incident description.');
      return;
    }
    if (!category || !CATEGORIES.includes(category)) {
      setStatusError('Choose a valid incident category.');
      return;
    }
    if (!latText || !Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
      setStatusError('Enter a valid latitude between -90 and 90.');
      return;
    }
    if (!lngText || !Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180) {
      setStatusError('Enter a valid longitude between -180 and 180.');
      return;
    }

    setIsSubmitting(true);
    let uploadedPath: string | null = null;

    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) {
        if (userError.status === 401 || userError.code === 'AuthSessionMissingError') {
          throw new Error('Your session has expired. Sign in again before submitting a report.');
        }
        throw new Error('Your session could not be verified. Check your connection and try again.');
      }
      const user = userData?.user;
      if (!user) {
        throw new Error('Your session has expired. Sign in again before submitting a report.');
      }

      let imagePath: string | null = null;
      if (selectedFile) {
        const prepared = await prepareIncidentImage(selectedFile);
        const safeName = safeImageBaseName(prepared.fileName);
        const uniquePart = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        const objectPath = `${user.id}/${uniquePart}-${safeName}`;

        const { data: uploaded, error: uploadError } = await supabase.storage
          .from('incident-images')
          .upload(objectPath, prepared.body, {
            cacheControl: '3600',
            upsert: false,
            contentType: prepared.contentType,
          });

        if (uploadError) {
          throw new Error('Photo upload failed. Check your connection and try again.');
        }
        uploadedPath = uploaded?.path || objectPath;
        imagePath = uploadedPath;
      }

      const metadata = (user.user_metadata || {}) as Record<string, unknown>;
      const displayName =
        typeof metadata.full_name === 'string' && metadata.full_name.trim()
          ? metadata.full_name.trim()
          : (user.email || '').split('@')[0] || 'Citizen Reporter';

      const { error: insertError } = await supabase.from('incidents').insert({
        user_id: user.id,
        author_name: displayName,
        title: cleanTitle,
        description: cleanDescription,
        category,
        latitude: latNum,
        longitude: lngNum,
        image_url: imagePath,
      });

      if (insertError) {
        if (uploadedPath) {
          const { error: cleanupError } = await supabase.storage
            .from('incident-images')
            .remove([uploadedPath]);
          if (cleanupError) {
            throw new Error(
              'The report could not be saved, and its uploaded photo could not be removed. Please contact support.'
            );
          }
        }
        throw new Error('The report could not be saved. Check your connection and try again.');
      }

      clearPendingPosition();
      setTitle('');
      setDescription('');
      setCategory('');
      setLatitude('');
      setLongitude('');
      clearPhoto();
      setStatusError(null);
      await onSubmitted();
    } catch (error) {
      setStatusError(
        error instanceof Error
          ? error.message
          : 'Unable to submit the report. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-submission-title"
      className="fixed inset-0 z-[60] bg-[#0B0D0F]/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="w-full max-w-[540px] bg-white rounded-t-2xl sm:rounded-2xl max-h-[92vh] flex flex-col overflow-hidden border border-[#D5DBE1] shadow-[0_24px_48px_rgba(11,13,15,0.2)]">
        <div className="px-5 py-4 bg-[#F7F8FA] border-b border-[#D5DBE1] flex items-center justify-between shrink-0">
          <div>
            <h2
              id="report-submission-title"
              className="font-['Plus_Jakarta_Sans'] font-bold text-[17px] text-[#0B0D0F]"
            >
              Report an incident
            </h2>
            <p className="text-[12px] text-[#525A65]">
              Share clear details and coordinates with your community.
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close report form"
            className="w-8 h-8 rounded-lg bg-white border border-[#D5DBE1] inline-flex items-center justify-center text-[#525A65] hover:text-[#0B0D0F] disabled:opacity-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="report-title" className="text-[13px] font-medium text-[#0B0D0F]">
              Incident title
            </label>
            <input
              ref={titleInputRef}
              id="report-title"
              type="text"
              maxLength={160}
              required
              disabled={isSubmitting}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Brief headline of what happened"
              className="w-full h-11 px-3.5 rounded-lg border border-[#CFD5DC] bg-white text-[14px] text-[#0B0D0F] placeholder:text-[#9CA3AF] focus:border-[#006C49] focus:outline-none disabled:bg-[#F7F8FA]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="report-category" className="text-[13px] font-medium text-[#0B0D0F]">
              Category
            </label>
            <select
              id="report-category"
              required
              disabled={isSubmitting}
              value={category}
              onChange={(e) => setCategory(e.target.value as CategoryKey | '')}
              className="w-full h-11 px-3.5 rounded-lg border border-[#CFD5DC] bg-white text-[14px] text-[#0B0D0F] focus:border-[#006C49] focus:outline-none disabled:bg-[#F7F8FA]"
            >
              <option value="">Select a category</option>
              {CATEGORIES.map((key) => (
                <option key={key} value={key}>
                  {CATEGORY_META[key].label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="report-description" className="text-[13px] font-medium text-[#0B0D0F]">
              Description
            </label>
            <textarea
              id="report-description"
              rows={4}
              required
              disabled={isSubmitting}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what you observed and any helpful landmarks."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#CFD5DC] bg-white text-[14px] text-[#0B0D0F] placeholder:text-[#9CA3AF] focus:border-[#006C49] focus:outline-none disabled:bg-[#F7F8FA] resize-y"
            />
          </div>

          <fieldset className="rounded-xl border border-[#D5DBE1] p-4 bg-[#F7F8FA]/60">
            <legend className="px-1.5 text-[13px] font-medium text-[#0B0D0F]">
              Incident location
            </legend>
            <p className="text-[12px] text-[#525A65] mb-3" aria-live="polite">
              {locationStatus}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="report-lat" className="text-[12px] font-medium text-[#525A65]">
                  Latitude
                </label>
                <input
                  id="report-lat"
                  type="number"
                  step="any"
                  min={-90}
                  max={90}
                  required
                  disabled={isSubmitting}
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  placeholder="e.g. 6.5244"
                  className="w-full h-10 px-3 rounded-lg border border-[#CFD5DC] bg-white font-mono tabular-nums text-[13px] text-[#0B0D0F] focus:border-[#006C49] focus:outline-none disabled:bg-[#F1F4F7]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="report-lng" className="text-[12px] font-medium text-[#525A65]">
                  Longitude
                </label>
                <input
                  id="report-lng"
                  type="number"
                  step="any"
                  min={-180}
                  max={180}
                  required
                  disabled={isSubmitting}
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder="e.g. 3.3792"
                  className="w-full h-10 px-3 rounded-lg border border-[#CFD5DC] bg-white font-mono tabular-nums text-[13px] text-[#0B0D0F] focus:border-[#006C49] focus:outline-none disabled:bg-[#F1F4F7]"
                />
              </div>
            </div>
            <button
              type="button"
              disabled={isSubmitting || isCapturingLocation}
              onClick={handleCaptureLocation}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#CFD5DC] hover:bg-[#E6E9EC] disabled:opacity-60 text-[12px] font-semibold text-[#0B0D0F] transition-colors cursor-pointer"
            >
              {isCapturingLocation ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{isCapturingLocation ? 'Capturing location...' : 'Use current location'}</span>
            </button>
          </fieldset>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="report-photo" className="text-[13px] font-medium text-[#0B0D0F]">
              Photo (optional)
            </label>
            <input
              ref={fileInputRef}
              id="report-photo"
              type="file"
              accept="image/*"
              disabled={isSubmitting}
              onChange={handleFileChange}
              className="w-full rounded-lg border border-[#CFD5DC] bg-white px-3 py-2 text-[13px] text-[#525A65] file:mr-3 file:rounded-md file:border-0 file:bg-[#F1F4F7] file:px-3 file:py-1.5 file:text-[12px] file:font-semibold file:text-[#0B0D0F] hover:file:bg-[#E6E9EC] cursor-pointer disabled:opacity-60"
            />
            <p className="text-[11.5px] text-[#525A65]">
              Images are limited to 2 MB; larger photos are automatically resized and compressed.
            </p>

            {previewUrl && selectedFile && (
              <div className="mt-2 p-2.5 rounded-lg bg-[#F7F8FA] border border-[#D5DBE1] flex items-center gap-3">
                <img
                  src={previewUrl}
                  alt="Preview of attached photo"
                  className="w-14 h-14 rounded-md object-cover shrink-0 bg-[#E6E9EC]"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-medium text-[#0B0D0F] truncate flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-[#525A65] shrink-0" aria-hidden="true" />
                    <span className="truncate">{selectedFile.name}</span>
                  </p>
                  <p className="text-[11px] font-mono tabular-nums text-[#525A65]">
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={clearPhoto}
                  className="text-[12px] font-medium text-[#B91C1C] hover:underline cursor-pointer shrink-0"
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          {statusError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] flex items-start gap-2 text-[13px]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" aria-hidden="true" />
              <span>{statusError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-1 w-full h-11 rounded-lg bg-[#2BC48A] hover:bg-[#178A5E] hover:text-white disabled:opacity-60 text-[#0B0D0F] font-['Plus_Jakarta_Sans'] font-bold text-[14px] inline-flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{isSubmitting ? 'Submitting report...' : 'Submit report'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
