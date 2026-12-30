import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode
} from 'react';
import { useNavigate } from 'react-router-dom';

export type NewspaperEdition = 'night' | 'day';
export type PressDirection = 'forward' | 'backward';

export const PRESS_EXIT_MS = 260;
export const PRESS_ENTER_MS = 480;

export interface DockState {
  pageLabel: string;
  statusText: string;
  progress: number; // 0 to 1
  activePlateKey: string;
  pressCopiesPerHour: number | 'slowing' | null;
}

export interface PressNavMeta {
  title?: string;
  pageLabel?: string;
  plateColor?: string;
  direction?: PressDirection;
  saveBlogScroll?: boolean;
  restoreBlogScroll?: boolean;
}

export interface PressTransitionState {
  phase: 'idle' | 'exiting' | 'entering';
  direction: PressDirection;
  token: number;
}

interface NewspaperContextValue {
  edition: NewspaperEdition;
  toggleEdition: () => void;
  motionEnabled: boolean;
  toggleMotion: () => void;
  pressIntroActive: boolean;
  hasPlayedIntro: boolean;
  triggerPressIntro: (force?: boolean) => void;
  finishPressIntro: () => void;
  contentsOpen: boolean;
  setContentsOpen: (open: boolean) => void;
  setDockState: (next: Partial<DockState>) => void;
  pressTransition: PressTransitionState;
  navigateWithPress: (to: string, meta?: PressNavMeta) => void;
  returnToBlogList: () => void;
  consumeSavedBlogScroll: () => number | null;
}

const EDITION_STORAGE_KEY = 'ucsc_blog_edition';
const MOTION_STORAGE_KEY = 'ucsc_blog_motion';

const DEFAULT_DOCK: DockState = {
  pageLabel: 'Page 1 · Fold',
  statusText: 'Above the fold',
  progress: 0,
  activePlateKey: 'front',
  pressCopiesPerHour: null
};

/* ── External store for 60fps dock updates without re-rendering pages ───── */
let dockSnapshot: DockState = DEFAULT_DOCK;
const dockListeners = new Set<() => void>();

function emitDock() {
  dockListeners.forEach((listener) => listener());
}

function subscribeDock(listener: () => void) {
  dockListeners.add(listener);
  return () => {
    dockListeners.delete(listener);
  };
}

function getDockSnapshot(): DockState {
  return dockSnapshot;
}

function updateDockStore(next: Partial<DockState>) {
  let changed = false;
  const keys = Object.keys(next) as (keyof DockState)[];
  for (const k of keys) {
    if (next[k] !== dockSnapshot[k]) {
      changed = true;
      break;
    }
  }
  if (!changed) return;
  dockSnapshot = { ...dockSnapshot, ...next };
  emitDock();
}

export function useDockState(): DockState {
  return useSyncExternalStore(subscribeDock, getDockSnapshot, getDockSnapshot);
}

/* ── Zero-re-render DOM registry so intro drives real page on one clock ─── */
let registeredLiveSheet: HTMLDivElement | null = null;
let registeredTopNav: HTMLElement | null = null;

export function registerLiveSheet(el: HTMLDivElement | null) {
  registeredLiveSheet = el;
}

export function getLiveSheet(): HTMLDivElement | null {
  return registeredLiveSheet;
}

export function registerTopNav(el: HTMLElement | null) {
  registeredTopNav = el;
}

export function getTopNav(): HTMLElement | null {
  return registeredTopNav;
}

const NewspaperContext = createContext<NewspaperContextValue>({
  edition: 'night',
  toggleEdition: () => {},
  motionEnabled: true,
  toggleMotion: () => {},
  pressIntroActive: false,
  hasPlayedIntro: false,
  triggerPressIntro: () => {},
  finishPressIntro: () => {},
  contentsOpen: false,
  setContentsOpen: () => {},
  setDockState: () => {},
  pressTransition: { phase: 'idle', direction: 'forward', token: 0 },
  navigateWithPress: () => {},
  returnToBlogList: () => {},
  consumeSavedBlogScroll: () => null
});

function readInitialMotion(): boolean {
  try {
    const saved = window.localStorage.getItem(MOTION_STORAGE_KEY);
    if (saved === 'off') return false;
    if (saved === 'on') return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return true;
  }
}

export function NewspaperProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();

  const [edition, setEdition] = useState<NewspaperEdition>(() => {
    try {
      const saved = window.localStorage.getItem(EDITION_STORAGE_KEY);
      return saved === 'day' ? 'day' : 'night';
    } catch {
      return 'night';
    }
  });

  const [motionEnabled, setMotionEnabled] = useState<boolean>(readInitialMotion);

  // Start intro synchronously on initial /blog load or F5 refresh for zero initial flash
  const [pressIntroActive, setPressIntroActive] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      (window.location.pathname === '/blog' || window.location.pathname === '/blog/') &&
      readInitialMotion()
  );
  const [hasPlayedIntro, setHasPlayedIntro] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      (window.location.pathname === '/blog' || window.location.pathname === '/blog/') &&
      readInitialMotion()
  );
  const [contentsOpen, setContentsOpen] = useState(false);
  const [pressTransition, setPressTransition] = useState<PressTransitionState>({
    phase: 'idle',
    direction: 'forward',
    token: 0
  });

  const savedBlogScrollRef = useRef<number | null>(null);
  const transitionTokenRef = useRef(0);
  const navTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      navTimersRef.current.forEach((id) => window.clearTimeout(id));
      navTimersRef.current = [];
    };
  }, []);

  const toggleEdition = useCallback(() => {
    setEdition((prev) => {
      const next: NewspaperEdition = prev === 'night' ? 'day' : 'night';
      try {
        window.localStorage.setItem(EDITION_STORAGE_KEY, next);
      } catch {
        // Ignore storage error
      }
      return next;
    });
  }, []);

  const toggleMotion = useCallback(() => {
    setMotionEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(MOTION_STORAGE_KEY, next ? 'on' : 'off');
      } catch {
        // Ignore storage error
      }
      if (!next) {
        setPressIntroActive(false);
      }
      return next;
    });
  }, []);

  const triggerPressIntro = useCallback(
    (force = false) => {
      if (!force && (hasPlayedIntro || !motionEnabled)) return;
      if (force && !motionEnabled) {
        setMotionEnabled(true);
      }
      setContentsOpen(false);
      setPressIntroActive(true);
      setHasPlayedIntro(true);
    },
    [hasPlayedIntro, motionEnabled]
  );

  const finishPressIntro = useCallback(() => {
    setPressIntroActive(false);
    setHasPlayedIntro(true);
    updateDockStore({ pressCopiesPerHour: null });
  }, []);

  const setDockState = useCallback((next: Partial<DockState>) => {
    updateDockStore(next);
  }, []);

  const consumeSavedBlogScroll = useCallback(() => {
    return savedBlogScrollRef.current;
  }, []);

  const navigateWithPress = useCallback(
    (to: string, meta?: PressNavMeta) => {
      setContentsOpen(false);
      const direction: PressDirection = meta?.direction ?? 'forward';
      const restoreBlogScroll = Boolean(meta?.restoreBlogScroll);

      if (meta?.saveBlogScroll) {
        savedBlogScrollRef.current = window.scrollY;
      }

      if (!motionEnabled) {
        navigate(to, {
          state: { restoreBlogScroll, fromNewspaper: true }
        });
        if (!restoreBlogScroll) {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
        return;
      }

      navTimersRef.current.forEach((id) => window.clearTimeout(id));
      navTimersRef.current = [];

      const exitToken = ++transitionTokenRef.current;
      setPressTransition({ phase: 'exiting', direction, token: exitToken });

      const t1 = window.setTimeout(() => {
        navigate(to, {
          state: { pressArrival: direction, restoreBlogScroll, fromNewspaper: true }
        });
        if (!restoreBlogScroll) {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }

        const enterToken = ++transitionTokenRef.current;
        setPressTransition({ phase: 'entering', direction, token: enterToken });

        const t2 = window.setTimeout(() => {
          setPressTransition((prev) =>
            prev.token === enterToken ? { phase: 'idle', direction, token: enterToken } : prev
          );
        }, PRESS_ENTER_MS + 40);
        navTimersRef.current.push(t2);
      }, PRESS_EXIT_MS);

      navTimersRef.current.push(t1);
    },
    [motionEnabled, navigate]
  );

  const returnToBlogList = useCallback(() => {
    navigateWithPress('/blog', {
      direction: 'backward',
      restoreBlogScroll: true,
      title: 'The UCSC Blog',
      pageLabel: 'Page 1 · Latest Dispatches',
      plateColor: '#E8E3D5'
    });
  }, [navigateWithPress]);

  const value = useMemo<NewspaperContextValue>(
    () => ({
      edition,
      toggleEdition,
      motionEnabled,
      toggleMotion,
      pressIntroActive,
      hasPlayedIntro,
      triggerPressIntro,
      finishPressIntro,
      contentsOpen,
      setContentsOpen,
      setDockState,
      pressTransition,
      navigateWithPress,
      returnToBlogList,
      consumeSavedBlogScroll
    }),
    [
      edition,
      toggleEdition,
      motionEnabled,
      toggleMotion,
      pressIntroActive,
      hasPlayedIntro,
      triggerPressIntro,
      finishPressIntro,
      contentsOpen,
      setDockState,
      pressTransition,
      navigateWithPress,
      returnToBlogList,
      consumeSavedBlogScroll
    ]
  );

  return (
    <NewspaperContext.Provider value={value}>
      {children}
    </NewspaperContext.Provider>
  );
}

export function useNewspaper() {
  return useContext(NewspaperContext);
}
