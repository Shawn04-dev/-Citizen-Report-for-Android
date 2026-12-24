import { useEffect, useRef, useState } from 'react';
import { LogOut, Plus, ShieldCheck, UserCircle2 } from 'lucide-react';
import type { AppView, UserProfileSummary } from '../types';
import { ShieldMark } from './ShieldMark';

interface HeaderProps {
  activeView: AppView;
  profile: UserProfileSummary;
  onNavigate: (view: AppView) => void;
  onOpenReportModal: () => void;
  onOpenPrivacyDialog: () => void;
  onSignOut: () => void;
  isSigningOut: boolean;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'feed', label: 'Feed' },
  { id: 'my-reports', label: 'My Reports' },
  { id: 'emergency', label: 'Emergency' },
];

export function Header({
  activeView,
  profile,
  onNavigate,
  onOpenReportModal,
  onOpenPrivacyDialog,
  onSignOut,
  isSigningOut,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#D5DBE1]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand mark & single-line wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('feed')}
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 rounded-lg"
          aria-label="Citizen Report home"
        >
          <ShieldMark size="md" />
          <span className="font-['Plus_Jakarta_Sans'] font-bold text-[17px] tracking-[-0.02em] text-[#0B0D0F]">
            Citizen Report
          </span>
        </button>

        {/* Zone 2: Primary navigation links (desktop) */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-2 text-[14px] whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                  isActive
                    ? 'font-semibold text-[#0B0D0F]'
                    : 'font-medium text-[#525A65] hover:text-[#0B0D0F]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-[#0B0D0F] rounded-full"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary action & account menu */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenReportModal}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2BC48A] hover:bg-[#178A5E] hover:text-white text-[#0B0D0F] text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            <span>Report incident</span>
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="Account menu"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#525A65] hover:text-[#0B0D0F] hover:bg-[#F7F8FA] transition-colors duration-150 cursor-pointer shrink-0"
            >
              <UserCircle2 className="w-6 h-6" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-2 w-72 bg-white rounded-xl border border-[#D5DBE1] shadow-[0_12px_28px_rgba(11,13,15,0.10)] overflow-hidden z-50"
              >
                <div className="p-4 bg-[#F7F8FA] border-b border-[#D5DBE1] flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-full bg-[#0B0D0F] text-[#2BC48A] flex items-center justify-center font-['Plus_Jakarta_Sans'] font-bold text-[13px] shrink-0"
                    aria-hidden="true"
                  >
                    {profile.initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-['Plus_Jakarta_Sans'] font-semibold text-[14px] text-[#0B0D0F] truncate">
                      {profile.name}
                    </p>
                    <p className="text-[12px] text-[#525A65] truncate">{profile.email}</p>
                  </div>
                </div>

                <div className="py-1.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenPrivacyDialog();
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-[13px] font-medium text-[#0B0D0F] hover:bg-[#F7F8FA] transition-colors text-left cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#525A65] shrink-0" aria-hidden="true" />
                    <span>Privacy &amp; Location Sharing</span>
                  </button>
                </div>

                <div className="border-t border-[#D5DBE1] p-1.5 bg-[#F7F8FA]/60">
                  <button
                    type="button"
                    role="menuitem"
                    disabled={isSigningOut}
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2] disabled:opacity-60 rounded-lg transition-colors text-left cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{isSigningOut ? 'Signing out...' : 'Sign Out / Switch Account'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
