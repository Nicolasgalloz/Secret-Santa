import { useEffect, useState } from 'react';
import { DrawResults } from './components/DrawResults';
import { OrganizerSetup } from './components/OrganizerSetup';
import { RevealView, type RevealMode } from './components/RevealView';
import { TopBar } from './components/TopBar';
import type { DrawRecord, EventDetails, ExclusionPair, Participant } from './types/secretSanta';
import {
  decodeGroupToken,
  decodePersonalToken,
  generateAssignments,
  playShuffleTone,
} from './utils/secretSanta';

const STORAGE_KEY_STATE = 'amigo_invisible_organizer_v1';

interface SavedOrganizerState {
  participants: Participant[];
  exclusions: ExclusionPair[];
  event: EventDetails;
  activeDraw: DrawRecord | null;
  customBaseUrl?: string;
}

const DEFAULT_EVENT: EventDetails = {
  title: 'Navidad en familia',
  budget: '',
  date: '24 de diciembre',
  note: '',
};

function readUrlRevealMode(): RevealMode | null {
  if (typeof window === 'undefined') return null;
  const searchParams = new URLSearchParams(window.location.search);
  const hashRaw = window.location.hash.replace(/^#/, '');
  const hashParams = new URLSearchParams(hashRaw.startsWith('?') ? hashRaw.slice(1) : hashRaw);

  const singleToken = searchParams.get('s') ?? hashParams.get('s');
  if (singleToken !== null) {
    const decoded = decodePersonalToken(singleToken);
    return decoded ? { kind: 'personal', payload: decoded } : { kind: 'invalid' };
  }
  const groupToken = searchParams.get('g') ?? hashParams.get('g');
  if (groupToken !== null) {
    const decoded = decodeGroupToken(groupToken);
    return decoded ? { kind: 'group', payload: decoded } : { kind: 'invalid' };
  }
  return null;
}

function loadSavedState(): SavedOrganizerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_STATE);
    if (!raw) {
      return {
        participants: [],
        exclusions: [],
        event: DEFAULT_EVENT,
        activeDraw: null,
        customBaseUrl: '',
      };
    }
    const parsed = JSON.parse(raw) as Partial<SavedOrganizerState>;
    return {
      participants: Array.isArray(parsed.participants) ? parsed.participants : [],
      exclusions: Array.isArray(parsed.exclusions) ? parsed.exclusions : [],
      event: parsed.event ? { ...DEFAULT_EVENT, ...parsed.event } : DEFAULT_EVENT,
      activeDraw: parsed.activeDraw ?? null,
      customBaseUrl: typeof parsed.customBaseUrl === 'string' ? parsed.customBaseUrl : '',
    };
  } catch {
    return {
      participants: [],
      exclusions: [],
      event: DEFAULT_EVENT,
      activeDraw: null,
      customBaseUrl: '',
    };
  }
}

export default function App() {
  const [urlReveal, setUrlReveal] = useState<RevealMode | null>(() => readUrlRevealMode());
  const [demoPreviewOpen, setDemoPreviewOpen] = useState(false);

  const initial = loadSavedState();
  const [participants, setParticipants] = useState<Participant[]>(initial.participants);
  const [exclusions, setExclusions] = useState<ExclusionPair[]>(initial.exclusions);
  const [event, setEvent] = useState<EventDetails>(initial.event);
  const [activeDraw, setActiveDraw] = useState<DrawRecord | null>(initial.activeDraw);
  const [customBaseUrl, setCustomBaseUrl] = useState<string>(initial.customBaseUrl ?? '');
  const [drawError, setDrawError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const toSave: SavedOrganizerState = {
        participants,
        exclusions,
        event,
        activeDraw,
        customBaseUrl,
      };
      localStorage.setItem(STORAGE_KEY_STATE, JSON.stringify(toSave));
    } catch {
      // Ignore storage quota errors
    }
  }, [participants, exclusions, event, activeDraw, customBaseUrl]);

  useEffect(() => {
    function handleNavigationChange() {
      setUrlReveal(readUrlRevealMode());
    }
    window.addEventListener('popstate', handleNavigationChange);
    window.addEventListener('hashchange', handleNavigationChange);
    return () => {
      window.removeEventListener('popstate', handleNavigationChange);
      window.removeEventListener('hashchange', handleNavigationChange);
    };
  }, []);

  function clearUrlToHome() {
    if (window.location.search || window.location.hash) {
      window.history.pushState({}, '', window.location.pathname);
    }
    setUrlReveal(null);
    setDemoPreviewOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleRunDraw() {
    setDrawError(null);
    const result = generateAssignments(participants, exclusions, event);
    if (result.error || !result.draw) {
      setDrawError(result.error ?? 'No se pudo realizar el sorteo.');
      return;
    }
    playShuffleTone();
    setActiveDraw(result.draw);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleToggleSent(giverId: string, forcedSent?: boolean) {
    setActiveDraw((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        assignments: prev.assignments.map((a) =>
          a.giverId === giverId
            ? { ...a, sent: forcedSent !== undefined ? forcedSent : !a.sent }
            : a
        ),
      };
    });
  }

  function handleTopBarPrimaryAction() {
    if (urlReveal || demoPreviewOpen) {
      clearUrlToHome();
      return;
    }
    if (activeDraw) {
      setActiveDraw(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (participants.length >= 3) {
      handleRunDraw();
    } else {
      const input = document.getElementById('participant-name');
      input?.focus();
      input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setDrawError('Sumá al menos 3 nombres para poder hacer el sorteo.');
    }
  }

  const isRevealMode = urlReveal !== null || demoPreviewOpen;

  const demoMode: RevealMode = {
    kind: 'personal',
    isDemo: true,
    payload: {
      g: 'Sofía',
      r: 'Mateo',
      t: event.title.trim() || 'Navidad en familia',
      b: event.budget.trim() || '$20.000',
      d: event.date.trim() || '24 de diciembre',
      n: event.note.trim() || 'Traer el regalo envuelto con una pista.',
    },
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9F7] text-[#13221B]">
      <TopBar
        hasDraw={activeDraw !== null}
        isRevealMode={isRevealMode}
        onGoHome={clearUrlToHome}
        onPreviewDemo={() => {
          setDemoPreviewOpen(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onPrimaryAction={handleTopBarPrimaryAction}
      />

      <main className="flex-1">
        {urlReveal !== null ? (
          <RevealView mode={urlReveal} onCreateOwn={clearUrlToHome} />
        ) : demoPreviewOpen ? (
          <RevealView
            mode={demoMode}
            onCreateOwn={clearUrlToHome}
            onExitDemo={() => setDemoPreviewOpen(false)}
          />
        ) : activeDraw ? (
          <DrawResults
            draw={activeDraw}
            customBaseUrl={customBaseUrl}
            onCustomBaseUrlChange={setCustomBaseUrl}
            onToggleSent={handleToggleSent}
            onReshuffle={handleRunDraw}
            onEditList={() => {
              setActiveDraw(null);
              setDrawError(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onPreviewDemo={() => {
              setDemoPreviewOpen(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : (
          <OrganizerSetup
            participants={participants}
            exclusions={exclusions}
            event={event}
            errorMessage={drawError}
            onParticipantsChange={(next) => {
              setParticipants(next);
              if (drawError) setDrawError(null);
            }}
            onExclusionsChange={(next) => {
              setExclusions(next);
              if (drawError) setDrawError(null);
            }}
            onEventChange={setEvent}
            onRunDraw={handleRunDraw}
            onPreviewDemo={() => {
              setDemoPreviewOpen(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
      </main>

      <footer className="border-t border-[#E3E7E3] py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-[#7A8C82] sm:flex-row sm:px-6 lg:px-8">
          <span>Amigo Invisible · Sorteos privados de Navidad</span>
          <span>Los enlaces funcionan directo en cualquier celular sin registro</span>
        </div>
      </footer>
    </div>
  );
}
