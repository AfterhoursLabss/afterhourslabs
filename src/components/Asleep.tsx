"use client";

import { useEffect, useRef } from "react";
import { City } from "@/lib/city";

const HOUR = 28 + 4 / 60;

/** The city at 04:04, for pages that don't exist. It's still, but a window you point at lights up. */
export function Asleep() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const city = new City(canvas, getComputedStyle(document.body).getPropertyValue("--font-display"));
    let raf = 0;
    let until = 0;

    const draw = () => city.draw(city.places.home, HOUR, 0);
    const resize = () => {
      city.resize(canvas.clientWidth, canvas.clientHeight);
      draw();
    };
    const frame = (t: number) => {
      draw();
      raf = t < until ? requestAnimationFrame(frame) : 0;
    };
    const point = (e: PointerEvent) => {
      city.pointer = { x: e.clientX, y: e.clientY };
      until = performance.now() + 2000;
      raf ||= requestAnimationFrame(frame);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    document.fonts.ready.then(resize);
    addEventListener("pointermove", point, { passive: true });
    addEventListener("pointerdown", point, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener("pointermove", point);
      removeEventListener("pointerdown", point);
    };
  }, []);

  return <canvas ref={ref} aria-hidden />;
}
