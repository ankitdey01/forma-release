"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { GlassButton } from "@/components/ui/glass-button";

const useIsoLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

export interface CoverflowSlide {
  src: string;
  alt: string;
  title?: string;
  subtitle?: string;
  meta?: { label: string; value: string }[];
}

export interface CoverflowCarouselProps {
  slides: CoverflowSlide[];
  /** Tilt in degrees, depth and gap in card widths. */
  rotate?: number;
  depth?: number;
  perspective?: number;
  falloff?: number;
  fade?: number;
  cardWidth?: string;
  gap?: number;
  loop?: boolean;
  showCaption?: boolean;
  showPagination?: boolean;
  showNavigation?: boolean;
  label?: string;
  className?: string;
  cardClassName?: string;
  motion?: boolean;
  /** Add a focusable action below the current caption. */
  renderAction?: (index: number) => React.ReactNode;
  /** Optional shortcut for a tap or Enter on the centered slide. */
  onActivate?: (index: number) => void;
}

export function CoverflowCarousel({
  slides, rotate = 44, depth = 0.6, perspective = 3, falloff = 0.56,
  fade = 0.1, cardWidth = "clamp(148px, 22vw, 260px)", gap = 0.05,
  loop = true, showCaption = false, showPagination = false,
  showNavigation = false, label = "Cover carousel", className, cardClassName,
  motion = true, renderAction, onActivate,
}: CoverflowCarouselProps) {
  const count = slides.length;
  const wrap = loop && count > 2;
  const frameRef = React.useRef<HTMLDivElement>(null);
  const cardRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  // pos is fractional while dragging. Step from target so rapid keypresses queue.
  const posRef = React.useRef(0);
  const targetRef = React.useRef(0);
  const widthRef = React.useRef(0);
  const rafRef = React.useRef<number | null>(null);
  const dragRef = React.useRef<{
    id: number; x: number; y: number; pos: number; v: number; t: number;
    slide?: string; moved: boolean;
  } | null>(null);
  const [selected, setSelected] = React.useState(0);
  const indexAt = React.useCallback(
    (pos: number) => count ? ((Math.round(pos) % count) + count) % count : 0,
    [count],
  );

  // Paint fractional positions without rerendering the entire deck every frame.
  const paint = React.useCallback(() => {
    const width = widthRef.current;
    if (!width || !count) return;
    const pitch = width * (1 + gap);
    const pos = posRef.current;
    cardRefs.current.forEach((card, index) => {
      if (!card) return;
      let offset = index - pos;
      if (wrap) {
        offset = ((offset % count) + count) % count;
        if (offset > count / 2) offset -= count;
      }
      const distance = Math.abs(offset);
      const ramp = Math.pow(distance, falloff);
      const tilt = Math.min(rotate * ramp, 82) * Math.sign(offset);
      card.style.transform =
        `translateX(calc(-50% + ${offset * pitch}px)) ` +
        `translateZ(${-depth * width * ramp}px) rotateY(${-tilt}deg)`;
      // Fade out where a card crosses from one end of the ring to the other.
      const edge = wrap ? Math.min(1, Math.max(0, count / 2 - distance)) : 1;
      const opacity = Math.max(0, 1 - fade * distance) * edge;
      card.style.opacity = String(opacity);
      card.style.pointerEvents = opacity ? "auto" : "none";
      card.style.zIndex = String(100 - Math.round(distance));
    });
  }, [count, depth, fade, falloff, gap, wrap, rotate]);

  const stop = React.useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
  }, []);

  const settle = React.useCallback((target: number) => {
    stop();
    targetRef.current = target;
    setSelected(indexAt(target));
    if (!motion || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      posRef.current = target;
      paint();
      return;
    }
    let then = performance.now();
    const step = (now: number) => {
      const remaining = target - posRef.current;
      if (Math.abs(remaining) < 0.0004) {
        posRef.current = target;
        paint();
        rafRef.current = null;
        return;
      }
      // Match the exponential settle at any display refresh rate.
      posRef.current += remaining * (1 - Math.exp(-Math.max(0, now - then) / 92));
      then = now;
      paint();
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }, [indexAt, motion, paint, stop]);

  const clamp = (pos: number) => wrap ? pos : Math.max(0, Math.min(count - 1, pos));
  function goTo(index: number) {
    const target = wrap
      ? index + Math.round((targetRef.current - index) / count) * count
      : index;
    settle(clamp(target));
  }
  function nudge(by: number) {
    const next = Math.round(targetRef.current) + by;
    settle(loop && !wrap ? indexAt(next) : clamp(next));
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    stop();
    event.currentTarget.setPointerCapture(event.pointerId);
    const slide = (event.target as Element).closest<HTMLElement>("[data-slide]")?.dataset.slide;
    dragRef.current = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      pos: posRef.current, v: 0, t: performance.now(), slide, moved: false,
    };
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const pitch = widthRef.current * (1 + gap);
    if (!drag || drag.id !== event.pointerId || !pitch) return;
    const dx = event.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 6) return;
    drag.moved = true;
    const now = performance.now();
    const previous = posRef.current;
    posRef.current = clamp(drag.pos - dx / pitch);
    drag.v = ((posRef.current - previous) / Math.max(now - drag.t, 1)) * 1000;
    drag.t = now;
    const index = indexAt(posRef.current);
    if (index !== selected) setSelected(index);
    paint();
  }

  function endDrag(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    dragRef.current = null;
    const released = event.type === "pointerup";
    if (!drag.moved) {
      if (released && Math.abs(event.clientY - drag.y) < 8 && drag.slide !== undefined) {
        const index = Number(drag.slide);
        if (index === selected) onActivate?.(index);
        goTo(index);
      } else settle(targetRef.current);
      return;
    }
    // A flick can carry two more cards. A held drag stops at the nearest one.
    const carried = released && motion && performance.now() - drag.t < 90
      ? Math.max(-2, Math.min(2, drag.v * 0.18)) : 0;
    settle(clamp(Math.round(posRef.current + carried)));
  }

  useIsoLayoutEffect(() => {
    const frame = frameRef.current;
    const card = cardRefs.current[0];
    if (!frame || !card) return;
    const measure = () => {
      widthRef.current = card.offsetWidth;
      paint();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(card);
    return () => observer.disconnect();
  }, [paint]);

  useIsoLayoutEffect(() => {
    const index = indexAt(targetRef.current);
    targetRef.current = posRef.current = index;
    setSelected(index);
    paint();
    return stop;
  }, [indexAt, motion, paint, stop]);

  if (!count) return null;
  const active = slides[selected];
  return (
    <div className={cn("w-full isolate", className)}
      style={{ ["--cf-card" as string]: cardWidth }}
      role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="relative">
        <div ref={frameRef} tabIndex={0} data-coverflow-frame=""
          role="group" aria-label={active?.title || label}
          onPointerDown={onPointerDown} onPointerMove={onPointerMove}
          onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              nudge(event.key === "ArrowLeft" ? -1 : 1);
            } else if (event.key === "Enter" && !event.repeat) onActivate?.(selected);
          }}
          className="cursor-grab overflow-hidden py-10 active:cursor-grabbing"
          style={{ perspective: `calc(var(--cf-card) * ${perspective})`, touchAction: "pan-y pinch-zoom" }}>
          {/* Keep the front plane from intercepting taps on the recessed cards. */}
          <div className="relative select-none pointer-events-none" style={{ height: "var(--cf-card)", transformStyle: "preserve-3d" }}>
            {slides.map((slide, index) => (
              <div key={index} data-slide={index} aria-current={index === selected} ref={(node) => { cardRefs.current[index] = node; }}
                role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${count}`}
                className={cn("absolute left-1/2 top-0 aspect-square overflow-hidden rounded-2xl bg-muted shadow-xl will-change-transform", cardClassName)}
                style={{ width: "var(--cf-card)" }}>
                <img src={slide.src} alt={slide.alt} draggable={false} decoding="async"
                  className="block h-full w-full select-none object-cover" />
              </div>
            ))}
          </div>
        </div>
        {showNavigation && count > 1 && ([-1, 1] as const).map((by) => (
          <GlassButton key={by} size="icon" aria-label={by < 0 ? "Previous slide" : "Next slide"}
            disabled={!loop && (by < 0 ? selected === 0 : selected === count - 1)}
            onClick={() => nudge(by)} data-coverflow-nav={by}
            className={cn("absolute top-1/2 z-[200] -translate-y-1/2", by < 0 ? "left-3" : "right-3")}>
            {by < 0 ? <ChevronLeft size={22} /> : <ChevronRight size={22} />}
          </GlassButton>
        ))}
      </div>
      {showCaption && active?.title && (
        <div aria-live="polite" aria-atomic="true" data-coverflow-caption=""
          className="mt-2 flex flex-col items-center px-6 text-center">
          <p className="text-[15px] font-semibold tracking-tight text-foreground">{active.title}</p>
          {active.subtitle && <p className="mt-1 text-[13px] text-muted-foreground">{active.subtitle}</p>}
          {!!active.meta?.length && (
            <dl className="mt-10 w-full max-w-[230px] text-[12px]">
              {active.meta.map((row) => (
                <div key={row.label} className="flex justify-between py-[5px]">
                  <dt className="text-muted-foreground">{row.label}</dt>
                  <dd className="font-medium text-foreground">{row.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
      {active && renderAction?.(selected)}
      {showPagination && count > 1 && (
        <div className="mt-6 flex items-center justify-center">
          {slides.map((_, index) => (
            <button key={index} type="button" aria-label={`Go to slide ${index + 1}`}
              aria-current={index === selected} onClick={() => goTo(index)} className="grid size-8 place-items-center">
              <span className={cn("size-2 rounded-full bg-foreground transition-opacity", index === selected ? "opacity-100" : "opacity-30")} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
