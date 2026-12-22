"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Endless carousel on top of native scrolling, so swipe and trackpad work as usual.
 *
 * `children` must be three identical sets of `count` cards. The middle set is home:
 * whenever scrolling settles on a card in an outer set, the track jumps by exactly
 * one set to the same card in the middle, which looks like no movement at all.
 */
export default function Carousel({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  /** Card a button press is scrolling to, so quick presses add up. */
  const targetRef = useRef<number | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let timer = 0;
    let index = count;

    const goTo = (next: number) => {
      index = next;
      track.scrollTo({ left: cardLeft(track, count, next), behavior: "instant" });
    };
    const settle = () => {
      const now = currentCard(track, count);
      // Still on the way to the card a button asked for.
      if (targetRef.current !== null && targetRef.current !== now) return;
      targetRef.current = null;
      const home = count + (now % count);
      if (now !== home) goTo(home);
      else index = now;
    };
    const hasScrollEnd = "onscrollend" in window;
    const onScroll = () => {
      const now = currentCard(track, count);
      setActive(now % count);
      // A long run of flicks can reach the end before scrolling ever settles.
      const end = track.scrollWidth - track.clientWidth;
      if (track.scrollLeft < 1 || track.scrollLeft > end - 1) settle();
      if (hasScrollEnd) return;
      clearTimeout(timer);
      timer = window.setTimeout(settle, 150);
    };

    // The visitor took over, so forget where the buttons were heading.
    const release = () => {
      targetRef.current = null;
    };

    // Runs once straight away, which moves the track to the middle set.
    const observer = new ResizeObserver(() => {
      release();
      goTo(index);
    });
    observer.observe(track);
    track.addEventListener("scroll", onScroll, { passive: true });
    track.addEventListener("scrollend", settle);
    const takeovers = ["wheel", "touchstart", "focusin"] as const;
    takeovers.forEach((type) =>
      track.addEventListener(type, release, { passive: true }),
    );
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      track.removeEventListener("scroll", onScroll);
      track.removeEventListener("scrollend", settle);
      takeovers.forEach((type) => track.removeEventListener(type, release));
    };
  }, [count]);

  const move = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    let next = (targetRef.current ?? currentCard(track, count)) + direction;
    if (next < 1 || next > count * 2 + 1) {
      const shift = next < 1 ? count : -count;
      const distance = cardLeft(track, count, shift) - cardLeft(track, count, 0);
      track.scrollBy({ left: distance, behavior: "instant" });
      next += shift;
    }
    targetRef.current = next;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({
      left: cardLeft(track, count, next),
      behavior: still ? "instant" : "smooth",
    });
  };

  return (
    <div role="region" aria-roledescription="carousel" aria-label={title}>
      <div className="carousel-head">
        <h2 className="display section-title">{title}</h2>
        <div className="carousel-controls">
          <p className="muted" aria-live="polite">
            {active + 1} / {count}
          </p>
          <button type="button" onClick={() => move(-1)} aria-label="Previous project">
            <Arrow d="M20 12H4m7-7-7 7 7 7" />
          </button>
          <button type="button" onClick={() => move(1)} aria-label="Next project">
            <Arrow d="M4 12h16m-7-7 7 7-7 7" />
          </button>
        </div>
      </div>
      <div className="carousel-track" ref={trackRef}>
        {children}
      </div>
    </div>
  );
}

function Arrow({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  );
}

/** Distance from the start of one card to the start of the next. */
function cardStep(track: HTMLElement, count: number) {
  const [first, second] = track.children as unknown as HTMLElement[];
  return (second.offsetLeft - first.offsetLeft) / count;
}

function inset(track: HTMLElement) {
  return parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0;
}

/** Scroll position that lines card `index` up with the page gutter. */
function cardLeft(track: HTMLElement, count: number, index: number) {
  return index * cardStep(track, count) - inset(track);
}

function currentCard(track: HTMLElement, count: number) {
  return Math.round((track.scrollLeft + inset(track)) / cardStep(track, count));
}
