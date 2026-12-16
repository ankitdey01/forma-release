"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown } from "lucide-react";

export type IrisPhoto = { src: string; alt: string };

type Props = {
  text: string;
  /** Index of the word following the circle. Defaults to the last word. */
  at?: number;
  image: IrisPhoto;
  children?: ReactNode;
  /** Scroll distance in screen heights. Zero shows the final image directly. */
  length?: number;
  ground?: string;
  ink?: string;
  weight?: number;
  className?: string;
  /** Also respect a page-level motion switch. */
  motion?: boolean;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** A circle in a line of type opens onto the photograph as the page scrolls. */
export function IrisScroll({
  text, at, image, children, length = 2, ground = "#f1efe9", ink = "#151515",
  weight = 600, className = "", motion = true,
}: Props) {
  const host = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const lines = useRef<(HTMLParagraphElement | null)[]>([]);
  const hint = useRef<HTMLParagraphElement>(null);
  const [arrived, setArrived] = useState(false);
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [failed, setFailed] = useState("");
  const words = text.trim().split(/\s+/);
  const slot = clamp(Math.trunc(at ?? words.length - 1), 0, words.length);
  const still = reduced || !motion || length <= 0;
  const showCaption = still || arrived;

  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(preference.matches);
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (still) return;
    const el = host.current!;
    const frame = frameRef.current!;
    let p = 0;
    let raf = 0;
    let then = performance.now();
    let onScreen = false;
    let landed = false;
    setArrived(false);

    // Use the native scroll position so the reveal follows both Lenis and touch.
    function wake() {
      if (raf || !onScreen) return;
      then = performance.now();
      raf = requestAnimationFrame(tick);
    }

    function tick(now: number) {
      raf = 0;
      if (!onScreen) return;
      const dt = clamp((now - then) / 1000, 0, 0.05);
      then = now;
      const b = el.getBoundingClientRect();
      const f = frame.getBoundingClientRect();
      const d = dot.current!.getBoundingClientRect();
      // The sticky frame can be smaller than innerHeight on mobile browsers.
      const w = f.width;
      const h = f.height;
      const r0 = d.width / 2;
      if (!w || !h || !r0) return;
      const target = clamp(-b.top / Math.max(1, b.height - h), 0, 1);
      const distance = Math.abs(target - p);
      p = distance > 0.5 || distance < 0.0001
        ? target
        : p + (target - p) * (1 - Math.exp(-dt * 7));
      const k = clamp(p / 0.88, 0, 1);
      const m = smooth(k);
      const x0 = d.left - f.left + r0;
      const y0 = d.top - f.top + d.height / 2;
      const x = x0 + (w / 2 - x0) * m;
      const y = y0 + (h / 2 - y0) * m;
      const rEnd = Math.hypot(w / 2, h / 2) + 2;
      const r = r0 * (rEnd / r0) ** (k * 0.75 + k * k * 0.25);
      layer.current!.style.clipPath = `circle(${r.toFixed(2)}px at ${x.toFixed(2)}px ${y.toFixed(2)}px)`;

      // Counter-zoom around the moving aperture, keeping the image in place.
      const img = photo.current!;
      img.style.transformOrigin = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      img.style.transform = `scale(${(1.28 - 0.28 * (k * 0.6 + m * 0.4)).toFixed(4)})`;
      lines.current[0]!.style.opacity = (1 - clamp((k - 0.3) / 0.4, 0, 1)).toFixed(3);
      lines.current[1]!.style.opacity = (1 - clamp((k - 0.2) / 0.35, 0, 1)).toFixed(3);
      hint.current!.style.opacity = (0.75 * (1 - clamp(p / 0.05, 0, 1))).toFixed(3);

      if (!landed && p > 0.93) {
        landed = true;
        setArrived(true);
      } else if (landed && p < 0.88) {
        landed = false;
        setArrived(false);
      }
      if (p !== target) raf = requestAnimationFrame(tick);
    }

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) el.dataset.entered = "true";
      wake();
    });
    io.observe(el);
    const resize = new ResizeObserver(wake);
    resize.observe(frame);
    resize.observe(dot.current!);
    document.fonts.ready.then(wake);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    return () => {
      onScreen = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      resize.disconnect();
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
    };
  }, [text, slot, length, still]);

  const circle = (copy: number) => (
    <span ref={copy === 0 ? dot : undefined} aria-hidden="true"
      className="inline-block size-[0.68em] rounded-full align-[-0.02em]" />
  );
  // Only the outer copy is read aloud. The inner one appears through the mask.
  const line = (copy: number) => (
    <p ref={(el) => { lines.current[copy] = el; }} aria-hidden={copy === 1}
      className="iris-line absolute inset-0 flex items-center justify-center px-[6vw] text-center"
      style={{ color: copy === 0 ? ink : "#ffffff" }}>
      <span className="max-w-[15ch] text-[clamp(2.6rem,7vw,7rem)] leading-[0.98] tracking-[-0.05em] text-balance" style={{ fontWeight: weight }}>
        {words.map((word, i) => (
          <span key={i}>
            {i === slot && <>{circle(copy)}{"\u00a0"}</>}
            <span className="inline-block py-[0.08em] [clip-path:inset(0_-0.5em)]">
              <span className="iris-rise inline-block" style={{ animationDelay: `${0.15 + i * 0.06}s` }}>
                {word}
              </span>
            </span>
            {i < words.length - 1 ? " " : null}
          </span>
        ))}
        {slot === words.length && <>{"\u00a0"}{circle(copy)}</>}
      </span>
    </p>
  );

  return (
    <section ref={host} className={`iris-scroll relative ${className}`} data-still={still}
      style={{ height: still ? "100svh" : `${(length + 1) * 100}svh`, background: ground }}>
      <div ref={frameRef} className="sticky top-0 h-svh overflow-hidden">
        {!still && line(0)}
        <div ref={layer} className="iris-open absolute inset-0"
          style={{ clipPath: still ? "none" : "circle(0px at 50% 50%)", backgroundColor: ink }}>
          <img ref={photo} src={image.src} alt={image.alt} decoding="async"
            className="absolute inset-0 size-full object-cover"
            hidden={failed === image.src} onError={() => setFailed(image.src)}
            style={still ? { transform: "none" } : undefined} />
          {!still && line(1)}
        </div>
        {!still && <p ref={hint} aria-hidden="true"
          className="iris-hint pointer-events-none absolute bottom-[5svh] left-1/2 -translate-x-1/2 flex items-center gap-2 text-[14px] font-medium"
          style={{ color: ink }}>
          Scroll <ArrowDown size={16} />
        </p>}
        <div data-arrived={showCaption} inert={!showCaption}
          className="iris-outro pointer-events-none absolute inset-0 z-10 [&_a,&_button]:pointer-events-auto">
          {children}
        </div>
        <style>{`
          .iris-line, .iris-hint { margin: 0; }
          .iris-scroll[data-entered=true][data-still=false] .iris-rise { animation: iris-up 1.1s cubic-bezier(0.22, 1, 0.36, 1) backwards; }
          .iris-scroll[data-entered=true][data-still=false] .iris-open { animation: iris-pop .9s cubic-bezier(0.22, 1, 0.36, 1) .55s backwards; }
          @keyframes iris-up { from { transform: translateY(110%); } }
          @keyframes iris-pop { from { opacity: 0; } }
          .iris-outro { opacity: 0; transition: opacity .7s cubic-bezier(.22,1,.36,1); }
          .iris-outro[data-arrived=true] { opacity: 1; }
          .iris-outro :is(h1,h2,h3,p,a,button) { transform: translateY(32px); opacity: 0; transition: transform 1.1s cubic-bezier(.22,1,.36,1), opacity .9s cubic-bezier(.22,1,.36,1); }
          .iris-outro[data-arrived=true] :is(h1,h2,h3,p,a,button) { transform: none; opacity: 1; }
          .iris-outro[data-arrived=true] p { transition-delay: .2s; }
          .iris-outro[data-arrived=true] :is(a,button) { transition-delay: .32s; }
          .iris-scroll[data-still=true] .iris-outro, .iris-scroll[data-still=true] .iris-outro * { transition: none; }
          @media (prefers-reduced-motion: reduce) { .iris-scroll .iris-rise, .iris-scroll .iris-open { animation: none !important; } .iris-outro, .iris-outro * { transition: none !important; } }
        `}</style>
      </div>
    </section>
  );
}

export default IrisScroll;
