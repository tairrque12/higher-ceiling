import type { ReactNode } from "react";

type Look = { x: number; s?: number; skin: string; hair: ReactNode; top: string; legs: string; children?: ReactNode; under?: ReactNode; arms?: ReactNode };

/** A person facing us, feet at y=400 of the scene. Drawn about 250 units tall. */
function Person({ x, s = 1, skin, hair, top, legs, children, under, arms }: Look) {
  return (
    <g transform={`translate(${x} 400) scale(${s})`}>
      <path d="M-27-112-24-6h20L0-82 4-6h20l3-106Z" fill={legs} />
      <path d="M-26-8h22v8h-28q0-7 6-8ZM26-8H4v8h28q0-7-6-8Z" fill="#2b0712" />
      {arms ?? <><path d="M-30-186q-14 6-16 28l-3 42q0 9 7 9t8-9l9-44ZM30-186q14 6 16 28l3 42q0 9-7 9t-8-9l-9-44Z" fill={top} /><circle cx="-42" cy="-106" r="7" fill={skin} /><circle cx="42" cy="-106" r="7" fill={skin} /></>}
      <path d="M-30-187q30-12 60 0 6 6 5 26l-4 57q-31 8-62 0l-4-57q-1-20 5-26Z" fill={top} />
      {under}
      <path d="M-8-206H8v18q-8 7-16 0Z" fill={skin} />
      <ellipse cy="-223" rx="19" ry="23" fill={skin} />
      <circle cx="-7" cy="-224" r="2" fill="#2b0712" /><circle cx="7" cy="-224" r="2" fill="#2b0712" />
      <path d="M-6-213q6 6 12 0" fill="none" stroke="#2b0712" strokeWidth="2" strokeLinecap="round" />
      {hair}
      {children}
    </g>
  );
}

const DARK = "#7a4326", DEEP = "#5b2f1c", MID = "#b57447", LIGHT = "#e2ab82", INK = "#2b0712";
const Sun = ({ x, y }: { x: number; y: number }) => <circle cx={x} cy={y} r="34" fill="#fff0d2" />;

const scenes: Record<string, ReactNode> = {
  college: <>
    <Sun x={64} y={78} />
    <path d="M0 330q90-50 190-30t210-20v120H0Z" fill="#5fae6b" />
    <path d="M150 190h210v130H150Z" fill="#c9462f" /><path d="M140 190 255 118l115 72Z" fill="#fff0d2" /><path d="M150 190h210v14H150Z" fill="#a81f2a" />
    {[172, 214, 280, 322].map((x) => <path key={x} d={`M${x} 204h18v116h-18Z`} fill="#fff0d2" />)}
    <path d="M240 236h32v84h-32Z" fill={INK} />
    <path d="M238 320h36l60 80H170Z" fill="#ffd9a8" />
    <path d="M36 226h10v120H36Z" fill={DEEP} /><circle cx="41" cy="206" r="46" fill="#3f8f55" /><circle cx="64" cy="230" r="30" fill="#4c9f61" />
    <Person x={148} skin={DARK} top="#ffc02e" legs="#2a2f6b" hair={<path d="M-24-226q-6-30 24-30t24 30q4 26-2 40-8-2-6-18 0-22-5-32-22 4-26-2-6 14-5 34 2 16-6 18-6-14-4-40Z" fill="#23100f" />}>
      <path d="M12-168h32l4 44H16Z" fill="#a81f2a" /><path d="M16-164h26l3 6H17Z" fill="#fff" />
    </Person>
  </>,
  trade: <>
    <path d="M0 0h400v400H0Z" fill="#ffd18f" /><path d="M0 60h400v26H0ZM0 170h400v18H0Z" fill="#e8892f" />
    <path d="M52 0h26v400H52ZM322 0h26v400h-26Z" fill="#c4602a" /><path d="m78 86 60 84h-22L78 118ZM322 86l-60 84h22l38-52Z" fill="#c4602a" />
    <path d="M0 352h400v48H0Z" fill="#8f3d28" />
    <path d="M220 282h180v20H220ZM240 302h16v98h-16ZM350 302h16v98h-16Z" fill={INK} /><path d="M236 262h134v20H236Z" fill="#4f6d8f" />
    <circle cx="248" cy="260" r="58" fill="#fff0d2" opacity=".55" /><circle cx="248" cy="260" r="22" fill="#fff" />
    <path d="m248 260 34-52M248 260l58-26M248 260l-8-64M248 260l66 12M248 260l-38-46" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeDasharray="10 12" />
    <Person x={156} s={1.12} skin={MID} top="#2f6fb3" legs="#23456f" hair={<path d="M-24-226q-2-30 24-30t24 30l-3 4h-42Z" fill="#ffc02e" />}
      arms={<><path d="M-30-186q-14 6-16 28l-3 42q0 9 7 9t8-9l9-44ZM30-186q16 4 24 24l22 28q6 9-1 13t-13-3L30-150Z" fill="#2f6fb3" /><circle cx="70" cy="-126" r="10" fill="#e89a0c" /><circle cx="-42" cy="-106" r="9" fill="#e89a0c" /><path d="m70-130 26 12-4 6-26-10Z" fill={INK} /></>}>
      <path d="M-21-240h42v26q-4 20-21 20t-21-20Z" fill="#3b3f58" /><path d="M-13-232h26v13h-26Z" fill="#9ad8ff" />
    </Person>
  </>,
  job: <>
    <path d="M0 0h400v400H0Z" fill="#d9f0ea" /><path d="M0 344h400v56H0Z" fill="#8fc6bb" />
    <path d="M36 46h130v150H36Z" fill="#fff" /><path d="M46 56h110v130H46Z" fill="#9ad8ff" /><path d="M46 150q30-30 60-8t50-6v50H46Z" fill="#5fae6b" />
    <path d="M250 220h150v14H250ZM262 234h12v120h-12Z" fill="#fff" /><path d="M250 262h150v58H250Z" fill="#fff0d2" /><path d="M250 262h150v14H250Z" fill="#ff9cc2" /><path d="M330 236q40-14 70 0v26h-70Z" fill="#fff" />
    <path d="M334 60h52v92h-52Z" fill={INK} /><path d="M340 108h10l6-20 8 38 6-18h12" fill="none" stroke="#ffc02e" strokeWidth="4" />
    <Person x={204} s={1.15} skin={DEEP} top="#1f8f86" legs="#1a7a72" hair={<><circle cy="-254" r="14" fill="#23100f" /><path d="M-21-226q-2-26 21-26t21 26q-8-12-21-12t-21 12Z" fill="#23100f" /></>}
      under={<path d="m-9-190 9 16 9-16" fill="none" stroke="#fff" strokeWidth="4" />}>
      <path d="M-16-192q0 34 14 38" fill="none" stroke={INK} strokeWidth="3.500" /><circle cx="0" cy="-153" r="5" fill="#ffc02e" />
      <path d="M22-152h32v46H22Z" fill="#a81f2a" /><path d="M26-146h24v36H26Z" fill="#fff" />
    </Person>
  </>,
  military: <>
    <path d="M0 0h400v400H0Z" fill="#ffd9b8" /><Sun x={318} y={210} />
    <path d="M0 292q100-44 210-22t190-16v146H0Z" fill="#a9a071" /><path d="M0 344h400v56H0Z" fill="#77734f" />
    <path d="M196 206q8-34 60-34h144v66H232q-36-2-36-32Z" fill="#5d6b4c" /><path d="M212 190h34v14h-42Z" fill="#9ad8ff" /><path d="M330 172V92h40l30 80Z" fill="#4a573c" /><path d="M262 212h138v14H262Z" fill="#4a573c" /><path d="M292 238h10v110h-10ZM360 238h10v110h-10Z" fill={INK} /><circle cx="297" cy="350" r="14" fill={INK} /><circle cx="365" cy="350" r="14" fill={INK} />
    <Person x={152} s={1.15} skin={LIGHT} top="#66734f" legs="#5b6747" hair={<><path d="M-22-228q0-24 22-24t22 24Z" fill="#4a573c" /><path d="M-24-231h48l5 7h-58Z" fill="#3e4a32" /></>}>
      <path d="M-24-172h18v14h-18ZM6-172h18v14H6Z" fill="#56623f" /><path d="M-32-116q32 8 64 0v9q-32 8-64 0Z" fill="#3e4a32" />
    </Person>
  </>,
  business: <>
    <path d="M0 0h400v400H0Z" fill="#ffb9a0" /><path d="M0 356h400v44H0Z" fill="#c9836d" />
    <path d="M34 84h332v272H34Z" fill="#7b2440" /><path d="M54 176h128v132H54Z" fill="#fff0d2" /><path d="M252 176h92v180h-92Z" fill={INK} /><path d="M262 186h72v96h-72Z" fill="#ffd18f" />
    <path d="M68 268h100v10H68Z" fill="#c4602a" /><circle cx="88" cy="254" r="14" fill="#e89a0c" /><circle cx="118" cy="254" r="14" fill="#f14f34" /><circle cx="148" cy="254" r="14" fill="#e89a0c" />
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d={`M${24 + i * 44} 118h44v40a22 20 0 0 1-44 0Z`} fill={i % 2 ? "#fff" : "#ffc02e"} />)}
    <path d="M276 212h46v24h-46Z" fill="#fff" /><path d="M282 224h34" stroke="#a81f2a" strokeWidth="6" />
    <Person x={208} s={1.08} skin={MID} top="#fff" legs="#2a2f6b" hair={<><path d="M-21-228q-4-26 21-26t21 26q-10-10-21-10t-21 10Z" fill="#3a1a10" /><path d="M-17-212q2 16 17 16t17-16q-6 6-17 5t-17-5Z" fill="#3a1a10" /></>}
      under={<><path d="M-20-164h40v62q-20 6-40 0Z" fill="#1f8f86" /><path d="m-20-164 6-26M20-164l-6-26" stroke="#1f8f86" strokeWidth="5" /></>} />
  </>,
};

export function Place({ id }: { id: string }) {
  return <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">{scenes[id]}</svg>;
}

/** What students earn, as objects. */
export function Tool({ index }: { index: number }) {
  const art = [
    <><path d="M24 24h92v62H24Z" fill={INK} /><path d="M30 30h80v50H30Z" fill="#9ad8ff" /><path d="M30 80V62l30-16 24 14 26-20v40Z" fill="#ffc02e" /><path d="M10 88h120l-8 12H18Z" fill="#a81f2a" /></>,
    <><path d="M30 14h80v92H30Z" fill="#fff0d2" stroke={INK} strokeWidth="4" /><path d="M44 34h52M44 48h52M44 62h30" stroke={INK} strokeWidth="5" /><path d="m84 82-6 32 14-8 14 8-6-32Z" fill="#a81f2a" /><circle cx="92" cy="78" r="16" fill="#ffc02e" /></>,
    <><path d="M44 16 18 32l-8 74h26V60v50h68V60v46h26l-8-74-26-16-26 22Z" fill="#2a2f6b" /><path d="M54 18h32L70 60Z" fill="#fff" /><path d="m66 30-6 40 10 12 10-12-6-40Z" fill="#f14f34" /></>,
    <><path d="M50 30q0-16 20-16t20 16" fill="none" stroke={INK} strokeWidth="8" /><path d="M14 32h112v72H14Z" fill="#f14f34" /><path d="M14 58h112v9H14Z" fill="#a81f2a" /><path d="M58 50h24v26H58Z" fill="#ffc02e" /></>,
  ];
  return <svg viewBox="0 0 140 120" aria-hidden="true">{art[index]}</svg>;
}
