import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  FilterX,
  Megaphone,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import type { FilterCategory, IncidentRecord } from '../types';
import { CATEGORIES, CATEGORY_META } from '../lib/helpers';
import { IncidentCard } from './IncidentCard';
import { IncidentDetailPanel } from './IncidentDetailPanel';

interface IncidentWorkspaceProps {
  mode: 'feed' | 'my-reports';
  currentUserId: string;
  incidents: IncidentRecord[];
  isLoading: boolean;
  errorMessage: string | null;
  statusMessage: string;
  activeCategory: FilterCategory;
  onCategoryChange: (category: FilterCategory) => void;
  onRefresh: () => void;
  onOpenReportModal: () => void;
  onNavigateEmergency: () => void;
  onNavigateFeed: () => void;
  onCopyCoordinates: (coords: string) => void;
  onShare: (incident: IncidentRecord) => void;
  onDeleteRequest: (incident: IncidentRecord) => void;
}

const ALL_TABS: Array<{ key: FilterCategory; label: string; dotColor?: string }> = [
  { key: 'all', label: 'All' },
  ...CATEGORIES.map((key) => ({
    key,
    label: CATEGORY_META[key].label,
    dotColor: CATEGORY_META[key].color,
  })),
];

function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl border border-[#D5DBE1] p-4 flex items-start gap-3.5 animate-pulse">
      <div className="flex-1 flex flex-col gap-2.5">
        <div className="h-3 w-28 bg-[#E6E9EC] rounded" />
        <div className="h-4 w-4/5 bg-[#E6E9EC] rounded" />
        <div className="h-3 w-full bg-[#F1F4F7] rounded" />
        <div className="h-3 w-2/3 bg-[#F1F4F7] rounded mt-1" />
      </div>
      <div className="w-[74px] h-[74px] rounded-lg bg-[#E6E9EC] shrink-0" />
    </div>
  );
}

export function IncidentWorkspace({
  mode,
  currentUserId,
  incidents,
  isLoading,
  errorMessage,
  statusMessage,
  activeCategory,
  onCategoryChange,
  onRefresh,
  onOpenReportModal,
  onNavigateEmergency,
  onNavigateFeed,
  onCopyCoordinates,
  onShare,
  onDeleteRequest,
}: IncidentWorkspaceProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const isMyReports = mode === 'my-reports';

  const counts = useMemo(() => {
    const map = new Map<FilterCategory, number>([['all', incidents.length]]);
    CATEGORIES.forEach((cat) => map.set(cat, 0));
    incidents.forEach((item) => {
      const key = (item.category || '').toLowerCase() as FilterCategory;
      if (map.has(key)) {
        map.set(key, (map.get(key) || 0) + 1);
      }
    });
    return map;
  }, [incidents]);

  const filteredIncidents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return incidents.filter((item) => {
      const matchesCat =
        activeCategory === 'all' || (item.category || '').toLowerCase() === activeCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        (item.title || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q) ||
        (item.author_name || '').toLowerCase().includes(q)
      );
    });
  }, [incidents, activeCategory, searchQuery]);

  // Keep desktop selection aligned with visible list.
  useEffect(() => {
    if (filteredIncidents.length === 0) {
      setSelectedId(null);
      setMobileDetailOpen(false);
      return;
    }
    const stillVisible = filteredIncidents.some((item) => String(item.id) === selectedId);
    if (!stillVisible) {
      setSelectedId(String(filteredIncidents[0].id));
    }
  }, [filteredIncidents, selectedId]);

  const selectedIncident = useMemo(
    () => filteredIncidents.find((item) => String(item.id) === selectedId) || null,
    [filteredIncidents, selectedId]
  );

  const handleSelectIncident = (incident: IncidentRecord) => {
    setSelectedId(String(incident.id));
    if (window.innerWidth < 1024) {
      setMobileDetailOpen(true);
    }
  };

  useEffect(() => {
    if (!mobileDetailOpen) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileDetailOpen(false);
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [mobileDetailOpen]);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 md:pb-12">
      {/* Page header & toolbar */}
      <div className="flex flex-col gap-5 pb-4 border-b border-[#D5DBE1]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-['Plus_Jakarta_Sans'] font-bold text-[26px] sm:text-[30px] tracking-[-0.02em] text-[#0B0D0F] leading-tight">
              {isMyReports ? 'My reports' : 'Community incident feed'}
            </h1>
            <p className="mt-1 text-[14px] text-[#525A65]">
              {isMyReports
                ? 'Incidents you have submitted from your account.'
                : statusMessage}
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <span className="font-mono tabular-nums text-[12px] text-[#525A65] whitespace-nowrap">
              {filteredIncidents.length} {isMyReports ? 'report' : 'incident'}
              {filteredIncidents.length === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CFD5DC] bg-white hover:bg-[#F7F8FA] disabled:opacity-60 text-[13px] font-medium text-[#0B0D0F] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Filter tabs + Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter incidents by category"
            className="flex items-center gap-5 overflow-x-auto no-scrollbar -mb-[1px]"
          >
            {ALL_TABS.map((tab) => {
              const selected = activeCategory === tab.key;
              const count = counts.get(tab.key) ?? 0;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onCategoryChange(tab.key)}
                  className={`relative pb-2.5 inline-flex items-center gap-1.5 text-[13.5px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    selected
                      ? 'font-semibold text-[#0B0D0F]'
                      : 'font-medium text-[#525A65] hover:text-[#0B0D0F]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono tabular-nums text-[11px] text-[#525A65]">
                    {count}
                  </span>
                  {selected && (
                    <span
                      className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full"
                      style={{ backgroundColor: tab.dotColor || '#0B0D0F' }}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search
              className="w-4 h-4 text-[#525A65] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title or description"
              aria-label="Search incidents"
              className="w-full h-9 pl-9 pr-8 rounded-lg border border-[#CFD5DC] bg-white text-[13px] text-[#0B0D0F] placeholder:text-[#6B7280] focus:border-[#006C49] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#525A65] hover:text-[#0B0D0F] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Error banner */}
      {errorMessage && (
        <div
          role="alert"
          className="mt-5 p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] flex items-center justify-between gap-4 text-[13px]"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="px-3 py-1.5 rounded-lg bg-white border border-[#FECACA] text-[#991B1B] font-semibold text-[12px] hover:bg-[#FEE2E2] transition-colors cursor-pointer shrink-0"
          >
            Try again
          </button>
        </div>
      )}

      {/* Main two-column workspace */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: Incident card stream */}
        <section
          aria-label={isMyReports ? 'Your submitted reports' : 'Live incident list'}
          className="lg:col-span-5 flex flex-col gap-3"
        >
          {isLoading && incidents.length === 0 ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : !errorMessage && incidents.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#D5DBE1] p-8 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-xl bg-[#F1F4F7] flex items-center justify-center text-[#525A65] mb-3">
                <Megaphone className="w-5 h-5" aria-hidden="true" />
              </div>
              <h2 className="font-['Plus_Jakarta_Sans'] font-semibold text-[16px] text-[#0B0D0F]">
                {isMyReports ? 'No reports yet' : 'No events to report'}
              </h2>
              <p className="mt-1 text-[13px] text-[#525A65] max-w-xs leading-relaxed">
                {isMyReports
                  ? 'Reports you submit will appear here for quick review and sharing.'
                  : 'There are no incident reports in the feed right now.'}
              </p>
              <div className="mt-4 flex items-center gap-2">
                {isMyReports ? (
                  <button
                    type="button"
                    onClick={onNavigateFeed}
                    className="px-4 py-2 rounded-lg bg-[#2BC48A] hover:bg-[#178A5E] hover:text-white text-[#0B0D0F] text-[13px] font-semibold transition-colors cursor-pointer"
                  >
                    Go to Feed
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenReportModal}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2BC48A] hover:bg-[#178A5E] hover:text-white text-[#0B0D0F] text-[13px] font-semibold transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Report incident</span>
                  </button>
                )}
              </div>
            </div>
          ) : !errorMessage && filteredIncidents.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#D5DBE1] p-8 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-xl bg-[#F1F4F7] flex items-center justify-center text-[#525A65] mb-3">
                <FilterX className="w-5 h-5" aria-hidden="true" />
              </div>
              <h2 className="font-['Plus_Jakarta_Sans'] font-semibold text-[16px] text-[#0B0D0F]">
                No matching reports
              </h2>
              <p className="mt-1 text-[13px] text-[#525A65] max-w-xs">
                Try clearing your search or switching back to all categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  onCategoryChange('all');
                  setSearchQuery('');
                }}
                className="mt-4 px-4 py-2 rounded-lg bg-[#0B0D0F] text-white text-[13px] font-semibold hover:bg-[#1F2429] transition-colors cursor-pointer"
              >
                Show all {isMyReports ? 'reports' : 'incidents'}
              </button>
            </div>
          ) : (
            filteredIncidents.map((incident) => (
              <IncidentCard
                key={String(incident.id)}
                incident={incident}
                isSelected={String(incident.id) === selectedId}
                onSelect={handleSelectIncident}
              />
            ))
          )}

          {/* Emergency guidance footer strip */}
          {!isMyReports && (
            <div className="mt-2 p-4 rounded-xl bg-[#F7F8FA] border border-[#D5DBE1] flex items-center justify-between gap-3">
              <div>
                <p className="font-['Plus_Jakarta_Sans'] font-semibold text-[13px] text-[#0B0D0F]">
                  Need urgent help?
                </p>
                <p className="text-[12px] text-[#525A65]">
                  Contact verified local emergency services.
                </p>
              </div>
              <button
                type="button"
                onClick={onNavigateEmergency}
                className="px-3 py-1.5 rounded-lg bg-[#0B0D0F] hover:bg-[#1F2429] text-white text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Safety guidance
              </button>
            </div>
          )}
        </section>

        {/* Right column: Sticky inline detail panel (desktop) */}
        <aside
          aria-label="Selected incident details"
          className="hidden lg:block lg:col-span-7 lg:sticky lg:top-[88px]"
        >
          <IncidentDetailPanel
            incident={selectedIncident}
            canDelete={Boolean(selectedIncident && selectedIncident.user_id === currentUserId)}
            onCopyCoordinates={onCopyCoordinates}
            onShare={onShare}
            onDelete={onDeleteRequest}
          />
        </aside>
      </div>

      {/* Mobile / Tablet Detail Modal Sheet */}
      {mobileDetailOpen && selectedIncident && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Incident details"
          className="fixed inset-0 z-50 lg:hidden bg-[#0B0D0F]/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileDetailOpen(false);
          }}
        >
          <div className="w-full max-w-[560px]">
            <IncidentDetailPanel
              incident={selectedIncident}
              canDelete={selectedIncident.user_id === currentUserId}
              onCopyCoordinates={onCopyCoordinates}
              onShare={onShare}
              onDelete={(item) => {
                setMobileDetailOpen(false);
                onDeleteRequest(item);
              }}
              onClose={() => setMobileDetailOpen(false)}
              isModal
            />
          </div>
        </div>
      )}
    </div>
  );
}
