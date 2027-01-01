"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { LazyMotion, domAnimation } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { lab, type RoomId } from "@/content/studio";
import { City, LIT, skyTop } from "@/lib/city";
import { Place } from "./place";
import { NIGHT, chapterAt, clock, hourAt, smooth, stopAt, viewAt } from "@/lib/night";

const IDS = ["savvo", "revivaa", "kinplay", "lab"] as const satisfies readonly RoomId[];
const NAMES: Record<RoomId, string> = { savvo: "Savvo", revivaa: "Revivaa", kinplay: "Kinplay", lab: "The lab" };

/** Every place with a link of its own, like /#revivaa. */
const LINKS = new Map<string, number>([...IDS.map((id) => [id, stopAt(id)] as const), ...lab.flatMap((c, i) => (c.id ? [[c.id, stopAt("lab", i)] as const] : []))]);

type Props = { rooms: Record<RoomId, ReactNode>; dusk: ReactNode; dawn: ReactNode };

/** Shrinks a chapter that is taller than its room, so nothing ends up underneath the dial. */
function fit(chapter: HTMLElement) {
  const room = chapter.closest<HTMLElement>(".room")!;
  const { paddingTop, paddingBottom } = getComputedStyle(room);
  const space = room.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom);
  let k = 1;
  chapter.style.removeProperty("--fit");
  while (k > 0.5 && chapter.offsetHeight * k > space) chapter.style.setProperty("--fit", (k -= 0.03).toFixed(2));
}

/**
 * One fixed stage, and a tall empty track that you scroll. Without JavaScript, or with
 * reduced motion, `data-live` is never set and everything reads as a normal page.
 */
export function Night({ rooms, dusk, dawn }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<Place>({ inside: null, labNear: false, chapters: null });

  useEffect(() => {
    if (!document.documentElement.hasAttribute("data-live")) {
      const t = setTimeout(() => setPlace({ inside: null, labNear: true, chapters: null }));
      return () => clearTimeout(t);
    }
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });

    const el = root.current!;
    const $ = <T extends HTMLElement>(s: string) => el.querySelector<T>(s)!;
    const canvas = $<HTMLCanvasElement>(".city");
    const stage = $(".stage");
    const dial = $<HTMLInputElement>(".dial input");
    const moon = $(".dial-moon");
    const time = $(".dial-time");
    const panels = IDS.map((id) => $(`[data-room="${id}"]`));
    const tags = IDS.map((id) => $(`[data-tag="${id}"]`));
    const city = new City(canvas, getComputedStyle(document.body).getPropertyValue("--font-display"));
    const now = { p: 0 };
    const opening = { v: 0 };
    let w = 0;
    let h = 0;
    let was = "";
    let mood = "";
    let naming = 0;
    const walls = panels.map((x) => getComputedStyle(x).backgroundColor);
    const theme = document.querySelector<HTMLMetaElement>("meta[name='theme-color']");

    /** Phones colour their own bars to match the page. Safari only looks again when it finds a new element there. */
    const tint = (top: string, bottom: string) => {
      if (theme) theme.content = top;
      $(".bars").replaceChildren(
        ...[top, bottom].map((colour) => {
          const bar = document.createElement("i");
          bar.style.background = colour;
          return bar;
        }),
      );
    };

    const lenis = new Lenis({ lerp: 0.11 });
    lenis.on("scroll", ScrollTrigger.update);

    /** Travels to a moment. On arrival the keyboard moves there too, so Tab carries on from the new place. */
    const goTo = (p: number, seconds = 1.8, from?: HTMLElement) => {
      const max = document.documentElement.scrollHeight - innerHeight;
      lenis.scrollTo((p / NIGHT) * max, {
        duration: seconds,
        easing: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
        onComplete: () =>
          setTimeout(() => {
            document.documentElement.removeAttribute("data-arriving");
            const here = panels.find((x) => !x.inert) ?? $("[data-beat='0']");
            if (!from || !here.contains(from)) here.focus({ preventScroll: true });
          }, 60),
      });
    };
    const follow = () => {
      const p = LINKS.get(location.hash.slice(1));
      if (p !== undefined) goTo(p);
    };

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: ".track", start: "top top", end: "bottom bottom", scrub: true } });
      tl.to(now, { p: NIGHT, duration: NIGHT }, 0)
        .to("[data-beat='0']", { autoAlpha: 0, y: -40, duration: 0.2 }, 0.22)
        .fromTo("[data-beat='1']", { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.17 }, 0.42)
        .to("[data-beat='1']", { autoAlpha: 0, y: -40, duration: 0.17 }, 0.84)
        .fromTo("[data-beat='2']", { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.17 }, 1.01)
        .to("[data-beat='2']", { autoAlpha: 0, duration: 0.2 }, 1.52)
        .fromTo("[data-beat='3']", { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.3 }, NIGHT - 0.6);
      gsap.to(opening, { v: 1, duration: 1.5, ease: "power3.out", delay: 0.15 });
      gsap.from("[data-beat='0'] > *", { y: 28, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.09, delay: 0.5 });
    }, el);

    const resize = () => {
      w = stage.clientWidth;
      h = stage.clientHeight;
      city.resize(w, h);
    };
    const chapters = [...el.querySelectorAll<HTMLElement>(".chapter")];
    let fitting = 0;
    const ro = new ResizeObserver((sizes) => {
      if (sizes.some((s) => s.target === stage)) resize();
      cancelAnimationFrame(fitting);
      fitting = requestAnimationFrame(() => chapters.forEach(fit));
    });
    [stage, ...chapters].forEach((x) => ro.observe(x));
    resize();

    const frame = (seconds: number) => {
      lenis.raf(seconds * 1000);
      const p = now.p;
      const hour = hourAt(p);
      const view = viewAt(p, city.places);
      const atHome = smooth(view[2] / city.places.home[2], 0.72, 0.95);
      let inside = null as RoomId | null;

      IDS.forEach((id, i) => {
        const r = city.project(LIT[id], view);
        const covers = r.x <= 0 && r.y <= 0 && r.x + r.w >= w && r.y + r.h >= h;
        const seen = r.w > w * 0.1 && r.x < w && r.y < h && r.x + r.w > 0 && r.y + r.h > 0;
        const panel = panels[i];
        panel.style.visibility = seen ? "visible" : "hidden";
        panel.inert = !covers;
        if (covers) inside = id;
        if (seen) {
          const s = Math.min(1, Math.max(r.w / w, r.h / h));
          const cx = r.x + r.w / 2;
          const cy = r.y + r.h / 2;
          const ix = Math.max(0, (w - r.w / s) / 2);
          const iy = Math.max(0, (h - r.h / s) / 2);
          panel.style.opacity = String(smooth(r.w / w, 0.1, 0.24));
          // The words wait until you have arrived.
          panel.style.setProperty("--here", String(covers ? 1 : smooth(s, 0.8, 1) * smooth(r.w / w, 0.6, 1)));
          panel.style.clipPath = covers ? "none" : `inset(${iy}px ${ix}px)`;
          panel.style.transform = covers ? "none" : `translate(${cx - w / 2}px, ${cy - h / 2}px) scale(${s})`;
        }
        const tag = tags[i];
        const show = atHome * (id === "lab" ? smooth(hour, 25.8, 26.4) : smooth(hour, 20.4, 21.2));
        tag.style.visibility = show > 0.02 ? "visible" : "hidden";
        tag.style.opacity = String(show);
        tag.style.transform = `translate(${r.x + r.w / 2}px, ${r.y + r.h / 2}px) translate(-50%, -50%)`;
        tag.style.setProperty("--w", `${r.w}px`);
        tag.style.setProperty("--h", `${r.h}px`);
      });

      if (!inside) {
        city.intro = opening.v;
        city.draw(view, hour, seconds * 1000);
      }
      const feel = inside ?? String(Math.round(hour * 6));
      if (mood !== feel) {
        mood = feel;
        const wall = inside && walls[IDS.indexOf(inside)];
        tint(wall || skyTop(hour), wall || "#100f24");
      }
      const labNear = p > stopAt("kinplay");
      const open = Object.fromEntries(IDS.map((id) => [id, chapterAt(id, p)])) as Record<RoomId, number>;
      const is = `${inside} ${labNear} ${Object.values(open)}`;
      if (was !== is) {
        // The address follows along, so it can be copied, and Back returns to the room you left.
        clearTimeout(naming);
        const named = inside === "lab" && lab.slice(0, open.lab + 1).findLast((c) => c.id)?.id;
        const link = inside ? `#${named || inside}` : "";
        if (was)
          naming = window.setTimeout(() => {
            if (location.hash !== link) history.replaceState(null, "", link || location.pathname + location.search);
          }, 500);
        was = is;
        stage.dataset.inside = inside ?? "";
        if (labNear) stage.dataset.near = "lab";
        setPlace((old) => ({ inside, labNear: labNear || old.labNear, chapters: open }));
      }
      const t = clock(hour);
      if (time.textContent !== t) {
        time.textContent = t;
        dial.setAttribute("aria-valuetext", inside ? `${t}, ${NAMES[inside]}` : t);
      }
      if (document.activeElement !== dial || !dragging) dial.value = String(p);
      moon.style.left = `${(p / NIGHT) * 100}%`;
    };

    let dragging = false;
    const drag = () => {
      dragging = true;
      const max = document.documentElement.scrollHeight - innerHeight;
      lenis.scrollTo((Number(dial.value) / NIGHT) * max, { lerp: 0.16 });
    };
    const drop = () => (dragging = false);
    let lifted = 0;
    const forget = () => (city.pointer = null);
    const point = (e: PointerEvent) => {
      city.pointer = { x: e.clientX, y: e.clientY };
      // A finger leaves no cursor behind, so its touch lingers for a moment and then goes.
      clearTimeout(lifted);
      if (e.pointerType === "touch") lifted = window.setTimeout(forget, 900);
    };
    const leave = (e: PointerEvent) => {
      if (e.pointerType !== "touch") forget();
    };
    const jump = (e: MouseEvent) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>("[data-goto]");
      if (!b || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      goTo(Number(b.dataset.goto), Number(b.dataset.seconds ?? 1.8), b);
    };

    dial.addEventListener("input", drag);
    dial.addEventListener("change", drop);
    addEventListener("pointermove", point, { passive: true });
    addEventListener("pointerdown", point, { passive: true });
    document.addEventListener("pointerleave", leave);
    document.addEventListener("click", jump);
    addEventListener("hashchange", follow);
    gsap.ticker.add(frame);
    gsap.ticker.lagSmoothing(0);
    // The canvas can't redraw itself when the font arrives, so start once it has.
    const link = LINKS.get(location.hash.slice(1));
    document.fonts.ready.then(() => {
      ScrollTrigger.refresh();
      if (link === undefined) document.documentElement.removeAttribute("data-arriving");
      else goTo(link, 0.01);
    });

    return () => {
      gsap.ticker.remove(frame);
      ctx.revert();
      ro.disconnect();
      cancelAnimationFrame(fitting);
      clearTimeout(naming);
      lenis.destroy();
      clearTimeout(lifted);
      removeEventListener("pointermove", point);
      removeEventListener("pointerdown", point);
      document.removeEventListener("pointerleave", leave);
      dial.removeEventListener("input", drag);
      dial.removeEventListener("change", drop);
      document.removeEventListener("click", jump);
      removeEventListener("hashchange", follow);
    };
  }, []);

  return (
    <LazyMotion features={domAnimation} strict>
    <Place.Provider value={place}>
    <div ref={root} className="night">
      <div className="track" style={{ height: `${Math.round(NIGHT * 86 + 100)}svh` }} aria-hidden />
      <main className="stage">
        <canvas className="city" aria-hidden />
        <div className="beat" data-beat="0" tabIndex={-1}>
          {dusk}
        </div>
        <p className="beat" data-beat="1">
          Everyone goes home.
        </p>
        <p className="beat" data-beat="2">
          Three lights stay on.
        </p>
        {IDS.map((id) => (
          <a key={id} className="tag" href={`#${id}`} data-tag={id} data-goto={stopAt(id)}>
            <span>{NAMES[id]}</span>
          </a>
        ))}
        {IDS.map((id) => (
          <section key={id} id={id} className="room" data-room={id} aria-label={NAMES[id]} tabIndex={-1}>
            {rooms[id]}
          </section>
        ))}
        <div className="beat dawn" data-beat="3">
          {dawn}
        </div>
      </main>
      <div className="bars" aria-hidden />
      <div className="dial">
        <span className="dial-time" aria-hidden>
          18:00
        </span>
        <div className="dial-line">
          {IDS.map((id) => (
            <a key={id} href={`#${id}`} data-goto={stopAt(id)} style={{ left: `${(stopAt(id) / NIGHT) * 100}%` }}>
              {id === "lab" ? "Lab" : NAMES[id]}
            </a>
          ))}
          <i className="dial-moon" aria-hidden />
          <input type="range" min={0} max={NIGHT} step={0.05} defaultValue={0} aria-label="Move through the night" />
        </div>
      </div>
    </div>
    </Place.Provider>
    </LazyMotion>
  );
}
