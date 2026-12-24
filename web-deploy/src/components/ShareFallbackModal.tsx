import { useEffect, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import type { SharePayload } from '../types';

interface ShareFallbackModalProps {
  payload: SharePayload | null;
  onClose: () => void;
}

export function ShareFallbackModal({ payload, onClose }: ShareFallbackModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [payload]);

  useEffect(() => {
    if (!payload) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [payload, onClose]);

  if (!payload) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(payload.fullText);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-fallback-title"
      className="fixed inset-0 z-[70] bg-[#0B0D0F]/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[460px] bg-white rounded-2xl border border-[#D5DBE1] overflow-hidden shadow-[0_24px_48px_rgba(11,13,15,0.2)]">
        <div className="px-5 py-3.5 bg-[#F7F8FA] border-b border-[#D5DBE1] flex items-center justify-between">
          <h2
            id="share-fallback-title"
            className="font-['Plus_Jakarta_Sans'] font-bold text-[15px] text-[#0B0D0F]"
          >
            Share report details
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="w-8 h-8 rounded-lg bg-white border border-[#D5DBE1] inline-flex items-center justify-center text-[#525A65] hover:text-[#0B0D0F] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-3">
          <p className="text-[13px] text-[#525A65]">
            Select and copy the report text below to paste it into a message.
          </p>
          <textarea
            readOnly
            rows={6}
            value={payload.fullText}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full rounded-lg border border-[#CFD5DC] bg-[#F7F8FA] p-3 text-[12.5px] font-mono text-[#0B0D0F] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="w-full h-10 rounded-lg bg-[#2BC48A] hover:bg-[#178A5E] hover:text-white text-[#0B0D0F] font-semibold text-[13px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied to clipboard' : 'Copy text'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
