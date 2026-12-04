// "Mocha", the Focus Coffee calico cat mascot. Original artwork.
import type { SVGProps } from 'react';

const WHITE = '#FFFDF8';
const SHADE = '#F1E6D8';
const ORANGE = '#F2A04E';
const BROWN = '#6F4E37';
const INK = '#2D2A26';

function SleepyEyes({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  return (
    <g fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round">
      <path d={`M${x1 - 6} ${y}q6 5 12 0`} />
      <path d={`M${x2 - 6} ${y}q6 5 12 0`} />
    </g>
  );
}

/** Mocha napping inside a giant latte, with leaves and beans. 240×210 box. */
export function CatInCup({ awake = false, ...rest }: SVGProps<SVGSVGElement> & { awake?: boolean }) {
  return (
    <svg viewBox="0 0 240 210" aria-hidden="true" {...rest}>
      {/* leaves */}
      <g className="sway">
        <path d="M30 120c-18-30 4-58 26-62-2 22-4 44-26 62z" fill="#6DBF67" />
        <path d="M30 120c4-20 14-40 26-62" stroke="#3E8E41" strokeWidth="2" fill="none" />
        <path d="M44 90c-26-6-34-30-26-44 14 10 26 22 26 44z" fill="#8ED081" />
      </g>
      <g className="sway-rev">
        <path d="M210 112c18-30-4-56-26-60 2 22 4 42 26 60z" fill="#6DBF67" />
        <path d="M210 112c-4-20-14-38-26-60" stroke="#3E8E41" strokeWidth="2" fill="none" />
        <path d="M196 84c24-8 30-30 22-42-14 10-24 22-22 42z" fill="#8ED081" />
      </g>
      {/* saucer */}
      <ellipse cx="120" cy="190" rx="96" ry="14" fill="#E3D3C1" />
      <ellipse cx="120" cy="186" rx="90" ry="12" fill="#F7EFE6" />
      {/* cup back rim */}
      <ellipse cx="116" cy="108" rx="72" ry="20" fill="#EFE5DA" />
      {/* cat head */}
      <g className="breathe">
        <path d="M74 92l-6-34 26 18z" fill={ORANGE} />
        <path d="M76 86l-3-20 14 11z" fill="#FFC9A8" />
        <path d="M158 92l6-34-26 18z" fill={BROWN} />
        <path d="M156 86l3-20-14 11z" fill="#C79A82" />
        <ellipse cx="116" cy="98" rx="50" ry="38" fill={WHITE} />
        <path d="M72 90c4-20 22-32 40-32-6 10-8 22-4 34-14-6-26-6-36-2z" fill={ORANGE} />
        <path d="M160 88c-4-18-18-30-34-30 8 8 10 18 8 28 10-2 18-1 26 2z" fill={BROWN} />
        {awake ? (
          <g>
            <ellipse cx="100" cy="100" rx="5" ry="6" fill={INK} />
            <ellipse cx="132" cy="100" rx="5" ry="6" fill={INK} />
            <circle cx="102" cy="98" r="1.8" fill="#fff" />
            <circle cx="134" cy="98" r="1.8" fill="#fff" />
          </g>
        ) : (
          <SleepyEyes x1={100} x2={132} y={99} />
        )}
        <path d="M113 108l3 3 3-3z" fill="#E98A8A" />
        <path d="M116 111q-4 5-8 2M116 111q4 5 8 2" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="88" cy="112" rx="7" ry="4" fill="#FFB3B3" opacity="0.8" />
        <ellipse cx="144" cy="112" rx="7" ry="4" fill="#FFB3B3" opacity="0.8" />
        {/* paws on the rim */}
        <ellipse cx="88" cy="128" rx="12" ry="8" fill={WHITE} />
        <ellipse cx="144" cy="128" rx="12" ry="8" fill={WHITE} />
        <path d="M84 128v4M92 128v4M140 128v4M148 128v4" stroke={SHADE} strokeWidth="2" strokeLinecap="round" />
      </g>
      {/* cup front */}
      <path d="M44 112c0 0 4 64 72 64s72-64 72-64c-20 14-44 20-72 20s-52-6-72-20z" fill="#FFFFFF" />
      <path d="M50 130c8 26 30 42 66 42 22 0 40-6 52-18-10 16-30 26-52 26-38 0-60-22-66-50z" fill="#EDE3D7" />
      <path d="M186 120c22-6 34 6 30 22-4 16-20 20-36 16" fill="none" stroke="#F4EDE4" strokeWidth="12" strokeLinecap="round" />
      <path d="M186 120c22-6 34 6 30 22-4 16-20 20-36 16" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="80" cy="140" rx="8" ry="16" fill="#fff" opacity="0.8" transform="rotate(-20 80 140)" />
      {/* bean decal on the cup */}
      <ellipse cx="142" cy="150" rx="10" ry="14" transform="rotate(30 142 150)" fill="#7A4A2A" />
      <path d="M135 160c5-6 4-14 13-20" stroke="#4A2C18" strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* beans on the saucer */}
      <ellipse cx="44" cy="182" rx="9" ry="12" transform="rotate(60 44 182)" fill="#7A4A2A" />
      <ellipse cx="60" cy="188" rx="8" ry="11" transform="rotate(-40 60 188)" fill="#8B5532" />
    </svg>
  );
}

/** Mocha curled up asleep. Drawn in a 120×70 box (used inside the café scene too).
 *  With `lively`, Mocha occasionally lifts her head, looks around and dozes off again. */
export function SleepingCatShapes({ lively = false }: { lively?: boolean }) {
  return (
    <g>
      <ellipse cx="60" cy="62" rx="54" ry="7" fill="#000" opacity="0.12" />
      <path d="M100 52c14-2 16-16 6-20" fill="none" stroke={ORANGE} strokeWidth="9" strokeLinecap="round" />
      <ellipse cx="62" cy="44" rx="42" ry="20" fill={WHITE} />
      <path d="M40 30c10-8 30-10 44-2-8 6-28 8-44 2z" fill={ORANGE} />
      <path d="M82 34c8 0 16 6 18 14-8-2-14-6-18-14z" fill={BROWN} />
      <g className={lively ? 'breathe cat-sleep' : 'breathe'}>
        <path d="M18 34l-2-14 12 8z" fill={BROWN} />
        <path d="M40 30l4-13 6 12z" fill={ORANGE} />
        <ellipse cx="32" cy="42" rx="20" ry="16" fill={WHITE} />
        <path d="M14 38c2-10 10-14 18-14-2 6-2 10 0 14-8-2-14-2-18 0z" fill={BROWN} />
        <SleepyEyes x1={26} x2={42} y={42} />
        <path d="M33 48l2 2 2-2z" fill="#E98A8A" />
        <ellipse cx="20" cy="50" rx="4" ry="2.4" fill="#FFB3B3" opacity="0.8" />
      </g>
      {lively && (
        <g className="cat-awake">
          <path d="M16 26l-3-16 13 9z" fill={BROWN} />
          <path d="M40 22l5-14 6 13z" fill={ORANGE} />
          <ellipse cx="31" cy="34" rx="20" ry="16" fill={WHITE} />
          <path d="M13 30c2-10 10-14 18-14-2 6-2 10 0 14-8-2-14-2-18 0z" fill={BROWN} />
          <ellipse cx="25" cy="34" rx="2.6" ry="3.4" fill={INK} />
          <ellipse cx="39" cy="34" rx="2.6" ry="3.4" fill={INK} />
          <circle cx="26" cy="33" r="0.9" fill="#fff" />
          <circle cx="40" cy="33" r="0.9" fill="#fff" />
          <path d="M31 39l2 2 2-2z" fill="#E98A8A" />
          <path d="M33 41q-2 3-4 1M33 41q2 3 4 1" stroke={INK} strokeWidth="1.2" fill="none" strokeLinecap="round" />
          <ellipse cx="18" cy="41" rx="4" ry="2.4" fill="#FFB3B3" opacity="0.8" />
        </g>
      )}
      <ellipse cx="50" cy="58" rx="10" ry="5" fill={WHITE} />
    </g>
  );
}

export function SleepingCat(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 130 70" aria-hidden="true" {...props}>
      <SleepingCatShapes />
      <g fill="#6F4E37" fontFamily="Fredoka, sans-serif" fontWeight="700" className="zzz">
        <text x="104" y="22" fontSize="14">z</text>
        <text x="114" y="12" fontSize="10">z</text>
      </g>
    </svg>
  );
}
