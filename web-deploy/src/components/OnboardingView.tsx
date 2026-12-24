import { useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { AuthMode } from '../types';
import { ShieldMark } from './ShieldMark';

interface OnboardingViewProps {
  onComplete: (mode: AuthMode) => void;
}

const SLIDES = [
  {
    id: 0,
    title: 'Spot accidents & unrest',
    description:
      'Immediately flag public emergencies, fighting, road hazards, or demonstrations as they emerge.',
  },
  {
    id: 1,
    title: 'Share photos & exact GPS pin',
    description:
      'Attach clear visuals with timestamped coordinates so neighbors and responders know the exact location.',
  },
  {
    id: 2,
    title: 'Real-time community alerts',
    description:
      'Stay informed with citizen reports nearby and avoid dangerous delays or perimeter closures.',
  },
];

function SlideIllustration({ index }: { index: number }) {
  if (index === 0) {
    return (
      <svg
        className="w-56 h-36 sm:w-64 sm:h-40"
        viewBox="0 0 200 130"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <line x1="20" y1="108" x2="180" y2="108" stroke="#D1D6DC" strokeWidth="1.5" strokeDasharray="4 4" />
        <ellipse cx="100" cy="108" rx="34" ry="11" stroke="#2BC48A" strokeWidth="1.5" opacity="0.45" />
        <ellipse cx="100" cy="108" rx="19" ry="6.5" stroke="#2BC48A" strokeWidth="2" />
        <path
          className="stroke-draw stroke-draw-delay-2"
          d="M60 48L46 40M140 48L154 40M100 20V8"
          stroke="#2BC48A"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          className="stroke-draw"
          d="M100 102C100 102 128 72 128 48C128 32.536 115.464 20 100 20C84.536 20 72 32.536 72 48C72 72 100 102 100 102Z"
          stroke="#0B0D0F"
          strokeWidth="2.5"
          strokeLinejoin="round"
          fill="#FFFFFF"
        />
        <path
          className="stroke-draw stroke-draw-delay-1"
          d="M100 38V54"
          stroke="#0B0D0F"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="100" cy="62" r="2" fill="#2BC48A" />
        <text
          x="36"
          y="85"
          fill="#525A65"
          fontFamily="IBM Plex Mono, monospace"
          fontSize="8.5"
          fontWeight="600"
          textAnchor="middle"
        >
          ACCIDENT
        </text>
        <text
          x="164"
          y="85"
          fill="#006C49"
          fontFamily="IBM Plex Mono, monospace"
          fontSize="8.5"
          fontWeight="600"
          textAnchor="middle"
        >
          RIOTING
        </text>
      </svg>
    );
  }

  if (index === 1) {
    return (
      <svg
        className="w-56 h-36 sm:w-64 sm:h-40"
        viewBox="0 0 200 130"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <line x1="20" y1="114" x2="180" y2="114" stroke="#D1D6DC" strokeWidth="1.5" strokeDasharray="4 4" />
        <circle cx="64" cy="52" r="30" stroke="#D1D6DC" strokeWidth="1.5" strokeDasharray="3 3" />
        <line x1="64" y1="16" x2="64" y2="88" stroke="#2BC48A" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
        <line x1="28" y1="52" x2="100" y2="52" stroke="#2BC48A" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
        <circle cx="64" cy="52" r="4" fill="#2BC48A" />
        <g transform="translate(68, 26)">
          <rect
            className="stroke-draw"
            x="12"
            y="16"
            width="76"
            height="54"
            rx="10"
            stroke="#0B0D0F"
            strokeWidth="2.5"
            fill="#FFFFFF"
          />
          <path
            className="stroke-draw"
            d="M30 16L35 9H55L60 16"
            stroke="#0B0D0F"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle
            className="stroke-draw stroke-draw-delay-1"
            cx="50"
            cy="43"
            r="16"
            stroke="#0B0D0F"
            strokeWidth="2.5"
          />
          <circle cx="50" cy="43" r="8" fill="#0B0D0F" />
          <circle cx="47" cy="40" r="2.5" fill="#2BC48A" />
          <circle cx="74" cy="27" r="2.5" fill="#2BC48A" />
        </g>
        <text
          x="100"
          y="106"
          fill="#0B0D0F"
          fontFamily="IBM Plex Mono, monospace"
          fontSize="8.5"
          fontWeight="600"
          textAnchor="middle"
          letterSpacing="0.4"
        >
          EXACT COORDINATES
        </text>
      </svg>
    );
  }

  return (
    <svg
      className="w-56 h-36 sm:w-64 sm:h-40"
      viewBox="0 0 200 130"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        className="stroke-draw"
        d="M152 24C164 36 170 50 170 65C170 80 164 94 152 106"
        stroke="#2BC48A"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        className="stroke-draw stroke-draw-delay-1"
        d="M165 14C180 28 188 46 188 65C188 84 180 102 165 116"
        stroke="#2BC48A"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.45"
      />
      <rect x="22" y="18" width="118" height="38" rx="8" stroke="#D1D6DC" strokeWidth="1.5" fill="#F7F8FA" />
      <circle cx="36" cy="37" r="5" fill="#D1D6DC" />
      <line x1="48" y1="33" x2="105" y2="33" stroke="#CFD5DC" strokeWidth="2" strokeLinecap="round" />
      <line x1="48" y1="41" x2="85" y2="41" stroke="#E6E9EC" strokeWidth="2" strokeLinecap="round" />
      <g transform="translate(30, 48)">
        <rect
          className="stroke-draw"
          x="0"
          y="0"
          width="128"
          height="56"
          rx="10"
          stroke="#0B0D0F"
          strokeWidth="2.5"
          fill="#FFFFFF"
        />
        <rect x="10" y="10" width="8" height="8" rx="4" fill="#2BC48A" />
        <line x1="24" y1="14" x2="90" y2="14" stroke="#0B0D0F" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="10" y1="28" x2="114" y2="28" stroke="#525A65" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="10" y1="36" x2="80" y2="36" stroke="#D1D6DC" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="114" cy="14" r="6" fill="#0B0D0F" />
        <path
          d="M109.5 14L111 15.5L114.5 12"
          stroke="#2BC48A"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function OnboardingView({ onComplete }: OnboardingViewProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const pointerStartX = useRef<number | null>(null);

  const goTo = (index: number) => {
    setActiveIndex(Math.max(0, Math.min(index, SLIDES.length - 1)));
  };

  const handlePointerDown = (clientX: number) => {
    pointerStartX.current = clientX;
  };

  const handlePointerUp = (clientX: number) => {
    if (pointerStartX.current == null) return;
    const diff = pointerStartX.current - clientX;
    pointerStartX.current = null;
    if (Math.abs(diff) > 45) {
      goTo(activeIndex + (diff > 0 ? 1 : -1));
    }
  };

  return (
    <div className="min-h-screen bg-[#E6E9EC] flex flex-col">
      <header className="w-full max-w-[1200px] mx-auto px-5 sm:px-8 py-5 flex items-center justify-between">
        <div className="inline-flex items-center gap-2.5">
          <ShieldMark size="md" />
          <span className="font-['Plus_Jakarta_Sans'] font-bold text-[17px] tracking-[-0.02em] text-[#0B0D0F]">
            Citizen Report
          </span>
        </div>
        <button
          type="button"
          onClick={() => onComplete('login')}
          className="px-3 py-1.5 rounded-lg text-[14px] font-medium text-[#525A65] hover:text-[#0B0D0F] hover:bg-black/5 transition-colors cursor-pointer whitespace-nowrap"
        >
          Skip to sign in
        </button>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-5 sm:px-8 pb-12 pt-4 lg:pt-8 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left column: headline & primary actions */}
          <div className="lg:col-span-6 flex flex-col items-start">
            <h1 className="font-['Plus_Jakarta_Sans'] font-bold text-[34px] sm:text-[44px] lg:text-[48px] leading-[1.12] tracking-[-0.025em] text-[#0B0D0F] max-w-xl">
              Spot an incident. Alert your area fast.
            </h1>
            <p className="mt-4 text-[16px] sm:text-[17px] text-[#525A65] leading-relaxed max-w-lg">
              A community safety network to document public hazards, accidents, and local incidents with exact GPS coordinates and photo evidence.
            </p>

            <div className="mt-8 w-full sm:w-auto flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => onComplete('signup')}
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-[#2BC48A] hover:bg-[#178A5E] hover:text-white text-[#0B0D0F] font-['Plus_Jakarta_Sans'] font-bold text-[15px] inline-flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer whitespace-nowrap"
              >
                <span>Create Account</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onComplete('login')}
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-[#0B0D0F] hover:bg-[#1F2429] text-white font-['Plus_Jakarta_Sans'] font-semibold text-[15px] inline-flex items-center justify-center transition-colors duration-150 cursor-pointer whitespace-nowrap"
              >
                <span>Log In</span>
              </button>
            </div>

            <p className="mt-5 text-[12px] text-[#525A65] leading-relaxed max-w-md">
              By continuing, you agree to public safety reporting guidelines and responsible location sharing.
            </p>
          </div>

          {/* Right column: interactive feature showcase */}
          <div className="lg:col-span-6 w-full">
            <div
              className="bg-white rounded-2xl border border-[#D5DBE1] p-6 sm:p-10 select-none"
              onMouseDown={(e) => handlePointerDown(e.clientX)}
              onMouseUp={(e) => handlePointerUp(e.clientX)}
              onTouchStart={(e) => handlePointerDown(e.touches[0].clientX)}
              onTouchEnd={(e) => handlePointerUp(e.changedTouches[0].clientX)}
            >
              <div className="overflow-hidden">
                <div
                  className="flex transition-transform duration-300 ease-out"
                  style={{ transform: `translateX(-${activeIndex * 100}%)` }}
                >
                  {SLIDES.map((slide, idx) => (
                    <div
                      key={slide.id}
                      className={`w-full shrink-0 flex flex-col items-center text-center px-2 ${
                        idx === activeIndex ? 'is-active' : ''
                      }`}
                    >
                      <div className="w-full h-44 sm:h-48 flex items-center justify-center mb-6">
                        <SlideIllustration index={idx} />
                      </div>
                      <h2 className="font-['Plus_Jakarta_Sans'] font-bold text-[22px] text-[#0B0D0F] tracking-[-0.015em] mb-2">
                        {slide.title}
                      </h2>
                      <p className="text-[14.5px] text-[#525A65] leading-relaxed max-w-sm">
                        {slide.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8 pt-5 border-t border-[#E6E9EC] flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => goTo(activeIndex - 1)}
                  disabled={activeIndex === 0}
                  aria-label="Previous slide"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#D5DBE1] text-[#0B0D0F] hover:bg-[#F7F8FA] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-2" role="tablist" aria-label="Feature slides">
                  {SLIDES.map((slide, idx) => {
                    const selected = idx === activeIndex;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        aria-label={`Go to slide ${idx + 1}: ${slide.title}`}
                        onClick={() => goTo(idx)}
                        className={`h-2 rounded-full transition-all duration-200 cursor-pointer ${
                          selected ? 'w-7 bg-[#2BC48A]' : 'w-2 bg-[#CFD5DC] hover:bg-[#525A65]'
                        }`}
                      />
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => goTo(activeIndex + 1)}
                  disabled={activeIndex === SLIDES.length - 1}
                  aria-label="Next slide"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#D5DBE1] text-[#0B0D0F] hover:bg-[#F7F8FA] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
