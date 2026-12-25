// Decor — the floating clay diorama objects from the art-direction
// reference: a speckled stone donut, a glowing orb, glossy emerald
// leaves, a tangerine fruit and river pebbles. Pure inline SVG
// (CSP-safe, no images): radial gradients give the 3D clay look, a
// wrapper div owns the slow GPU drift (.clay-drift in globals.css).
// Decorative only: aria-hidden, pointer-events none, reduced-motion safe.

type WrapProps = {
  className?: string; // positioning + size (e.g. "absolute left-4 top-6 w-28")
  drift?: string; // --drift-rot value, e.g. "-8deg"
  time?: string; // --drift-t value, e.g. "11s"
};

function Object3D({ className = "", drift = "-3deg", time = "9s", children }: WrapProps & { children: React.ReactNode }) {
  return (
    <div
      aria-hidden="true"
      className={`clay-drift pointer-events-none absolute select-none ${className}`}
      style={{ "--drift-rot": drift, "--drift-t": time } as React.CSSProperties}
    >
      {children}
    </div>
  );
}

/* ---------- speckled stone donut / torus ---------- */
export function StoneDonut(p: WrapProps & { id?: string }) {
  const g = p.id ?? "sd";
  return (
    <Object3D {...p}>
      <svg viewBox="0 0 120 120" className="h-auto w-full drop-shadow-[0_18px_28px_rgba(60,50,40,0.35)]">
        <defs>
          <radialGradient id={`${g}-face`} cx="34%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#cfc9c2" />
            <stop offset="55%" stopColor="#a8a19a" />
            <stop offset="100%" stopColor="#7c756e" />
          </radialGradient>
          <radialGradient id={`${g}-hole`} cx="40%" cy="32%" r="75%">
            <stop offset="0%" stopColor="#5d564f" />
            <stop offset="100%" stopColor="#3d3733" />
          </radialGradient>
        </defs>
        <path
          d="M60 8c30 0 52 17 52 38S90 84 60 84 8 67 8 46 30 8 60 8Zm0 22c-16 0-28 7-28 16s12 16 28 16 28-7 28-16-12-16-28-16Z"
          fill={`url(#${g}-face)`}
          fillRule="evenodd"
        />
        <ellipse cx="60" cy="46" rx="30" ry="17" fill={`url(#${g}-hole)`} />
        <ellipse cx="60" cy="46" rx="30" ry="17" fill="none" stroke="#8d857d" strokeWidth="2.5" strokeOpacity="0.6" />
        <ellipse cx="46" cy="24" rx="16" ry="7" fill="#fff" opacity="0.28" transform="rotate(-18 46 24)" />
        <circle cx="38" cy="52" r="1.6" fill="#6b645d" opacity="0.8" />
        <circle cx="80" cy="30" r="1.3" fill="#6b645d" opacity="0.7" />
        <circle cx="88" cy="56" r="1.7" fill="#6b645d" opacity="0.75" />
        <circle cx="55" cy="66" r="1.2" fill="#6b645d" opacity="0.6" />
        <circle cx="72" cy="20" r="1" fill="#6b645d" opacity="0.55" />
      </svg>
    </Object3D>
  );
}

/* ---------- luminous white orb ---------- */
export function GlowOrb(p: WrapProps & { id?: string }) {
  const g = p.id ?? "go";
  return (
    <Object3D {...p}>
      <svg viewBox="0 0 120 120" className="h-auto w-full">
        <defs>
          <radialGradient id={`${g}-halo`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff8ec" stopOpacity="0.85" />
            <stop offset="45%" stopColor="#f7eedd" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#f7eedd" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${g}-core`} cx="38%" cy="32%" r="75%">
            <stop offset="0%" stopColor="#fffdf8" />
            <stop offset="60%" stopColor="#f3ece1" />
            <stop offset="100%" stopColor="#d9d0c2" />
          </radialGradient>
        </defs>
        <circle cx="60" cy="60" r="58" fill={`url(#${g}-halo)`} />
        <circle cx="60" cy="60" r="26" fill={`url(#${g}-core)`} className="drop-shadow-[0_14px_22px_rgba(60,50,40,0.28)]" />
        <ellipse cx="52" cy="49" rx="9" ry="5" fill="#fff" opacity="0.85" transform="rotate(-20 52 49)" />
      </svg>
    </Object3D>
  );
}

/* ---------- glossy emerald leaf ---------- */
export function Leaf(p: WrapProps & { id?: string }) {
  const g = p.id ?? "lf";
  return (
    <Object3D {...p}>
      <svg viewBox="0 0 120 120" className="h-auto w-full drop-shadow-[0_16px_24px_rgba(4,60,38,0.35)]">
        <defs>
          <linearGradient id={`${g}-blade`} x1="0%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor="#5fbf85" />
            <stop offset="45%" stopColor="#2e8b57" />
            <stop offset="100%" stopColor="#1e7a4c" />
          </linearGradient>
          <linearGradient id={`${g}-sheen`} x1="0%" y1="0%" x2="100%" y2="60%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M30 96C22 60 40 22 92 14c6 46-20 82-62 82Z" fill={`url(#${g}-blade)`} />
        <path d="M30 96C22 60 40 22 92 14c6 46-20 82-62 82Z" fill={`url(#${g}-sheen)`} />
        <path d="M32 92C46 64 62 40 88 18" stroke="#1a5c39" strokeWidth="2.4" fill="none" strokeOpacity="0.7" strokeLinecap="round" />
        <path d="M44 74c-6-2-12-2-17 0M56 56c-6-2-12-2-17 0M68 40c-6-2-11-2-16 0" stroke="#1a5c39" strokeWidth="1.6" strokeOpacity="0.45" fill="none" strokeLinecap="round" />
        <path d="M30 96c-6 4-13 5-19 4 3-6 8-10 14-12Z" fill="#2e8b57" />
      </svg>
    </Object3D>
  );
}

/* ---------- tangerine fruit ---------- */
export function Tangerine(p: WrapProps & { id?: string }) {
  const g = p.id ?? "tg";
  return (
    <Object3D {...p}>
      <svg viewBox="0 0 120 120" className="h-auto w-full drop-shadow-[0_16px_26px_rgba(160,80,20,0.35)]">
        <defs>
          <radialGradient id={`${g}-skin`} cx="36%" cy="30%" r="78%">
            <stop offset="0%" stopColor="#f5a35c" />
            <stop offset="55%" stopColor="#e8863a" />
            <stop offset="100%" stopColor="#c96a22" />
          </radialGradient>
          <linearGradient id={`${g}-tleaf`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#52b98d" />
            <stop offset="100%" stopColor="#0e6e4a" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="68" r="42" fill={`url(#${g}-skin)`} />
        <ellipse cx="46" cy="52" rx="13" ry="8" fill="#ffd9ae" opacity="0.75" transform="rotate(-24 46 52)" />
        <path d="M60 26c-2-7 1-12 7-15 2 6 0 12-4 16Z" fill={`url(#${g}-tleaf)`} />
        <ellipse cx="60" cy="27" rx="4" ry="2.6" fill="#8a5a28" />
      </svg>
    </Object3D>
  );
}

/* ---------- river pebble ---------- */
export function Pebble(p: WrapProps & { id?: string }) {
  const g = p.id ?? "pb";
  return (
    <Object3D {...p}>
      <svg viewBox="0 0 120 120" className="h-auto w-full drop-shadow-[0_14px_22px_rgba(60,50,40,0.32)]">
        <defs>
          <radialGradient id={`${g}-stone`} cx="34%" cy="28%" r="80%">
            <stop offset="0%" stopColor="#c9c3bc" />
            <stop offset="60%" stopColor="#a49d95" />
            <stop offset="100%" stopColor="#7a736c" />
          </radialGradient>
        </defs>
        <ellipse cx="60" cy="66" rx="46" ry="36" fill={`url(#${g}-stone)`} />
        <ellipse cx="44" cy="50" rx="13" ry="7" fill="#fff" opacity="0.35" transform="rotate(-22 44 50)" />
        <circle cx="76" cy="80" r="1.6" fill="#6b645d" opacity="0.7" />
        <circle cx="52" cy="84" r="1.2" fill="#6b645d" opacity="0.6" />
        <circle cx="86" cy="58" r="1.1" fill="#6b645d" opacity="0.55" />
      </svg>
    </Object3D>
  );
}
