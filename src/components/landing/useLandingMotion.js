import { useEffect, useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { DIAL, LAYOUTS } from "./wordmarkGeometry";

gsap.registerPlugin(ScrollTrigger, SplitText);

const rupees = (value) => `₹${Math.round(value).toLocaleString("en-IN")}`;

/** Layout position inside `stage`, ignoring any transform an animation has applied. */
function layoutPos(el, stage) {
  let x = 0;
  let y = 0;
  for (let node = el; node && node !== stage; node = node.offsetParent) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return { x, y };
}

/**
 * Hides `targets` now and animates them back at `position`. A staggered from() inside a
 * scrubbed timeline would leave the later targets visible until their turn.
 */
function revealIn(tl, targets, { hidden, shown, position, ...options }) {
  gsap.set(targets, hidden);
  tl.to(targets, { ...shown, ...options }, position);
}

const fontSize = (el) => parseFloat(getComputedStyle(el).fontSize);

function smoothScroll() {
  const lenis = new Lenis({ anchors: true, lerp: 0.11 });
  const raf = (time) => lenis.raf(time * 1000);
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);
  return () => {
    gsap.ticker.remove(raf);
    gsap.ticker.lagSmoothing(500, 33);
    lenis.destroy();
  };
}

/** The dial turns, its door swings open, and the page travels through the O. */
function heroScene(root, stacked) {
  const hero = root.querySelector("[data-hero]");
  const svg = hero.querySelector(".lp-hero-mark");
  const camera = svg.querySelector("[data-camera]");
  const door = svg.querySelector("[data-dial-door]");
  const spinners = svg.querySelectorAll("[data-dial-spin]");
  const ui = hero.querySelectorAll("[data-hero-ui]");
  const box = LAYOUTS[stacked ? "stacked" : "wide"];
  const center = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  const hinge = DIAL.x - DIAL.door;
  const state = { zoom: 0, spin: 0, door: 1, intro: -200, pointer: 0 };

  const render = () => {
    const { clientWidth: w, clientHeight: h } = svg;
    if (!w || !h) return;
    const unit = Math.min(w / box.w, h / box.h);
    const maxScale = ((Math.hypot(w, h) / 2 / unit) * 1.08) / DIAL.hole;
    // Exponential scale reads as a constant travelling speed.
    const scale = maxScale ** state.zoom;
    const shift = Math.min(1, state.zoom * 1.6);
    const x = gsap.utils.interpolate(DIAL.x, center.x, shift);
    const y = gsap.utils.interpolate(DIAL.y, center.y, shift);
    camera.setAttribute("transform", `translate(${x} ${y}) scale(${scale}) translate(${-DIAL.x} ${-DIAL.y})`);
    door.setAttribute("transform", `translate(${hinge} 0) scale(${state.door} 1) translate(${-hinge} 0)`);
    const angle = state.spin + state.intro + state.pointer;
    spinners.forEach((el) => el.setAttribute("transform", `rotate(${angle} ${DIAL.x} ${DIAL.y})`));
    hero.dataset.tone = state.zoom > 0.8 ? "ink" : "paper";
  };

  if (window.scrollY < 40) {
    gsap.from(svg.querySelectorAll(".lp-letter"), { y: 700, duration: 1.3, ease: "expo.out", stagger: 0.055 });
    gsap.from(hero.querySelectorAll("h1 .lp-mask > span"), {
      yPercent: 115,
      duration: 1,
      ease: "expo.out",
      stagger: 0.09,
      delay: 0.55,
    });
    gsap.from(hero.querySelectorAll(".lp-hero-top .lp-pill, .lp-hero-bottom > *"), {
      opacity: 0,
      duration: 0.7,
      delay: 0.95,
    });
  }
  gsap.to(state, { intro: 0, duration: 2, delay: 0.3, ease: "expo.out", onUpdate: render });

  const tl = gsap
    .timeline({
      defaults: { ease: "none" },
      onUpdate: render,
      scrollTrigger: { trigger: hero, start: "top top", end: "bottom bottom", scrub: true, onRefresh: render },
    })
    .to(state, { spin: 400, duration: 0.42, ease: "power1.inOut" }, 0)
    .fromTo(ui, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.1 }, 0.14)
    .to(state, { door: 0, duration: 0.14, ease: "power2.in" }, 0.34)
    .to(state, { zoom: 1, duration: 0.36, ease: "power1.inOut" }, 0.44)
    .to({}, { duration: 0.12 }, 0.88);

  revealIn(tl, hero.querySelectorAll("[data-inside] > span"), {
    hidden: { yPercent: 115 },
    shown: { yPercent: 0 },
    duration: 0.1,
    stagger: 0.035,
    ease: "power3.out",
    position: 0.76,
  });

  const turn = gsap.quickTo(state, "pointer", { duration: 0.9, ease: "power3.out", onUpdate: render });
  const onPointer = (e) => {
    if (e.pointerType === "mouse") turn((e.clientX / window.innerWidth - 0.5) * 90);
  };
  hero.addEventListener("pointermove", onPointer);
  render();
  return () => hero.removeEventListener("pointermove", onPointer);
}

/** The words of the sentence travel into the ledger cells they fill. */
function sentenceScene(root) {
  const section = root.querySelector(".lp-sentence");
  const stage = section.querySelector(".lp-sentence-stage");
  const total = section.querySelector("[data-entry-total]");
  const before = 17970;
  const after = 18420;
  const sum = { value: before };

  const tl = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      trigger: section,
      start: "top 45%",
      end: "bottom bottom",
      scrub: true,
      invalidateOnRefresh: true,
    },
  });

  revealIn(tl, section.querySelectorAll(".lp-char"), {
    hidden: { opacity: 0.12 },
    shown: { opacity: 1 },
    duration: 0.04,
    stagger: 0.016,
    position: 0,
  });

  ["merchant", "amount"].forEach((name, i) => {
    const word = section.querySelector(`[data-word="${name}"]`);
    const slot = section.querySelector(`[data-slot="${name}"]`);
    const delta = (axis) => () => layoutPos(slot, stage)[axis] - layoutPos(word, stage)[axis];
    gsap.set(slot, { opacity: 0 });
    tl.to(
      word,
      {
        x: delta("x"),
        y: delta("y"),
        scale: () => fontSize(slot) / fontSize(word),
        transformOrigin: "0 0",
        duration: 0.26,
        ease: "power2.inOut",
      },
      0.42 + i * 0.05
    );
  });

  revealIn(tl, section.querySelectorAll("[data-entry-pop]"), {
    hidden: { opacity: 0 },
    shown: { opacity: 1 },
    duration: 0.06,
    stagger: 0.03,
    position: 0.68,
  });

  tl.to(section.querySelectorAll('[data-word="filler"]'), { opacity: 0.12, duration: 0.12 }, 0.42)
    .from(section.querySelector("[data-entry-bar]"), { scaleX: before / after, duration: 0.1 }, 0.8)
    .fromTo(
      sum,
      { value: before },
      {
        value: after,
        duration: 0.1,
        onUpdate: () => {
          total.textContent = rupees(sum.value);
        },
      },
      0.8
    )
    .to({}, { duration: 0.08 });
}

function featureScene(root) {
  const section = root.querySelector(".lp-features");
  const track = section.querySelector(".lp-track");
  const letters = [...track.children];
  const last = letters[letters.length - 1];

  gsap.to(letters, {
    x: () => track.clientWidth - (last.offsetLeft + last.offsetWidth),
    ease: "none",
    // The last letter leaves first, so the word stretches apart and closes up again.
    stagger: { each: 0.09, from: "end" },
    scrollTrigger: {
      trigger: section,
      start: "top top",
      end: "bottom 60%",
      scrub: true,
      invalidateOnRefresh: true,
    },
  });

  section.querySelectorAll(".lp-card").forEach((card) => {
    const depth = Number(card.dataset.depth);
    const panel = card.querySelector("[data-panel]");
    const through = { trigger: card, start: "top bottom", end: "bottom top", scrub: true };

    gsap.fromTo(card, { y: depth }, { y: -depth, ease: "none", scrollTrigger: through });

    const enter = gsap.timeline({ scrollTrigger: { trigger: panel, start: "top 82%", once: true } });
    enter
      .from(panel, { clipPath: "inset(100% 0% 0% 0%)", duration: 1.1, ease: "expo.out" })
      .from(card.querySelector(".lp-panel-inner"), { scale: 1.2, duration: 1.4, ease: "expo.out" }, 0);

    const count = card.querySelector("[data-count]");
    if (count) {
      const value = { n: 0 };
      enter.from(card.querySelectorAll(".is-on"), { opacity: 0.28, duration: 0.05, stagger: 0.03 }, 0.35).to(
        value,
        {
          n: Number(count.dataset.count),
          duration: 1.1,
          ease: "power2.out",
          onUpdate: () => {
            count.textContent = Math.round(value.n);
          },
        },
        0.35
      );
    }

    const parts = {
      "[data-fill]": { scaleY: 0 },
      "[data-grow]": { scaleX: 0 },
      '[data-day="due"]': { scale: 0 },
    };
    Object.entries(parts).forEach(([selector, from]) => {
      const els = card.querySelectorAll(selector);
      if (els.length) enter.from(els, { ...from, duration: 0.9, ease: "expo.out", stagger: 0.08 }, 0.4);
    });

    const csv = card.querySelector("pre");
    // On phones the whole list fits its card, so it stays still there.
    if (csv && window.innerWidth > 860) gsap.fromTo(csv, { yPercent: 10 }, { yPercent: -30, ease: "none", scrollTrigger: through });
  });
}

/** Loose receipts settle into a single running list. */
function receiptScene(root) {
  const section = root.querySelector(".lp-receipts");
  const stage = section.querySelector(".lp-receipts-stage");
  const sumEl = section.querySelector("[data-receipt-sum]");
  const total = Number(sumEl.dataset.receiptSum);
  const sum = { value: 0 };

  const tl = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      trigger: section,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      invalidateOnRefresh: true,
    },
  });

  const isNarrow = () => stage.clientWidth <= 860;
  const looseScale = () => (isNarrow() ? 0.66 : 1);

  section.querySelectorAll("[data-slip]").forEach((slip, i) => {
    const [fx, fy, rotation] = slip.dataset.slip.split(",").map(Number);
    tl.from(
      slip,
      {
        // fx runs from 0 (left edge) to 1 (right edge) of the room left, so no slip is ever cut off.
        x: () => {
          const margin = 20;
          const width = slip.offsetWidth;
          const room = stage.clientWidth - margin * 2 - width * looseScale();
          return margin + fx * room - layoutPos(slip, stage).x - (width * (1 - looseScale())) / 2;
        },
        scale: looseScale,
        // On one column the headline sits on top, so the pile starts below it.
        y: () => (isNarrow() ? 0.26 + fy * 0.7 : fy) * stage.clientHeight - layoutPos(slip, stage).y,
        rotation,
        duration: 0.4,
        ease: "power2.inOut",
      },
      0.1 + i * 0.035
    );
  });

  revealIn(tl, section.querySelectorAll("[data-receipt-after] > span"), {
    hidden: { yPercent: 115 },
    shown: { yPercent: 0 },
    duration: 0.14,
    stagger: 0.03,
    ease: "power3.out",
    position: 0.54,
  });

  tl.to(
    section.querySelectorAll("[data-receipt-before] > span"),
    { yPercent: -115, duration: 0.12, stagger: 0.03, ease: "power2.in" },
    0.36
  )
    .from(section.querySelector("[data-receipt-total]"), { opacity: 0, duration: 0.08 }, 0.66)
    .fromTo(
      sum,
      { value: 0 },
      {
        value: total,
        duration: 0.16,
        onUpdate: () => {
          sumEl.textContent = rupees(sum.value);
        },
      },
      0.66
    )
    .to({}, { duration: 0.12 });
}

function textReveals(root) {
  root.querySelectorAll("[data-lines]").forEach((el) => {
    SplitText.create(el, {
      type: "lines",
      mask: "lines",
      autoSplit: true,
      aria: "none",
      onSplit: (split) =>
        gsap.from(split.lines, {
          yPercent: 115,
          duration: 1.1,
          ease: "expo.out",
          stagger: 0.09,
          scrollTrigger: { trigger: el, start: "top 85%", once: true },
        }),
    });
  });

  root.querySelectorAll("[data-row]").forEach((row) => {
    gsap.from(row.children, {
      y: 36,
      opacity: 0,
      duration: 0.9,
      ease: "expo.out",
      stagger: 0.07,
      scrollTrigger: { trigger: row, start: "top 90%", once: true },
    });
  });
}

/** The page lifts away like a curtain and the wordmark rises behind it. */
function footerScene(root) {
  const footer = root.querySelector("[data-footer]");
  const mark = footer.querySelector(".lp-footer-mark");
  const spinners = mark.querySelectorAll("[data-dial-spin]");
  const state = { spin: -260 };
  // A footer taller than the screen shows its heading first, then scrolls on.
  const isTall = footer.offsetHeight > window.innerHeight + 2;

  const tl = gsap
    .timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: root.querySelector("[data-main]"),
        start: "bottom bottom",
        end: () => `+=${footer.offsetHeight}`,
        scrub: true,
        invalidateOnRefresh: true,
      },
      onUpdate: () =>
        spinners.forEach((el) => el.setAttribute("transform", `rotate(${state.spin} ${DIAL.x} ${DIAL.y})`)),
    })
    .to(state, { spin: 0, duration: 1 }, 0);

  revealIn(tl, mark.querySelectorAll(".lp-letter"), {
    hidden: { y: 260 },
    shown: { y: 0 },
    duration: 0.55,
    stagger: 0.05,
    ease: "power2.out",
    position: 0.05,
  });
  revealIn(tl, footer.querySelectorAll("[data-footer-line] > span"), {
    hidden: { yPercent: 115 },
    shown: { yPercent: 0 },
    duration: isTall ? 0.12 : 0.25,
    stagger: isTall ? 0.03 : 0.08,
    ease: "power2.out",
    position: isTall ? 0.38 : 0.6,
  });
}

export function useLandingMotion(rootRef, { ready, stacked }) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!ready || !root) return undefined;

    const mm = gsap.matchMedia(root);
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      let active = true;
      const stopScroll = smoothScroll();
      const stopHero = heroScene(root, stacked);
      featureScene(root);
      textReveals(root);
      footerScene(root);
      document.fonts?.ready.then(() => active && ScrollTrigger.refresh());
      return () => {
        active = false;
        stopHero();
        stopScroll();
      };
    });
    // Matches Landing.css: on very short screens these two scenes are ordinary sections.
    mm.add("(prefers-reduced-motion: no-preference) and (min-height: 521px)", () => {
      sentenceScene(root);
      receiptScene(root);
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    });
    return () => mm.revert();
  }, [rootRef, ready, stacked]);

  // Lets a footer taller than the screen scroll into full view (see .lp-footer).
  useEffect(() => {
    const footer = rootRef.current?.querySelector("[data-footer]");
    if (!footer) return undefined;
    const observer = new ResizeObserver(() =>
      footer.style.setProperty("--footer-height", `${footer.offsetHeight}px`)
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, [rootRef, ready]);

  // Navigation colour follows the section beneath it; the small dial turns with page progress.
  useEffect(() => {
    const root = rootRef.current;
    if (!ready || !root) return undefined;
    const nav = root.querySelector("[data-nav]");
    const dial = nav.querySelector("[data-nav-dial]");
    const sections = [...root.querySelectorAll("[data-tone]")];
    let frame = 0;
    let lastY = window.scrollY;

    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const under = sections.find((el) => {
        const rect = el.getBoundingClientRect();
        return rect.top <= 36 && rect.bottom > 36;
      });
      if (under) nav.dataset.toneTarget = under.dataset.tone;
      nav.classList.toggle("is-past-hero", window.scrollY > window.innerHeight * 0.6);
      // Phones only (see Landing.css): the bar steps aside while reading down, returns on the way up.
      const moved = window.scrollY - lastY;
      if (Math.abs(moved) > 6 || window.scrollY < 10) {
        const menuOpen = nav.querySelector("[aria-expanded='true']");
        nav.classList.toggle("is-tucked", moved > 0 && window.scrollY > window.innerHeight * 0.6 && !menuOpen);
        lastY = window.scrollY;
      }
      dial.setAttribute("transform", `rotate(${(window.scrollY / Math.max(1, max)) * 1080} 20 20)`);
    };
    // Wait a frame so the hero has settled its own tone first.
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [rootRef, ready]);
}
