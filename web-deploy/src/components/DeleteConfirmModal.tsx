import { useEffect } from 'react';
import { Loader2, Trash2, X } from 'lucide-react';
import type { IncidentRecord } from '../types';

interface DeleteConfirmModalProps {
  incident: IncidentRecord | null;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: (incident: IncidentRecord) => void;
}

export function DeleteConfirmModal({
  incident,
  isDeleting,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  useEffect(() => {
    if (!incident) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isDeleting) onCancel();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [incident, isDeleting, onCancel]);

  if (!incident) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-dialog-title"
      aria-describedby="delete-dialog-desc"
      className="fixed inset-0 z-[75] bg-[#0B0D0F]/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) onCancel();
      }}
    >
      <div className="w-full max-w-[420px] bg-white rounded-2xl border border-[#D5DBE1] overflow-hidden shadow-[0_24px_48px_rgba(11,13,15,0.2)]">
        <div className="px-5 py-4 bg-[#F7F8FA] border-b border-[#D5DBE1] flex items-center justify-between">
          <h2
            id="delete-dialog-title"
            className="font-['Plus_Jakarta_Sans'] font-bold text-[16px] text-[#0B0D0F]"
          >
            Delete report?
          </h2>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onCancel}
            aria-label="Cancel deletion"
            className="w-8 h-8 rounded-lg bg-white border border-[#D5DBE1] inline-flex items-center justify-center text-[#525A65] hover:text-[#0B0D0F] disabled:opacity-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-3">
          <p id="delete-dialog-desc" className="text-[14px] leading-relaxed text-[#525A65]">
            This will permanently remove{' '}
            <span className="font-semibold text-[#0B0D0F]">
              {incident.title || 'this report'}
            </span>
            {incident.image_url ? ' and its attached photo' : ''} from the community feed. This action cannot be undone.
          </p>

          <div className="mt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={isDeleting}
              onClick={onCancel}
              className="px-4 h-10 rounded-lg border border-[#CFD5DC] bg-white hover:bg-[#F7F8FA] disabled:opacity-50 text-[13px] font-semibold text-[#0B0D0F] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => onConfirm(incident)}
              className="px-4 h-10 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-60 text-white text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {isDeleting ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{isDeleting ? 'Deleting...' : 'Delete report'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
