/**
 * Sobi state controller (v3 "Atap Topi", inline SVG; no Rive).
 *
 * Every element rendered by Sobi.astro ([data-sobi]) is driven from here:
 *   - eyes and body follow the pointer (one shared listener + rAF),
 *   - each Sobi blinks on its own every 3–6 s,
 *   - interactive Sobi: tap = happy 1.4 s, drag = lifted (kaget) and springs
 *     back, falls asleep after 15 s without activity,
 *   - app states from the chat via window.setSobiState / 'sobi:state'.
 * Movement stops under prefers-reduced-motion (moods still change) and the
 * loop pauses while the tab is hidden.
 *
 * Exposes:
 *   window.setSobiState(state)
 *   CustomEvent 'sobi:state' with detail = state string
 *   window.__sobiUpdateBubble(state) — set by SobiLauncher to update speech bubble text
 */

export type SobiState =
  | 'idle'
  | 'greeting'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'success'
  | 'error';

type Mood =
  | 'netral'
  | 'mendengar'
  | 'berpikir'
  | 'bicara'
  | 'senang'
  | 'tidur'
  | 'bingung'
  | 'kaget'
  | 'salam'
  | 'rayakan';

const STATE_TO_MOOD: Record<SobiState, Mood> = {
  idle: 'netral',
  greeting: 'salam',
  listening: 'mendengar',
  thinking: 'berpikir',
  speaking: 'bicara',
  success: 'rayakan',
  error: 'bingung',
};

const BUBBLE_TEXT: Record<SobiState, string> = {
  idle: 'Siap membantu!',
  greeting: 'Halo, warga!',
  listening: 'Sobi mendengarkan...',
  thinking: 'Sobi sedang berpikir...',
  speaking: '...',
  success: 'Berhasil!',
  error: 'Maaf, ada kendala.',
};

const SLEEP_AFTER_MS = 15_000;
const TAP_HAPPY_MS = 1_400;

type Instance = {
  el: HTMLElement;
  base: Mood; // from the markup's data-mood
  temp: Mood | null;
  tempTimer?: number;
  look: { x: number; y: number };
  drag: { x: number; y: number; moved: boolean; id: number } | null;
  blinkTimer?: number;
};

const instances: Instance[] = [];
let appMood: Mood | null = null;
let pointer: { x: number; y: number } | null = null;
let lastActivity = Date.now();
let frame = 0;

const reduceQuery = typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
const reduced = () => reduceQuery?.matches ?? false;
const clamp = (v: number) => Math.max(-1, Math.min(1, v));

function moodOf(inst: Instance): Mood {
  if (inst.drag?.moved) return 'kaget';
  return inst.temp ?? appMood ?? inst.base;
}

function render(inst: Instance): void {
  const mood = moodOf(inst);
  if (inst.el.dataset.mood !== mood) inst.el.dataset.mood = mood;
  let { x, y } = inst.look;
  // berpikir looks up via CSS; asleep looks nowhere.
  if (mood === 'tidur') ({ x, y } = { x: 0, y: 0 });
  inst.el.style.setProperty('--lx', x.toFixed(3));
  inst.el.style.setProperty('--ly', y.toFixed(3));
}

function tick(): void {
  frame = 0;
  for (const inst of instances) {
    if (pointer && !reduced()) {
      const r = inst.el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height * 0.45;
      const reach = Math.max(window.innerWidth, window.innerHeight) * 0.35;
      inst.look = { x: clamp((pointer.x - cx) / reach), y: clamp((pointer.y - cy) / reach) };
    }
    render(inst);
  }
}

function schedule(): void {
  if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
}

function scheduleBlink(inst: Instance): void {
  inst.blinkTimer = window.setTimeout(() => {
    if (!document.hidden && !reduced()) {
      inst.el.dataset.blink = '';
      window.setTimeout(() => delete inst.el.dataset.blink, 140);
    }
    scheduleBlink(inst);
  }, 3000 + Math.random() * 3000);
}

function setTemp(inst: Instance, mood: Mood | null, ms?: number): void {
  window.clearTimeout(inst.tempTimer);
  inst.temp = mood;
  if (mood && ms) {
    inst.tempTimer = window.setTimeout(() => {
      inst.temp = null;
      render(inst);
    }, ms);
  }
  render(inst);
}

function wake(): void {
  lastActivity = Date.now();
  for (const inst of instances) if (inst.temp === 'tidur') setTemp(inst, null);
}

function bindInteractive(inst: Instance): void {
  const el = inst.el;
  el.addEventListener('pointerdown', (e) => {
    wake();
    el.setPointerCapture?.(e.pointerId);
    el.classList.remove('sw-release');
    inst.drag = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
  });
  el.addEventListener('pointermove', (e) => {
    const d = inst.drag;
    if (!d || d.id !== e.pointerId || reduced()) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) > 6) {
      d.moved = true;
      el.dataset.dragging = '';
    }
    if (d.moved) {
      el.style.transform = `translate(${dx}px, ${dy}px) rotate(${(dx * 0.04).toFixed(2)}deg) scale(0.97, 1.05)`;
      render(inst);
    }
  });
  const end = (e: PointerEvent) => {
    const d = inst.drag;
    if (!d || d.id !== e.pointerId) return;
    inst.drag = null;
    delete el.dataset.dragging;
    if (d.moved) {
      el.classList.add('sw-release');
      el.style.transform = '';
      render(inst);
    } else if (e.type === 'pointerup') {
      setTemp(inst, 'senang', TAP_HAPPY_MS);
    }
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

function init(): void {
  document.querySelectorAll<HTMLElement>('[data-sobi]').forEach((el) => {
    if (el.dataset.sobiReady) return;
    el.dataset.sobiReady = 'true';
    const inst: Instance = {
      el,
      base: (el.dataset.mood as Mood) || 'netral',
      temp: null,
      look: { x: 0, y: 0 },
      drag: null,
    };
    instances.push(inst);
    scheduleBlink(inst);
    if (el.dataset.interactive === 'true') bindInteractive(inst);
    render(inst);
  });
}

function applyState(state: SobiState): void {
  appMood = STATE_TO_MOOD[state] === 'netral' ? null : STATE_TO_MOOD[state];
  wake();
  for (const inst of instances) render(inst);
  if (typeof window.__sobiUpdateBubble === 'function') {
    window.__sobiUpdateBubble(BUBBLE_TEXT[state] ?? BUBBLE_TEXT.idle);
  }
}

if (typeof window !== 'undefined' && !window.setSobiState) {
  window.setSobiState = applyState;
  window.addEventListener('sobi:state', (e: Event) => {
    const detail = (e as CustomEvent<SobiState>).detail;
    if (detail) applyState(detail);
  });
  window.addEventListener(
    'pointermove',
    (e) => {
      pointer = { x: e.clientX, y: e.clientY };
      wake();
      schedule();
    },
    { passive: true },
  );
  window.addEventListener('scroll', () => schedule(), { passive: true });
  document.addEventListener('visibilitychange', () => schedule());
  window.setInterval(() => {
    if (document.hidden || appMood || Date.now() - lastActivity < SLEEP_AFTER_MS) return;
    for (const inst of instances) {
      if (inst.el.dataset.interactive === 'true' && !inst.temp && !inst.drag) setTemp(inst, 'tidur');
    }
  }, 1000);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  document.addEventListener('astro:page-load', init);
}

// TypeScript global augmentation so window.setSobiState / window.__sobiUpdateBubble are typed.
declare global {
  interface Window {
    setSobiState?: (state: SobiState) => void;
    /** Registered by SobiLauncher to update speech bubble DOM */
    __sobiUpdateBubble?: (text: string) => void;
    /** Registered by SobiChat to open the chat panel */
    openSobiChat?: () => void;
    /** Registered by SobiChat to close the chat panel */
    closeSobiChat?: () => void;
  }
}
