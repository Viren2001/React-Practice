import { useEffect, useEffectEvent, useRef, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";
import { DIAL } from "./landing/wordmarkGeometry";
import "../styles/ExoVaultLoader.css";

const TICKS = Array.from({ length: 48 }, (_, i) => i * 7.5);
const { outer, hole, door } = DIAL;
const VIEW_BOX = `${-outer} ${-outer} ${outer * 2} ${outer * 2}`;

/**
 * Shown on every page load. The vault dial turns as the app gets ready, then its door opens
 * and the page appears through it.
 *
 * onOpen fires when the door starts to open, so the page behind must be visible from then on.
 */
export default function ExoVaultLoader({
  isReady = false,
  authLoading = true,
  error = "",
  onRetry,
  onOpen,
  onComplete,
}) {
  const reducedMotion = useReducedMotion();
  const [isOpening, setIsOpening] = useState(false);
  const progressRef = useRef(0);
  const screenRef = useRef(null);
  const ringRef = useRef(null);
  const ticksRef = useRef(null);
  const doorRef = useRef(null);
  const handleRef = useRef(null);
  const percentRef = useRef(null);

  const handleOpen = useEffectEvent(() => onOpen?.());
  const handleComplete = useEffectEvent(() => onComplete?.());

  const target = isReady ? 100 : authLoading ? 42 : 84;

  useEffect(() => {
    if (error || isOpening) return undefined;
    let frame;
    let last = performance.now();

    const tick = (now) => {
      const seconds = Math.min(0.05, (now - last) / 1000);
      last = now;
      const gap = target - progressRef.current;
      const speed = isReady ? Math.max(gap * 7, 60) : gap * 3;
      const progress = Math.max(progressRef.current, Math.min(target, progressRef.current + speed * seconds));
      progressRef.current = progress;

      [...ticksRef.current.children].forEach((el, i) =>
        el.classList.toggle("is-on", i < (progress / 100) * TICKS.length)
      );
      handleRef.current.setAttribute("transform", `rotate(${progress * 3.6})`);
      percentRef.current.textContent = Math.round(progress);

      if (progress >= 100) setIsOpening(true);
      else frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, isReady, error, isOpening]);

  useEffect(() => {
    if (!isOpening) return undefined;
    const screen = screenRef.current;
    const ring = ringRef.current;
    handleOpen();

    if (reducedMotion) {
      doorRef.current.style.opacity = 0;
      const fade = animate(1, 0, {
        duration: 0.2,
        onUpdate: (value) => { screen.style.opacity = value; },
        onComplete: handleComplete,
      });
      return () => fade.stop();
    }

    const size = ring.clientWidth;
    const holeRadius = (size / 2) * (hole / outer);
    const maxScale = (Math.hypot(window.innerWidth, window.innerHeight) / 2 / holeRadius) * 1.05;
    const setHole = (radius) => screen.style.setProperty("--hole", `${radius}px`);
    let travel;

    setHole(holeRadius);
    const swing = animate(1, 0, {
      duration: 0.32,
      ease: [0.5, 0, 0.75, 0],
      onUpdate: (value) => { doorRef.current.style.transform = `scaleX(${value})`; },
      onComplete: () => {
        travel = animate(0, 1, {
          duration: 0.75,
          ease: [0.6, 0, 0.3, 1],
          onUpdate: (value) => {
            const scale = maxScale ** value;
            // Resizing rather than transforming keeps the dial sharp as it passes.
            ring.style.width = `${size * scale}px`;
            setHole(holeRadius * scale);
          },
          onComplete: handleComplete,
        });
      },
    });
    return () => {
      swing.stop();
      travel?.stop();
    };
  }, [isOpening, reducedMotion]);

  return (
    <div className={`vault-loader ${isOpening ? "is-opening" : ""}`} role="status" aria-label="Loading ExoVault">
      <div className="vault-loader-screen" ref={screenRef}>
        <svg className="vault-loader-ring" viewBox={VIEW_BOX} ref={ringRef} aria-hidden="true">
          <circle r={outer} className="vault-loader-body" />
          <circle r={hole} className="vault-loader-hole" />
          <g ref={ticksRef}>
            {TICKS.map((angle, i) => (
              <line
                key={angle}
                y1={-outer + 9}
                y2={-outer + (i % 4 === 0 ? 27 : 19)}
                transform={`rotate(${angle})`}
              />
            ))}
          </g>
        </svg>

        <div className="vault-loader-foot" aria-hidden="true">
          <span>ExoVault</span>
          <span className="vault-loader-percent" ref={percentRef}>0</span>
        </div>

        {error && (
          <div className="vault-loader-error" role="alert">
            <p>{error}</p>
            {onRetry && <button type="button" onClick={onRetry}>Try again</button>}
          </div>
        )}
      </div>

      <svg className="vault-loader-door" viewBox={VIEW_BOX} ref={doorRef} aria-hidden="true">
        <circle r={door} className="vault-loader-plate" />
        <g ref={handleRef}>
          {[0, 120, 240].map((angle) => (
            <g key={angle} transform={`rotate(${angle})`}>
              <line y2="-30" />
              <circle cy="-32" r="6.5" />
            </g>
          ))}
          <circle r="11" />
        </g>
      </svg>
    </div>
  );
}
