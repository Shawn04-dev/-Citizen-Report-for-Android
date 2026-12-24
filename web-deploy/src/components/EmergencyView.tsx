import { useState } from 'react';
import { ArrowLeft, Check, Copy, PhoneOff } from 'lucide-react';

interface EmergencyNumber {
  service: string;
  number: string;
  note: string;
}

interface EmergencyRegion {
  id: string;
  label: string;
  numbers: EmergencyNumber[];
}

const EMERGENCY_REGIONS: EmergencyRegion[] = [
  {
    id: 'nigeria',
    label: 'Nigeria',
    numbers: [
      {
        service: 'National Emergency Number',
        number: '112',
        note: 'Toll-free nationwide line for police, fire, and medical emergencies.',
      },
      {
        service: 'Lagos State Emergency',
        number: '767',
        note: 'Toll-free Lagos State emergency dispatch (alternative to 112).',
      },
      {
        service: 'Federal Road Safety Corps (FRSC)',
        number: '122',
        note: 'Dedicated toll-free line for road crashes and highway rescue.',
      },
    ],
  },
];

interface EmergencyViewProps {
  onReturnToFeed: () => void;
  onCopyNumber: (num: string, service: string) => void;
}

export function EmergencyView({ onReturnToFeed, onCopyNumber }: EmergencyViewProps) {
  const [copiedNumber, setCopiedNumber] = useState<string | null>(null);

  const activeRegion = EMERGENCY_REGIONS[0];

  const handleCopy = (entry: EmergencyNumber) => {
    onCopyNumber(entry.number, entry.service);
    setCopiedNumber(entry.number);
    window.setTimeout(() => {
      setCopiedNumber((prev) => (prev === entry.number ? null : prev));
    }, 1800);
  };

  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-28 md:pb-16">
      <button
        type="button"
        onClick={onReturnToFeed}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#525A65] hover:text-[#0B0D0F] mb-6 cursor-pointer transition-colors"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Feed</span>
      </button>

      <div className="flex flex-col gap-6">
        <div>
          <p className="text-[12px] font-semibold text-[#006C49]">Emergency help</p>
          <h1 className="mt-1 font-['Plus_Jakarta_Sans'] font-bold text-[30px] sm:text-[34px] tracking-[-0.02em] text-[#0B0D0F]">
            Emergency guidance &amp; numbers
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-[#525A65] max-w-2xl">
            If someone is in immediate danger, contact your local emergency services directly using a verified number below.
          </p>
        </div>

        {/* Verified directory */}
        <section className="bg-white rounded-2xl border border-[#D5DBE1] overflow-hidden">
          <ul className="divide-y divide-[#E6E9EC]">
            {activeRegion.numbers.map((entry) => {
              const isCopied = copiedNumber === entry.number;
              return (
                <li
                  key={`${activeRegion.id}-${entry.number}-${entry.service}`}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-['Plus_Jakarta_Sans'] font-semibold text-[15px] text-[#0B0D0F]">
                      {entry.service}
                    </p>
                    <p className="mt-0.5 text-[13px] text-[#525A65] leading-snug">
                      {entry.note}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono tabular-nums font-semibold text-[18px] text-[#0B0D0F] mr-1">
                      {entry.number}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(entry)}
                      aria-label={`Copy ${entry.service} number ${entry.number}`}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CFD5DC] bg-white hover:bg-[#F7F8FA] text-[12.5px] font-medium text-[#0B0D0F] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {isCopied ? (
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
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Calling limitation notice */}
        <section className="bg-white rounded-2xl border border-[#2BC48A] p-5 sm:p-6 flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] text-[#006C49] flex items-center justify-center shrink-0">
            <PhoneOff className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-['Plus_Jakarta_Sans'] font-bold text-[16px] text-[#0B0D0F]">
              This website cannot place emergency calls directly
            </h2>
            <p className="mt-1 text-[13.5px] leading-relaxed text-[#525A65]">
              Selecting Call opens your device&apos;s phone dialer when supported. Always confirm local emergency lines for your area through official authorities, and do not rely on community incident reports for urgent response.
            </p>
          </div>
        </section>

        <div className="pt-2 border-t border-[#D5DBE1] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-[13px] text-[#525A65]">
            Community reports are meant for neighborhood awareness and non-emergency documentation.
          </p>
          <button
            type="button"
            onClick={onReturnToFeed}
            className="px-5 py-2.5 rounded-lg bg-[#2BC48A] hover:bg-[#178A5E] hover:text-white text-[#0B0D0F] font-['Plus_Jakarta_Sans'] font-semibold text-[14px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Return to incident feed
          </button>
        </div>
      </div>
    </div>
  );
}
