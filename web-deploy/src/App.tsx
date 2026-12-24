import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Newspaper,
  Plus,
  TriangleAlert,
} from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { AuthView } from './components/AuthView';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { EmergencyView } from './components/EmergencyView';
import { Header } from './components/Header';
import { IncidentWorkspace } from './components/IncidentWorkspace';
import { OnboardingView } from './components/OnboardingView';
import { PrivacyLocationDialog } from './components/PrivacyLocationDialog';
import { ReportSubmissionModal } from './components/ReportSubmissionModal';
import { ShareFallbackModal } from './components/ShareFallbackModal';
import { ShieldMark } from './components/ShieldMark';
import {
  VISITED_KEY,
  buildSharePayload,
  buildUserProfile,
} from './lib/helpers';
import { supabase } from './lib/supabaseClient';
import type {
  AppView,
  AuthMode,
  FilterCategory,
  IncidentRecord,
  IncidentRow,
  SharePayload,
} from './types';

function readInitialViewFromHash(): AppView {
  const hash = window.location.hash.replace('#', '').trim().toLowerCase();
  if (hash === 'my-reports') return 'my-reports';
  if (hash === 'emergency') return 'emergency';
  return 'feed';
}

function readVisitedFlag(): boolean {
  try {
    return localStorage.getItem(VISITED_KEY) === 'true';
  } catch {
    return false;
  }
}

function clearLegacySession(): void {
  try {
    sessionStorage.removeItem('citizen_auth_token');
    sessionStorage.removeItem('citizen_active_user');
  } catch {
    // Ignore storage access errors.
  }
}

async function hydrateSignedImages(rows: IncidentRow[]): Promise<{
  records: IncidentRecord[];
  failedCount: number;
}> {
  let failedCount = 0;
  const records = await Promise.all(
    rows.map(async (row) => {
      const record: IncidentRecord = { ...row, signedImageUrl: null };
      if (typeof row.image_url === 'string' && row.image_url.trim()) {
        const { data: signedImage, error: imageError } = await supabase.storage
          .from('incident-images')
          .createSignedUrl(row.image_url, 3600);
        if (imageError || !signedImage?.signedUrl) {
          failedCount += 1;
        } else {
          record.signedImageUrl = signedImage.signedUrl;
        }
      }
      return record;
    })
  );
  return { records, failedCount };
}

export default function App() {
  const [authBooting, setAuthBooting] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [authErrorOnBoot, setAuthErrorOnBoot] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(() => !readVisitedFlag());
  const [authMode, setAuthMode] = useState<AuthMode>('login');

  const [activeView, setActiveView] = useState<AppView>(() => readInitialViewFromHash());
  const [feedCategory, setFeedCategory] = useState<FilterCategory>('all');
  const [myReportsCategory, setMyReportsCategory] = useState<FilterCategory>('all');

  const [feedIncidents, setFeedIncidents] = useState<IncidentRecord[]>([]);
  const [feedLoading, setFeedLoading] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [feedStatusText, setFeedStatusText] = useState('Loading incidents...');

  const [myIncidents, setMyIncidents] = useState<IncidentRecord[]>([]);
  const [myLoading, setMyLoading] = useState(false);
  const [myError, setMyError] = useState<string | null>(null);

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [privacyDialogOpen, setPrivacyDialogOpen] = useState(false);
  const [shareFallback, setShareFallback] = useState<SharePayload | null>(null);
  const [pendingDelete, setPendingDelete] = useState<IncidentRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const [toast, setToast] = useState<{ message: string; isError?: boolean } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, isError = false) => {
    setToast({ message, isError });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const profile = useMemo(() => {
    if (!session?.user) return null;
    return buildUserProfile(session.user);
  }, [session]);

  const navigate = useCallback((view: AppView) => {
    setActiveView(view);
    const nextHash = `#${view}`;
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handleHashOrPop = () => {
      setActiveView(readInitialViewFromHash());
    };
    window.addEventListener('hashchange', handleHashOrPop);
    window.addEventListener('popstate', handleHashOrPop);
    return () => {
      window.removeEventListener('hashchange', handleHashOrPop);
      window.removeEventListener('popstate', handleHashOrPop);
    };
  }, []);

  const loadFeed = useCallback(
    async (userInitiated = false): Promise<boolean> => {
      setFeedLoading(true);
      setFeedError(null);
      setFeedStatusText('Loading incidents...');
      try {
        const { data, error } = await supabase
          .from('incidents')
          .select(
            'id,user_id,author_name,title,description,category,latitude,longitude,image_url,created_at'
          )
          .order('created_at', { ascending: false });

        if (error) throw error;

        const { records, failedCount } = await hydrateSignedImages((data || []) as IncidentRow[]);
        setFeedIncidents(records);
        setFeedStatusText(
          records.length === 0
            ? 'No current incident reports'
            : 'Community feed updated'
        );

        if (failedCount > 0) {
          showToast('Some incident photos could not be loaded.', true);
        } else if (userInitiated) {
          showToast('Feed refreshed — all incident streams up to date');
        }
        return true;
      } catch {
        setFeedIncidents([]);
        setFeedError(
          'Unable to load incidents. Please check your connection and try again.'
        );
        setFeedStatusText('Unable to load incidents');
        return false;
      } finally {
        setFeedLoading(false);
      }
    },
    [showToast]
  );

  const loadMyReports = useCallback(async (userId: string): Promise<boolean> => {
    setMyLoading(true);
    setMyError(null);
    try {
      const { data, error } = await supabase
        .from('incidents')
        .select(
          'id,user_id,author_name,title,description,category,latitude,longitude,image_url,created_at'
        )
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const { records } = await hydrateSignedImages((data || []) as IncidentRow[]);
      setMyIncidents(records);
      return true;
    } catch {
      setMyIncidents([]);
      setMyError(
        'Unable to load your reports. Please check your connection and try again.'
      );
      return false;
    } finally {
      setMyLoading(false);
    }
  }, []);

  // Boot session check + auth subscription.
  useEffect(() => {
    clearLegacySession();
    let mounted = true;

    async function checkSession() {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (!mounted) return;
        setSession(data.session);
        setAuthErrorOnBoot(null);
      } catch {
        if (!mounted) return;
        setSession(null);
        setShowOnboarding(false);
        setAuthErrorOnBoot('Unable to check your sign-in status. Please try again.');
      } finally {
        if (mounted) setAuthBooting(false);
      }
    }

    checkSession();

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (!nextSession) {
        setFeedIncidents([]);
        setMyIncidents([]);
      }
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  // Load data once authenticated.
  useEffect(() => {
    if (!session?.user?.id) return;
    loadFeed(false);
    loadMyReports(session.user.id);
  }, [session?.user?.id, loadFeed, loadMyReports]);

  const handleCompleteOnboarding = (mode: AuthMode) => {
    try {
      localStorage.setItem(VISITED_KEY, 'true');
    } catch {
      // Ignore storage write errors.
    }
    setAuthMode(mode);
    setShowOnboarding(false);
  };

  const handleAuthenticated = () => {
    setShowOnboarding(false);
    setAuthErrorOnBoot(null);
    navigate('feed');
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setShowOnboarding(false);
      setAuthMode('login');
      showToast('Signed out successfully');
    } catch (error) {
      showToast(
        error instanceof Error ? `Unable to sign out: ${error.message}` : 'Unable to sign out.',
        true
      );
    } finally {
      setIsSigningOut(false);
    }
  };

  const handleReportSubmitted = async () => {
    setReportModalOpen(false);
    setFeedCategory('all');
    const feedOk = await loadFeed(false);
    if (session?.user?.id) {
      await loadMyReports(session.user.id);
    }
    if (activeView === 'emergency') {
      navigate('feed');
    }
    showToast(
      feedOk
        ? 'Report submitted successfully.'
        : 'Report submitted, but the feed could not be refreshed.'
    );
  };

  const handleCopyCoordinates = async (coords: string) => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard unavailable');
      }
      await navigator.clipboard.writeText(coords);
      showToast('Coordinates copied to clipboard');
    } catch {
      showToast(coords);
    }
  };

  const handleCopyEmergencyNumber = async (num: string, service: string) => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard unavailable');
      }
      await navigator.clipboard.writeText(num);
      showToast(`${service} number (${num}) copied`);
    } catch {
      showToast(`${service}: ${num}`);
    }
  };

  const handleConfirmDelete = async (incident: IncidentRecord) => {
    if (!profile) return;
    setIsDeleting(true);
    try {
      const { data: deletedRows, error: deleteError } = await supabase
        .from('incidents')
        .delete()
        .eq('id', incident.id)
        .eq('user_id', profile.id)
        .select('id');

      if (deleteError) {
        throw deleteError;
      }
      if (!deletedRows || deletedRows.length === 0) {
        throw new Error(
          'Deletion was blocked. Ensure your Supabase incidents table has a DELETE RLS policy for row owners.'
        );
      }

      let imageCleanupFailed = false;
      if (typeof incident.image_url === 'string' && incident.image_url.trim()) {
        const { error: storageError } = await supabase.storage
          .from('incident-images')
          .remove([incident.image_url]);
        if (storageError) {
          imageCleanupFailed = true;
        }
      }

      const targetId = String(incident.id);
      setFeedIncidents((prev) => prev.filter((item) => String(item.id) !== targetId));
      setMyIncidents((prev) => prev.filter((item) => String(item.id) !== targetId));
      setPendingDelete(null);

      showToast(
        imageCleanupFailed
          ? 'Report deleted, though its stored photo could not be removed.'
          : 'Report deleted.',
        imageCleanupFailed
      );
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : 'Unable to delete this report. Please try again.',
        true
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleShare = async (incident: IncidentRecord) => {
    const payload = buildSharePayload(incident);
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({
          title: payload.title,
          text: payload.text,
          url: payload.url,
        });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(payload.fullText);
        showToast('Report details copied to clipboard');
        return;
      }
      setShareFallback(payload);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(payload.fullText);
          showToast('Report details copied to clipboard');
          return;
        }
      } catch {
        // Fall through to in-app copy modal.
      }
      setShareFallback(payload);
    }
  };

  // Initial session check loading view
  if (authBooting) {
    return (
      <div className="min-h-screen bg-[#2BC48A] text-[#0B0D0F] flex flex-col items-center justify-center p-6 text-center">
        <ShieldMark size="lg" className="mb-5 shadow-sm" />
        <h1 className="font-['Plus_Jakarta_Sans'] font-bold text-[26px] tracking-[-0.02em]">
          Citizen Report
        </h1>
        <p className="mt-1.5 text-[14px] text-[#0B0D0F]/80">
          Community Safety &amp; Live Alerts
        </p>
        <div
          role="progressbar"
          aria-label="Checking session"
          className="mt-8 w-28 h-1 rounded-full bg-[#0B0D0F]/15 overflow-hidden"
        >
          <div className="w-12 h-full rounded-full bg-[#0B0D0F] animate-pulse mx-auto" />
        </div>
      </div>
    );
  }

  // Unauthenticated flows
  if (!session || !profile) {
    if (showOnboarding) {
      return <OnboardingView onComplete={handleCompleteOnboarding} />;
    }
    return (
      <AuthView
        initialMode={authMode}
        initialError={authErrorOnBoot}
        onAuthenticated={handleAuthenticated}
        onViewOnboarding={() => setShowOnboarding(true)}
      />
    );
  }

  // Authenticated website shell
  return (
    <div className="min-h-screen bg-[#E6E9EC] text-[#0B0D0F] flex flex-col">
      <Header
        activeView={activeView}
        profile={profile}
        onNavigate={navigate}
        onOpenReportModal={() => setReportModalOpen(true)}
        onOpenPrivacyDialog={() => setPrivacyDialogOpen(true)}
        onSignOut={handleSignOut}
        isSigningOut={isSigningOut}
      />

      <main className="flex-1 w-full">
        {activeView === 'feed' && (
          <IncidentWorkspace
            mode="feed"
            currentUserId={profile.id}
            incidents={feedIncidents}
            isLoading={feedLoading}
            errorMessage={feedError}
            statusMessage={feedStatusText}
            activeCategory={feedCategory}
            onCategoryChange={setFeedCategory}
            onRefresh={() => loadFeed(true)}
            onOpenReportModal={() => setReportModalOpen(true)}
            onNavigateEmergency={() => navigate('emergency')}
            onNavigateFeed={() => navigate('feed')}
            onCopyCoordinates={handleCopyCoordinates}
            onShare={handleShare}
            onDeleteRequest={(item) => setPendingDelete(item)}
          />
        )}

        {activeView === 'my-reports' && (
          <IncidentWorkspace
            mode="my-reports"
            currentUserId={profile.id}
            incidents={myIncidents}
            isLoading={myLoading}
            errorMessage={myError}
            statusMessage="Your submitted reports"
            activeCategory={myReportsCategory}
            onCategoryChange={setMyReportsCategory}
            onRefresh={() => loadMyReports(profile.id)}
            onOpenReportModal={() => setReportModalOpen(true)}
            onNavigateEmergency={() => navigate('emergency')}
            onNavigateFeed={() => navigate('feed')}
            onCopyCoordinates={handleCopyCoordinates}
            onShare={handleShare}
            onDeleteRequest={(item) => setPendingDelete(item)}
          />
        )}

        {activeView === 'emergency' && (
          <EmergencyView
            onReturnToFeed={() => navigate('feed')}
            onCopyNumber={handleCopyEmergencyNumber}
          />
        )}
      </main>

      {/* Mobile bottom action bar (hidden on md+) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white/95 backdrop-blur-md border-t border-[#D5DBE1] px-4 h-14 flex items-center justify-around"
      >
        <button
          type="button"
          onClick={() => navigate('feed')}
          aria-current={activeView === 'feed' ? 'page' : undefined}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] cursor-pointer ${
            activeView === 'feed'
              ? 'font-semibold text-[#0B0D0F]'
              : 'font-medium text-[#525A65]'
          }`}
        >
          <Newspaper className="w-4 h-4" aria-hidden="true" />
          <span>Feed</span>
        </button>

        <button
          type="button"
          onClick={() => setReportModalOpen(true)}
          aria-label="Report an incident"
          className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#2BC48A] text-[#0B0D0F] font-bold text-[13px] cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          <span>Report</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('my-reports')}
          aria-current={activeView === 'my-reports' ? 'page' : undefined}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] cursor-pointer ${
            activeView === 'my-reports'
              ? 'font-semibold text-[#0B0D0F]'
              : 'font-medium text-[#525A65]'
          }`}
        >
          <ClipboardList className="w-4 h-4" aria-hidden="true" />
          <span>Mine</span>
        </button>
      </nav>

      {/* Modals & dialogs */}
      <ReportSubmissionModal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        onSubmitted={handleReportSubmitted}
      />

      <PrivacyLocationDialog
        open={privacyDialogOpen}
        onClose={() => setPrivacyDialogOpen(false)}
      />

      <ShareFallbackModal
        payload={shareFallback}
        onClose={() => setShareFallback(null)}
      />

      <DeleteConfirmModal
        incident={pendingDelete}
        isDeleting={isDeleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* Toast confirmation */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[80] max-w-[90vw] px-4 py-2.5 rounded-full bg-[#0B0D0F] text-white text-[13px] font-medium shadow-lg inline-flex items-center gap-2"
        >
          {toast.isError ? (
            <TriangleAlert className="w-4 h-4 text-[#FBBF24] shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#2BC48A] shrink-0" aria-hidden="true" />
          )}
          <span className="truncate">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
