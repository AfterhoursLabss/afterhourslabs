"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";

/*
 * The dominoes from our launch film, with one missing. Put yours in, push it, and the lamp comes on.
 * A domino turns around its bottom right corner. Angles are in radians, and 0 is standing.
 */
const W = 720;
const TALL = 420;
const FLOOR = 404;
const T = 30;
const H = 128;
const PITCH = 50;
const GAP = 304;
const LIFT = 214;
const WORDS = ["IDEA", ..."BUILD"];
const LAST = WORDS.length - 1;
/** Where the last one stops, on the button. */
const END = 1.43;

/** How far a domino has turned when it leans on the next one, which has turned by `next`. */
const lean = (next: number, pitch = PITCH) => next + Math.asin((pitch * Math.cos(next) - T) / H);
const TOUCH = lean(0);

/** Every domino's angle while number `lead` is the one falling. The ones behind it lean on each other. */
function angles(lead: number, angle: number) {
  const a = WORDS.map(() => 0);
  a[lead] = angle;
  for (let i = lead; i > 0; i--) a[i - 1] = lean(a[i]);
  return a;
}
const FALLEN = angles(LAST, END);
const FLAT = Math.PI / 2;
const BEFORE = [lean(lean(FLAT, 54), 54), lean(FLAT, 54), FLAT];

const put = (x: number, y: number, angle: number) => `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${((angle * 180) / Math.PI).toFixed(2)})`;
const limit = (v: number, by: number) => Math.min(by, Math.max(-by, v));

type Step = "missing" | "placed" | "falling" | "lit";
const SAYS: Record<Step, [text: string, action: string]> = {
  missing: ["One’s missing.", "Put your idea in the gap"],
  placed: ["It fits.", "Now give it a push"],
  falling: ["Here it goes.", ""],
  lit: ["The light’s on. Now tell us about it.", "Set them up again"],
};

function Stone({ children }: { children?: string }) {
  return (
    <>
      <rect className="stone" x={-T} y={-H} width={T} height={H} rx="4" />
      {children ? [...children].map((c, i) => <text key={i} x={-T / 2} y={-H + 26 + i * 27}>{c}</text>) : null}
    </>
  );
}

/** `active` is null on the plain page, where nothing moves by itself: each step just appears. */
export function Gap({ active }: { active: boolean | null }) {
  const [step, setStep] = useState<Step>("missing");
  const scene = useRef<SVGSVGElement>(null);
  const now = useRef({ x: GAP, y: FLOOR - LIFT, vx: 0, vy: 0, tilt: -0.12, lead: 0, angle: 0, speed: 0, up: 0, far: 0, grip: { x: 0, y: 0 }, held: null as { x: number; y: number } | null });

  useEffect(() => {
    // Yours is drawn on top of the others, but it stands first in the row.
    const row = [...scene.current!.querySelectorAll(".mine, .theirs")].sort((a) => (a.matches(".mine") ? -1 : 0));
    const pupils = scene.current!.querySelector(".pupils")!;
    const me = now.current;
    const waiting = step === "missing";
    if (step === "falling") Object.assign(me, { lead: 0, angle: 0, speed: 0.9 });

    const draw = () => {
      const rising = me.up * me.up * (3 - 2 * me.up);
      const a = step === "lit" ? FALLEN : step === "falling" ? angles(me.lead, me.angle) : FALLEN.map((f, i) => (i ? f * rising : 0));
      row.forEach((d, i) => d.setAttribute("transform", i ? put(GAP + i * PITCH, FLOOR, a[i]) : put(me.x, me.y, a[0] + me.tilt)));
      // The cat watches whatever moves, and then the lamp.
      const [x, y] = step === "lit" ? [650, 70] : step === "falling" ? [GAP + me.lead * PITCH, FLOOR - 60] : [me.x, me.y - 60];
      pupils.setAttribute("transform", `translate(${limit((x - 448) / 26, 4.5).toFixed(2)} ${limit((y - 214) / 26, 4).toFixed(2)})`);
    };

    if (active === null) {
      Object.assign(me, { y: waiting ? FLOOR - LIFT : FLOOR, tilt: waiting ? -0.12 : 0, up: 0 });
      draw();
    }
    if (!active) return;

    const move = (dt: number, seconds: number) => {
      me.up = Math.max(0, me.up - dt * 1.7);
      const to = me.held ?? { x: GAP, y: waiting ? FLOOR - LIFT + Math.sin(seconds * 1.8) * 5 : FLOOR };
      const [pull, drag] = me.held ? [480, 36] : [150, 17];
      me.vx += ((to.x - me.x) * pull - me.vx * drag) * dt;
      me.vy += ((to.y - me.y) * pull - me.vy * drag) * dt;
      me.x += me.vx * dt;
      me.y += me.vy * dt;
      if (me.y > FLOOR) {
        me.y = FLOOR;
        me.vy *= -0.3;
      }
      const tilt = waiting && !me.held ? -0.12 : waiting ? limit(me.vx * 0.0007, 0.35) : 0;
      me.tilt += (tilt - me.tilt) * Math.min(1, dt * 11);
      if (step !== "falling" || FLOOR - me.y > 2 || Math.abs(me.x - GAP) > 2) return;
      me.speed += 46 * Math.sin(me.angle) * dt;
      me.angle += me.speed * dt;
      if (me.lead < LAST && me.angle > TOUCH) Object.assign(me, { lead: me.lead + 1, angle: me.angle - TOUCH, speed: Math.max(0.9, me.speed * 0.9) });
      if (me.lead === LAST && me.angle >= END) setStep("lit");
    };
    // Carrying it with a finger shouldn't scroll the page too.
    const hold = (e: Event) => e.preventDefault();
    if (waiting) row[0].addEventListener("touchstart", hold, { passive: false });
    let last = performance.now();
    let id = requestAnimationFrame(function frame(t) {
      move(Math.min(0.03, (t - last) / 1000), t / 1000);
      last = t;
      draw();
      id = requestAnimationFrame(frame);
    });
    return () => {
      cancelAnimationFrame(id);
      row[0].removeEventListener("touchstart", hold);
    };
  }, [step, active]);

  function next() {
    const me = now.current;
    if (step === "missing") setStep("placed");
    if (step === "placed") setStep(active === null ? "lit" : "falling");
    if (step === "lit") {
      Object.assign(me, { up: 1, vx: 0, vy: 0 });
      setStep("missing");
    }
  }

  const at = (e: PointerEvent) => {
    const r = scene.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * TALL };
  };
  function grab(e: PointerEvent) {
    const me = now.current;
    if (step !== "missing" || !active) return;
    const p = at(e);
    Object.assign(me, { grip: { x: p.x - me.x, y: p.y - me.y }, held: { x: me.x, y: me.y }, far: 0 });
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function carry(e: PointerEvent) {
    const me = now.current;
    if (!me.held) return;
    const p = at(e);
    me.held = { x: p.x - me.grip.x, y: Math.min(FLOOR, p.y - me.grip.y) };
    me.far = Math.max(me.far, Math.hypot(me.held.x - GAP, me.held.y - FLOOR + LIFT));
  }
  /** A tap sends it to the gap by itself. If you carried it, let go near the gap. */
  function release() {
    const { held, far } = now.current;
    now.current.held = null;
    if (!held || far < 14 || Math.hypot(held.x - GAP, held.y - FLOOR) < 100) next();
  }

  const [text, action] = SAYS[step];
  return (
    <div className="gap" data-step={step}>
      <svg ref={scene} viewBox={`0 0 ${W} ${TALL}`} aria-hidden>
        <defs>
          <radialGradient id="gap-glow">
            <stop offset="0" stopColor="#ffd27a" stopOpacity=".34" />
            <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
          </radialGradient>
          <clipPath id="gap-glass">
            <path d="M27 13V27.6A15.5 15.5 0 1 0 37 27.6V13Z" />
          </clipPath>
          <mask id="gap-moon">
            <path fill="#fff" d="M0 0h64v64H0z" />
            <circle cx="32.2" cy="40.6" r="6.4" />
          </mask>
        </defs>
        <circle className="glow" cx="650" cy="112" r="300" fill="url(#gap-glow)" />

        <g className="cat" transform={`translate(448 ${FLOOR})`}>
          <path d="M-44 0C-52-64-28-96-26-156H26C28-96 52-64 44 0Z" />
          <path d="M-46-186C-48-212-43-236-38-250C-28-244-18-234-12-224H12C18-234 28-244 38-250C43-236 48-212 46-186C44-158 24-146 0-146S-44-158-46-186Z" />
          <path d="M34-8C80-4 96-44 76-84" fill="none" strokeWidth="13" strokeLinecap="round" />
          <g className="eyes">
            <circle cx="-18" cy="-190" r="11" />
            <circle cx="18" cy="-190" r="11" />
            <g className="pupils">
              <ellipse cx="-18" cy="-190" rx="4" ry="7" />
              <ellipse cx="18" cy="-190" rx="4" ry="7" />
            </g>
          </g>
        </g>

        <path className="board" d={`M0 ${FLOOR}h${W}v10H0zM588 168h124v8H588z`} />
        <path className="wire" d="M690 176V392" />
        <path className="wire current" d="M690 392V176" pathLength="1" />
        <rect className="button" x="676" y={FLOOR - 20} width="28" height="20" rx="5" />

        <g className="lamp" transform="translate(566.8 13.8) scale(2.6)">
          <path fill="#15142b" d="M27 13V27.6A15.5 15.5 0 1 0 37 27.6V13Z" />
          <g clipPath="url(#gap-glass)">
            <path fill="#3b3585" d="M14 34.5Q20 33 26 34.3T38 34.3T50 34V64H14Z" />
            <circle className="crescent" cx="29" cy="44" r="7.2" mask="url(#gap-moon)" />
          </g>
          <path className="glass" d="M27 13V27.6A15.5 15.5 0 1 0 37 27.6V13Z" />
          <rect className="rim" x="23" y="9" width="18" height="4" rx="2" />
        </g>

        {BEFORE.map((a, i) => (
          <g key={i} transform={put(36 + i * 54, FLOOR, a)}>
            <Stone />
          </g>
        ))}
        <rect className="slot" x={GAP - T} y={FLOOR - H} width={T} height={H} rx="4" />
        {WORDS.map((word, i) =>
          i ? (
            <g key={word} className="theirs" transform={put(GAP + i * PITCH, FLOOR, 0)}>
              <Stone>{word}</Stone>
            </g>
          ) : null,
        )}
        <g className="mine" transform={put(GAP, FLOOR - LIFT, -0.12)} onPointerDown={grab} onPointerMove={carry} onPointerUp={release} onPointerCancel={() => (now.current.held = null)}>
          <rect x={-T - 30} y={-H - 20} width={T + 60} height={H + 40} fill="transparent" />
          <Stone>{WORDS[0]}</Stone>
        </g>
      </svg>
      <p className="hint" aria-live="polite">
        {text} {action ? <button onClick={next}>{action}</button> : null}
      </p>
    </div>
  );
}
