import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  ImageOff,
  MapPin,
  Share2,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type { IncidentRecord } from '../types';
import {
  formatCoordinates,
  formatExactTimestamp,
  formatRelativeTime,
  getCategoryMeta,
  getGoogleMapsUrl,
} from '../lib/helpers';

interface IncidentDetailPanelProps {
  incident: IncidentRecord | null;
  canDelete?: boolean;
  onCopyCoordinates: (coords: string) => void;
  onShare: (incident: IncidentRecord) => void;
  onDelete?: (incident: IncidentRecord) => void;
  onClose?: () => void;
  isModal?: boolean;
}

export function IncidentDetailPanel({
  incident,
  canDelete = false,
  onCopyCoordinates,
  onShare,
  onDelete,
  onClose,
  isModal = false,
}: IncidentDetailPanelProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [justCopied, setJustCopied] = useState(false);

  useEffect(() => {
    setImageFailed(false);
    setJustCopied(false);
  }, [incident?.id]);

  if (!incident) {
    return (
      <div className="bg-white rounded-2xl border border-[#D5DBE1] p-10 min-h-[380px] flex flex-col items-center justify-center text-center">
        <div className="w-12 h-12 rounded-xl bg-[#F7F8FA] flex items-center justify-center text-[#525A65] mb-3">
          <MapPin className="w-5 h-5" aria-hidden="true" />
        </div>
        <h3 className="font-['Plus_Jakarta_Sans'] font-semibold text-[16px] text-[#0B0D0F]">
          Select an incident to inspect
        </h3>
        <p className="mt-1.5 text-[13px] text-[#525A65] max-w-xs leading-relaxed">
          Choose any report from the list to view full details, attached photos, reporter info, and Google Maps coordinates.
        </p>
      </div>
    );
  }

  const category = getCategoryMeta(incident.category);
  const coords = formatCoordinates(incident.latitude, incident.longitude);
  const mapUrl = getGoogleMapsUrl(incident.latitude, incident.longitude);
  const hasCoordinates = coords !== 'Coordinates unavailable';
  const showImage = Boolean(incident.signedImageUrl) && !imageFailed;

  const handleCopy = () => {
    if (!hasCoordinates) return;
    onCopyCoordinates(coords);
    setJustCopied(true);
    window.setTimeout(() => setJustCopied(false), 1800);
  };

  return (
    <article
      className={`bg-white flex flex-col overflow-hidden ${
        isModal
          ? 'rounded-t-2xl sm:rounded-2xl max-h-[90vh] w-full'
          : 'rounded-2xl border border-[#D5DBE1]'
      }`}
    >
      {/* Top header */}
      <div className="px-5 py-3.5 bg-[#F7F8FA] border-b border-[#D5DBE1] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 text-[12px] min-w-0">
          <span className="font-semibold whitespace-nowrap" style={{ color: category.textColor }}>
            {category.label}
          </span>
          <span className="text-[#CFD5DC]" aria-hidden="true">
            ·
          </span>
          <span className="font-mono tabular-nums text-[#525A65] truncate">
            {formatRelativeTime(incident.created_at)}
          </span>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close incident details"
            className="w-8 h-8 rounded-lg bg-white border border-[#D5DBE1] inline-flex items-center justify-center text-[#525A65] hover:text-[#0B0D0F] hover:bg-[#F1F4F7] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Body */}
      <div className="p-5 sm:p-6 overflow-y-auto flex flex-col gap-5">
        {incident.signedImageUrl && (
          showImage ? (
            <div className="w-full aspect-video rounded-xl overflow-hidden bg-[#F1F4F7]">
              <img
                src={incident.signedImageUrl}
                alt={`Incident photo for ${incident.title || 'report'}`}
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="w-full py-8 rounded-xl bg-[#F7F8FA] flex flex-col items-center justify-center gap-2 text-[#525A65]">
              <ImageOff className="w-5 h-5" aria-hidden="true" />
              <span className="text-[12px]">Attached photo could not be loaded</span>
            </div>
          )
        )}

        <div>
          <h2 className="font-['Plus_Jakarta_Sans'] font-bold text-[22px] sm:text-[24px] leading-snug tracking-[-0.02em] text-[#0B0D0F]">
            {incident.title || 'Untitled incident'}
          </h2>
          <p className="mt-2.5 text-[15px] leading-[1.6] text-[#374151] whitespace-pre-wrap">
            {incident.description || 'No description provided.'}
          </p>
        </div>

        {/* Location block */}
        <div className="pt-4 border-t border-[#E6E9EC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-[#525A65]">GPS Coordinates</p>
            <p className="mt-0.5 font-mono tabular-nums text-[14px] font-medium text-[#0B0D0F] truncate">
              {coords}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasCoordinates && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CFD5DC] bg-white hover:bg-[#F7F8FA] text-[13px] font-medium text-[#0B0D0F] transition-colors cursor-pointer whitespace-nowrap"
              >
                {justCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#006C49]" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#525A65]" aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            )}

            {mapUrl && (
              <a
                href={mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#0B0D0F] bg-[#0B0D0F] hover:bg-[#1F2429] text-[13px] font-medium text-white transition-colors whitespace-nowrap"
              >
                <span>Open in Maps</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>

        {/* Metadata strip */}
        <div className="pt-4 border-t border-[#E6E9EC] grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
          <div>
            <p className="text-[12px] font-medium text-[#525A65] flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reporter</span>
            </p>
            <p className="mt-1 font-medium text-[#0B0D0F] truncate">
              {incident.author_name || 'Citizen Reporter'}
            </p>
          </div>

          <div>
            <p className="text-[12px] font-medium text-[#525A65]">Submitted</p>
            <p className="mt-1 font-mono tabular-nums text-[13px] text-[#0B0D0F]">
              {formatExactTimestamp(incident.created_at)}
            </p>
          </div>
        </div>
      </div>

      {/* Footer action */}
      <div className="px-5 py-3.5 bg-[#F7F8FA] border-t border-[#D5DBE1] shrink-0 flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => onShare(incident)}
          className="flex-1 h-11 rounded-lg bg-[#2BC48A] hover:bg-[#178A5E] hover:text-white text-[#0B0D0F] font-['Plus_Jakarta_Sans'] font-semibold text-[14px] inline-flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer"
        >
          <Share2 className="w-4 h-4" aria-hidden="true" />
          <span>Share report</span>
        </button>

        {canDelete && onDelete && (
          <button
            type="button"
            onClick={() => onDelete(incident)}
            aria-label="Delete report"
            className="px-4 h-11 rounded-lg border border-[#FECACA] bg-white hover:bg-[#FEF2F2] text-[#B91C1C] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Delete</span>
          </button>
        )}
      </div>
    </article>
  );
}
