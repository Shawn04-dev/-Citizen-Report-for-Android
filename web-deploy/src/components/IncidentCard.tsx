import { useState } from 'react';
import { AlertTriangle, CarFront, Megaphone, ShieldAlert } from 'lucide-react';
import type { IncidentRecord } from '../types';
import { formatCoordinates, formatRelativeTime, getCategoryMeta } from '../lib/helpers';

interface IncidentCardProps {
  incident: IncidentRecord;
  isSelected: boolean;
  onSelect: (incident: IncidentRecord) => void;
}

function CategoryIcon({ categoryKey, color }: { categoryKey: string; color: string }) {
  const iconProps = { className: 'w-5 h-5', style: { color }, 'aria-hidden': true as const };
  switch (categoryKey) {
    case 'accident':
      return <CarFront {...iconProps} />;
    case 'fighting':
      return <ShieldAlert {...iconProps} />;
    case 'rioting':
      return <Megaphone {...iconProps} />;
    default:
      return <AlertTriangle {...iconProps} />;
  }
}

export function IncidentCard({ incident, isSelected, onSelect }: IncidentCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const category = getCategoryMeta(incident.category);
  const hasImage = Boolean(incident.signedImageUrl) && !imageFailed;

  return (
    <button
      type="button"
      onClick={() => onSelect(incident)}
      aria-pressed={isSelected}
      className={`w-full text-left rounded-xl p-4 border transition-colors duration-150 cursor-pointer flex items-start gap-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 ${
        isSelected
          ? 'bg-white border-[#0B0D0F] shadow-[0_2px_10px_rgba(11,13,15,0.06)]'
          : 'bg-white border-[#D5DBE1] hover:border-[#9CA3AF]'
      }`}
    >
      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
        <div className="flex items-center gap-2 text-[12px] leading-none">
          <span className="font-semibold" style={{ color: category.textColor }}>
            {category.label}
          </span>
          <span className="text-[#CFD5DC]" aria-hidden="true">
            ·
          </span>
          <span className="text-[#525A65] font-mono tabular-nums text-[11px] truncate">
            {formatRelativeTime(incident.created_at)}
          </span>
        </div>

        <h3 className="font-['Plus_Jakarta_Sans'] font-semibold text-[15px] leading-snug text-[#0B0D0F] line-clamp-2">
          {incident.title || 'Untitled incident'}
        </h3>

        {incident.description && (
          <p className="text-[13px] text-[#525A65] leading-relaxed line-clamp-2">
            {incident.description}
          </p>
        )}

        <p className="mt-1 pt-2 border-t border-[#F1F4F7] font-mono tabular-nums text-[11px] text-[#525A65] truncate">
          {formatCoordinates(incident.latitude, incident.longitude)}
        </p>
      </div>

      {hasImage ? (
        <div className="w-[74px] h-[74px] rounded-lg overflow-hidden bg-[#F1F4F7] shrink-0">
          <img
            src={incident.signedImageUrl!}
            alt={`Photo attached to ${incident.title || 'incident report'}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="w-full h-full object-cover"
          />
        </div>
      ) : (
        <div
          className="w-[74px] h-[74px] rounded-lg flex flex-col items-center justify-center gap-1 shrink-0"
          style={{ backgroundColor: category.softBg }}
          aria-hidden="true"
        >
          <CategoryIcon categoryKey={category.key} color={category.color} />
          <span className="text-[10px] font-medium" style={{ color: category.textColor }}>
            {category.label}
          </span>
        </div>
      )}
    </button>
  );
}
