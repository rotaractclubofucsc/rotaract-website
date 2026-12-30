import { useEffect, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import {
  PRESS_ENTER_MS,
  PRESS_EXIT_MS,
  registerLiveSheet,
  useNewspaper
} from './NewspaperContext';

interface PressStageProps {
  mode: 'front' | 'article';
  children: ReactNode;
  pullElementRef?: RefObject<HTMLDivElement>;
}

function clearStageStyles(el: HTMLDivElement | null) {
  if (!el) return;
  el.style.transform = '';
  el.style.filter = '';
  el.style.opacity = '';
  el.style.willChange = '';
  el.style.transformOrigin = '';
}

/**
 * Live-DOM stage for the broadsheet paper itself.
 * Registers the element so PrintingPressIntro can drive its landing on the exact
 * same requestAnimationFrame clock (zero handoff jolt or flicker), and handles
 * smooth forward/backward press page transitions between front page and articles.
 */
export function PressStage({ mode: _mode, children, pullElementRef }: PressStageProps) {
  const { motionEnabled, pressIntroActive, pressTransition } = useNewspaper();

  const stageRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const lastHandledTokenRef = useRef<number>(-1);

  const stopAnim = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  // Register live sheet node so PrintingPressIntro animates it directly
  useLayoutEffect(() => {
    const el = stageRef.current;
    registerLiveSheet(el);
    return () => {
      stopAnim();
      registerLiveSheet(null);
    };
  }, []);

  // Reset immediately if motion is turned off while idle
  useEffect(() => {
    if (!motionEnabled && !pressIntroActive) {
      stopAnim();
      clearStageStyles(stageRef.current);
    }
  }, [motionEnabled, pressIntroActive]);

  // Exit / Enter live-DOM press transition (skipped while intro clock owns the sheet)
  useLayoutEffect(() => {
    if (!motionEnabled || pressIntroActive) return;

    const el = stageRef.current;
    if (!el) return;

    if (pressTransition.phase === 'idle') {
      if (lastHandledTokenRef.current !== pressTransition.token) {
        lastHandledTokenRef.current = pressTransition.token;
        stopAnim();
        clearStageStyles(el);
      }
      return;
    }

    if (lastHandledTokenRef.current === pressTransition.token) return;
    lastHandledTokenRef.current = pressTransition.token;

    stopAnim();
    const isForward = pressTransition.direction === 'forward';
    const start = performance.now();
    el.style.willChange = 'transform, opacity, filter';
    el.style.transformOrigin = isForward ? '50% 0%' : '50% 100%';

    if (pressTransition.phase === 'exiting') {
      const targetY = isForward ? -300 : 300;
      const tickExit = (now: number) => {
        const u = Math.min(1, (now - start) / PRESS_EXIT_MS);
        const eased = Math.pow(u, 2.8);
        const y = targetY * eased;
        const scale = 1 - 0.032 * eased;
        const opacity = 1 - 0.9 * Math.pow(u, 1.8);
        const blur = 3.2 * eased;

        el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.filter = blur > 0.08 ? `blur(${blur.toFixed(2)}px)` : '';

        if (u < 1) {
          rafRef.current = requestAnimationFrame(tickExit);
        } else {
          rafRef.current = null;
        }
      };

      rafRef.current = requestAnimationFrame(tickExit);
      return;
    }

    // Entering: snap before first paint, then brake smoothly to exact rest frame
    const startY = isForward ? 360 : -340;
    el.style.transform = `translate3d(0, ${startY}px, 0) scale(0.968)`;
    el.style.opacity = '0.24';
    el.style.filter = 'blur(3.4px)';

    const tickEnter = (now: number) => {
      const u = Math.min(1, (now - start) / PRESS_ENTER_MS);
      const rem = Math.pow(1 - u, 3.5); // zero velocity & acceleration at landing
      const y = startY * rem;
      const scale = 1 - 0.032 * rem;
      const opacity = Math.min(1, 0.24 + 0.76 * Math.min(1, u / 0.35));
      const blur = u < 0.72 ? 3.4 * Math.pow(1 - u / 0.72, 2.1) : 0;

      el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      el.style.opacity = opacity.toFixed(3);
      el.style.filter = blur > 0.08 ? `blur(${blur.toFixed(2)}px)` : '';

      if (u < 1) {
        rafRef.current = requestAnimationFrame(tickEnter);
      } else {
        rafRef.current = null;
        clearStageStyles(el);
      }
    };

    rafRef.current = requestAnimationFrame(tickEnter);
  }, [motionEnabled, pressIntroActive, pressTransition]);

  return (
    <div ref={stageRef} className="relative">
      <div ref={pullElementRef} className="relative">
        {children}
      </div>
    </div>
  );
}
