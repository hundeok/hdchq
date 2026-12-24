"use client";

import { useEffect, useRef, useState } from "react";

interface ReactiveLogoMarkProps {
  accent?: string | null;
}

const CLICK_EFFECTS = [
  "fx-jelly",
  "fx-flip-y",
  "fx-glitch",
  "fx-prism",
  "fx-skew",
  "fx-flip-x",
  "fx-shockwave",
  "fx-swing",
  "fx-heartbeat",
  "fx-recoil",
  "fx-flicker",
  "fx-warp",
] as const;

/**
 * 3D cursor-tracking `hdc company` wordmark with 12 distinct tactile click reactions.
 * Exact original top-left position, zero layout shift, pure 60fps GPU animations.
 */
export function ReactiveLogoMark({ accent }: ReactiveLogoMarkProps) {
  const wrapRef = useRef<HTMLButtonElement | null>(null);
  const tiltRef = useRef<HTMLSpanElement | null>(null);
  const [activeFx, setActiveFx] = useState<string | null>(null);
  const [fxKey, setFxKey] = useState(0);
  const clickIdxRef = useRef(0);

  useEffect(() => {
    let targetRx = 0;
    let targetRy = 0;
    let curRx = 0;
    let curRy = 0;
    let rafId = 0;

    const onMove = (e: PointerEvent) => {
      const el = wrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth * 0.45)));
      const ny = Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight * 0.45)));
      targetRy = nx * 18;
      targetRx = -ny * 15;
    };

    const onLeave = () => {
      targetRx = 0;
      targetRy = 0;
    };

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      curRx += (targetRx - curRx) * 0.14;
      curRy += (targetRy - curRy) * 0.14;
      if (tiltRef.current) {
        tiltRef.current.style.transform = `perspective(480px) rotateX(${curRx.toFixed(2)}deg) rotateY(${curRy.toFixed(2)}deg)`;
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const handleClick = () => {
    const nextFx = CLICK_EFFECTS[clickIdxRef.current % CLICK_EFFECTS.length];
    clickIdxRef.current += 1;
    setActiveFx(nextFx);
    setFxKey((k) => k + 1);
  };

  return (
    <button
      ref={wrapRef}
      type="button"
      className={`reactive-wordmark-btn ${accent ? "is-accent" : ""}`}
      onClick={handleClick}
      aria-label="HDC Company"
      style={
        accent
          ? ({ ["--wm-accent" as string]: accent } as React.CSSProperties)
          : undefined
      }
    >
      {activeFx === "fx-shockwave" && (
        <span key={`ring-${fxKey}`} className="wm-shockwave-ring" aria-hidden="true" />
      )}
      <span ref={tiltRef} className="reactive-wordmark-tilt">
        <span
          key={fxKey}
          className={`reactive-wordmark-fx ${activeFx ?? ""}`}
          onAnimationEnd={() => setActiveFx(null)}
        >
          <img
            src="/brand/wordmark-white.svg"
            alt="HDC Company"
            className="hud-wordmark reactive-wordmark-img"
          />
        </span>
      </span>
    </button>
  );
}
