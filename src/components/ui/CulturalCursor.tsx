import { useEffect, useRef, useState } from 'react';

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], label, summary, .cursor-pointer, [data-cursor="pointer"]';
const TEXT_INPUT_SELECTOR =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="button"]):not([type="submit"]), textarea, select, [contenteditable="true"]';

/**
 * Sri Lankan cultural custom mouse pointer:
 * - Sculpted antique gold lotus-finial (Nelum / Liya-Patha) pointer with exact (0,0) tip hotspot.
 * - Delicate 4-petal lotus halo that expands & rotates softly over interactive elements.
 * - Zero tail, zero canvas overhead, pure GPU-composited transform.
 */
export function CulturalCursor() {
  const [enabled, setEnabled] = useState(false);
  const pointerRef = useRef<HTMLDivElement | null>(null);
  const haloRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(pointer: fine) and (hover: hover)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const sync = () => {
      setEnabled(finePointer.matches && !reducedMotion.matches);
    };
    sync();
    finePointer.addEventListener('change', sync);
    reducedMotion.addEventListener('change', sync);
    return () => {
      finePointer.removeEventListener('change', sync);
      reducedMotion.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const pointerEl = pointerRef.current;
    const haloEl = haloRef.current;
    if (!pointerEl || !haloEl) return;

    document.body.classList.add('cultural-cursor-active');

    let lastX = -100;
    let lastY = -100;
    let isVisible = false;
    let isHovering = false;
    let isPressed = false;
    let overInput = false;

    const applyPointerVisual = () => {
      const show = isVisible && !overInput;
      pointerEl.style.opacity = show ? '1' : '0';
      haloEl.style.opacity = show ? (isHovering ? '0.95' : '0.45') : '0';
      const scale = isPressed ? 0.86 : isHovering ? 1.08 : 1;
      pointerEl.style.transform = `translate3d(${lastX}px, ${lastY}px, 0) scale(${scale})`;

      const haloScale = isPressed ? 0.72 : isHovering ? 1.48 : 0.92;
      const haloRot = isHovering ? 45 : 0;
      haloEl.style.transform = `translate3d(${lastX - 18}px, ${lastY - 18}px, 0) scale(${haloScale}) rotate(${haloRot}deg)`;
    };

    const updateTargetState = (target: EventTarget | null) => {
      const el = target instanceof Element ? target : null;
      overInput = Boolean(el?.closest(TEXT_INPUT_SELECTOR));
      isHovering = !overInput && Boolean(el?.closest(INTERACTIVE_SELECTOR));
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      lastX = e.clientX;
      lastY = e.clientY;
      isVisible = true;
      updateTargetState(e.target);
      applyPointerVisual();
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      isPressed = true;
      updateTargetState(e.target);
      applyPointerVisual();
    };

    const onMouseUp = () => {
      isPressed = false;
      applyPointerVisual();
    };

    const onMouseLeave = () => {
      isVisible = false;
      applyPointerVisual();
    };

    const onMouseEnter = () => {
      isVisible = true;
      applyPointerVisual();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('mousedown', onMouseDown, { passive: true });
    window.addEventListener('mouseup', onMouseUp, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    document.addEventListener('mouseenter', onMouseEnter);

    return () => {
      document.body.classList.remove('cultural-cursor-active');
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('mouseenter', onMouseEnter);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      {/* Delicate 4-petal Sri Lankan lotus halo around pointer */}
      <div
        ref={haloRef}
        aria-hidden="true"
        style={{
          opacity: 0,
          transformOrigin: 'center center',
          transition: 'opacity 180ms ease, transform 240ms cubic-bezier(0.22, 1, 0.36, 1)',
          willChange: 'transform, opacity'
        }}
        className="pointer-events-none fixed left-0 top-0 z-[9998] h-9 w-9"
      >
        <svg viewBox="0 0 36 36" className="h-full w-full drop-shadow-[0_0_6px_rgba(197,160,71,0.35)]">
          <circle
            cx="18"
            cy="18"
            r="10.5"
            fill="none"
            stroke="#C5A047"
            strokeOpacity="0.6"
            strokeWidth="0.9"
            strokeDasharray="2 3"
          />
          <path
            d="M18 3.5 C19.8 6.8, 19.8 8.8, 18 10.5 C16.2 8.8, 16.2 6.8, 18 3.5 Z"
            fill="#E4CC7F"
            fillOpacity="0.72"
            stroke="#0A0606"
            strokeOpacity="0.45"
            strokeWidth="0.5"
          />
          <path
            d="M18 32.5 C19.8 29.2, 19.8 27.2, 18 25.5 C16.2 27.2, 16.2 29.2, 18 32.5 Z"
            fill="#E4CC7F"
            fillOpacity="0.72"
            stroke="#0A0606"
            strokeOpacity="0.45"
            strokeWidth="0.5"
          />
          <path
            d="M3.5 18 C6.8 16.2, 8.8 16.2, 10.5 18 C8.8 19.8, 6.8 19.8, 3.5 18 Z"
            fill="#E4CC7F"
            fillOpacity="0.72"
            stroke="#0A0606"
            strokeOpacity="0.45"
            strokeWidth="0.5"
          />
          <path
            d="M32.5 18 C29.2 16.2, 27.2 16.2, 25.5 18 C27.2 19.8, 29.2 19.8, 32.5 18 Z"
            fill="#E4CC7F"
            fillOpacity="0.72"
            stroke="#0A0606"
            strokeOpacity="0.45"
            strokeWidth="0.5"
          />
        </svg>
      </div>

      {/* Antique Gold Lotus-Finial (Liya-Patha) Pointer — exact tip at (0,0) */}
      <div
        ref={pointerRef}
        aria-hidden="true"
        style={{
          opacity: 0,
          transformOrigin: '0 0',
          transition: 'opacity 140ms ease',
          willChange: 'transform, opacity'
        }}
        className="pointer-events-none fixed left-0 top-0 z-[9999] h-8 w-8 drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]"
      >
        <svg viewBox="0 0 32 32" width="32" height="32" fill="none">
          <defs>
            <linearGradient id="slGoldFinial" x1="0" y1="0" x2="22" y2="24" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF0B8" />
              <stop offset="48%" stopColor="#C5A047" />
              <stop offset="100%" stopColor="#7A5A16" />
            </linearGradient>
          </defs>
          {/* Sculpted Liya-Patha / Nelum lotus spearhead tip exactly at (0.6, 0.6) */}
          <path
            d="M1 1 C5.5 1.8, 16.5 6.8, 22.8 11.4 C18.2 12.1, 14.8 13.7, 13.7 13.7 C13.7 14.8, 12.1 18.2, 11.4 22.8 C6.8 16.5, 1.8 5.5, 1 1 Z"
            fill="url(#slGoldFinial)"
            stroke="#0A0606"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          {/* Inner lotus spine vein */}
          <path
            d="M2.6 2.6 L13.1 13.1"
            stroke="#FFF4CC"
            strokeOpacity="0.8"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
          {/* Tiny Sinhala Bindu jewel dot at finial heart */}
          <circle cx="9.6" cy="9.6" r="1.55" fill="#0A0606" />
          <circle cx="9.6" cy="9.6" r="0.8" fill="#F2D88B" />
        </svg>
      </div>
    </>
  );
}
