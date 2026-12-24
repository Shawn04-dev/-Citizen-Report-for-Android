import { useEffect, useState } from 'react';
import { Crosshair, ExternalLink, Loader2, ShieldCheck, X } from 'lucide-react';
import { captureCurrentPosition } from '../lib/geolocation';
import { getGoogleMapsUrl } from '../lib/helpers';

interface PrivacyLocationDialogProps {
  open: boolean;
  onClose: () => void;
}

export function PrivacyLocationDialog({ open, onClose }: PrivacyLocationDialogProps) {
  const [status, setStatus] = useState('Current location has not been checked.');
  const [coordsText, setCoordsText] = useState<string | null>(null);
  const [mapUrl, setMapUrl] = useState<string>('');
  const [isChecking, setIsChecking] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const handleCheckLocation = async () => {
    setIsChecking(true);
    setStatus('Requesting your current location...');
    setCoordsText(null);
    setMapUrl('');
    try {
      const position = await captureCurrentPosition();
      setCoordsText(`Latitude ${position.latitude}, longitude ${position.longitude}`);
      setStatus(`Location found (±${position.accuracy} m accuracy). This check was not saved.`);
      setMapUrl(getGoogleMapsUrl(position.latitude, position.longitude));
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : 'Unable to get your current location.'
      );
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-dialog-title"
      className="fixed inset-0 z-[60] bg-[#0B0D0F]/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[460px] bg-white rounded-2xl border border-[#D5DBE1] overflow-hidden shadow-[0_24px_48px_rgba(11,13,15,0.2)]">
        <div className="px-5 py-4 bg-[#F7F8FA] border-b border-[#D5DBE1] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#006C49]" aria-hidden="true" />
            <h2
              id="privacy-dialog-title"
              className="font-['Plus_Jakarta_Sans'] font-bold text-[16px] text-[#0B0D0F]"
            >
              Privacy &amp; Location
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy and location dialog"
            className="w-8 h-8 rounded-lg bg-white border border-[#D5DBE1] inline-flex items-center justify-center text-[#525A65] hover:text-[#0B0D0F] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-4">
          <p className="text-[14px] leading-relaxed text-[#525A65]">
            Citizen Report does not track your location in the background. Your device location is requested only when you ask to get your current location. Coordinates are attached to a report only when you submit that report.
          </p>

          <div className="p-3.5 rounded-xl bg-[#F7F8FA] border border-[#D5DBE1] flex flex-col gap-1.5">
            <p className="text-[12.5px] text-[#525A65]" role="status" aria-live="polite">
              {status}
            </p>
            {coordsText && (
              <p className="font-mono tabular-nums text-[13px] font-medium text-[#0B0D0F]">
                {coordsText}
              </p>
            )}
          </div>

          {mapUrl && (
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-10 rounded-lg border border-[#CFD5DC] bg-white hover:bg-[#F7F8FA] text-[13px] font-semibold text-[#0B0D0F] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>Open current location in Google Maps</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          )}

          <button
            type="button"
            disabled={isChecking}
            onClick={handleCheckLocation}
            className="w-full h-11 rounded-lg bg-[#2BC48A] hover:bg-[#178A5E] hover:text-white disabled:opacity-60 text-[#0B0D0F] font-['Plus_Jakarta_Sans'] font-semibold text-[14px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {isChecking ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Crosshair className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{isChecking ? 'Checking location...' : 'Get current location'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
