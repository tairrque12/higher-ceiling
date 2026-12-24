import { useEffect, useState } from "react";
import { onMotionChange, still } from "@/site/motion";
import { launch } from "./content";
import { drawn, FLOOR, markY, progress, reach, STUDENT_X, studentHeight } from "./pose";

const INK = "#1c1a18", PENCIL = "#4a4d55", SKIN = "#7d4a2b", SKIN_M = "#a5673f";

/** 600 units tall, feet at 0. What the student wears changes with the year; the person doesn't. */
function Student({ year }: { year: number }) {
  const legs = ["#33507d", "#9a7b4f", "#22252e", "#2b3350"][year]!;
  const top = ["#f0603f", "#2f6fb3", "#146350", "#ffffff"][year]!;
  const shade = ["#d44a2c", "#245a93", "#0e4b3c", "#dfe5ea"][year]!;
  return (
    <g>
      {/* arm behind, hanging */}
      <path d="M-62-470q-26 74-22 172" fill="none" stroke={shade} strokeWidth="38" strokeLinecap="round" />
      <circle cx="-83" cy="-276" r="17" fill={SKIN} />
      <path d="M-54-300-50-26h42l6-216 8 216h42l6-274Z" fill={legs} />
      <path d="M2-242V-120" stroke={INK} strokeOpacity=".25" strokeWidth="4" />
      {year === 1
        ? <path d="M-54-40h48v26q0 14-14 14h-46q-8-14 12-20ZM6-40h48v20q20 6 12 20H20Q6 0 6-14Z" fill="#6b4022" />
        : <><path d="M-52-32h44v24h-58q0-16 14-18ZM6-32h44v6q14 2 14 18H6Z" fill={year === 0 ? "#2456a6" : INK} /><path d="M-68-9h62V0h-62ZM4-9h62V0H4Z" fill={year === 0 ? "#fff" : "#000"} /></>}
      {year === 2
        ? <path d="M-70-484q70-26 140 0l26 384q-96 26-192 0Z" fill={top} />
        : <path d="M-72-478q72-34 144 0 6 90-10 200-62 18-124 0-16-110-10-200Z" fill={top} />}
      <path d="M-18-526h36v40Q0-466-18-486Z" fill="#6a3c22" />
      {year === 0 && <>
        <path d="M-46-492q46 44 92 0 6 26-14 40-32 18-64 0-20-14-14-40Z" fill={shade} />
        <path d="M-13-452v40M13-452v34" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        <path d="M-40-352h80l12 50h-104Z" fill={shade} />
        <path d="M-52-482q-8 80-2 150M52-482q8 80 2 150" fill="none" stroke="#ffd166" strokeWidth="15" strokeLinecap="round" />
      </>}
      {year === 1 && <>
        <path d="M-66-480q16-10 38-14l14 218h-44q-14-108-8-204ZM66-480q-16-10-38-14L14-276h44q14-108 8-204Z" fill="#ff9a2e" />
        <path d="M-66-376h56M66-376H10M-62-318h50M62-318H12" stroke="#fff4b8" strokeWidth="13" />
        <path d="M-22-494 0-466l22-28" fill="none" stroke={shade} strokeWidth="9" />
      </>}
      {year === 2 && <>
        <path d="M-34-496 0-440l34-56 18 8-28 190H8L0-420l-8 122h-16l-28-190Z" fill="#ffd166" />
        <path d="M0-420v330" stroke={shade} strokeWidth="5" />
      </>}
      {year === 3 && <>
        <path d="M-24-498 0-464l24-34 12 10-22 38L0-464l-14 14-22-38Z" fill="#c9d3da" />
        <path d="M-22-486-4-392M22-486 4-392" stroke="#f0603f" strokeWidth="6" />
        <path d="M-20-394h40v54h-40Z" fill="#fff" stroke={INK} strokeWidth="3" /><circle cy="-374" r="9" fill={SKIN} /><path d="M-11-352h22" stroke={INK} strokeWidth="4" />
        <path d="M-60-284q60 16 120 0v14q-60 16-120 0Z" fill={INK} />
      </>}
      {/* near arm: holds what this year is about */}
      <path d="M64-466q30 66 22 104l-8 62" fill="none" stroke={top === "#ffffff" ? "#eef2f5" : top} strokeWidth="38" strokeLinecap="round" strokeLinejoin="round" />
      {year === 1 && <><path d="M54-268q4-52 50-52t50 52Z" fill="#ffc21f" /><path d="M46-268h116v11H46Z" fill="#d99a16" /><path d="M98-322h12v54H98Z" fill="#d99a16" /></>}
      {year === 2 && <><path d="m34-264 60-26 62 26-62 26Z" fill="#0b3d31" /><path d="M94-264 60-230v28" fill="none" stroke="#ffd166" strokeWidth="5" /></>}
      {year === 3 && <><path d="M62-262q0-26 20-26t20 26" fill="none" stroke="#6b4022" strokeWidth="7" /><path d="M34-262h98v74H34Z" fill="#a5642f" /><path d="M34-232h98" stroke="#6b4022" strokeWidth="5" /><path d="M76-238h14v14H76Z" fill="#ffd166" /></>}
      <circle cx="79" cy="-280" r="17" fill={SKIN} />
      {/* head */}
      <circle cx="-38" cy="-552" r="9" fill={SKIN} /><circle cx="38" cy="-552" r="9" fill={SKIN} />
      <path d="M-37-566q0-26 37-26t37 26v20q-4 42-37 46-33-4-37-46Z" fill={SKIN} />
      <path d="M-39-556q-6-44 39-44t39 44q-5-14-9-19-30 7-60 0-4 5-9 19Z" fill="#1d1210" />
      <path d="M-24-562q8-6 16-2M8-564q8-4 16 2" fill="none" stroke="#1d1210" strokeWidth="4" strokeLinecap="round" />
      <circle cx="-15" cy="-551" r="3.800" fill="#1d1210" /><circle cx="15" cy="-551" r="3.800" fill="#1d1210" />
      <path d="M-2-546q-5 10 2 11" fill="none" stroke="#5b3019" strokeWidth="3" strokeLinecap="round" />
      <path d="M-13-525q13 11 26 0Z" fill="#fff" stroke="#5b3019" strokeWidth="2.500" strokeLinejoin="round" />
    </g>
  );
}

function Mentor() {
  return (
    <g>
      <path d="M-66-464q-34 70-18 128l40 34" fill="none" stroke="#74305a" strokeWidth="38" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-58-300-46-26h40l8-214 8 214h40l8-274Z" fill="#5b2a4a" />
      <path d="M-50-30h46V0h-60q-2-18 14-22ZM10-30h44v8q16 4 14 22H10Z" fill="#3b1a10" />
      <path d="M-74-476q74-34 146 0 8 92-6 206-66 20-134 0-14-114-6-206Z" fill="#fff" />
      <path d="M-74-476q20-12 44-16l10 224q-28 0-52-8-10-108-2-200ZM72-476q-20-12-42-16l-8 224q26 0 48-8 10-108 2-200Z" fill="#fff" stroke="#e3dccf" strokeWidth="3" />
      <path d="M-74-476q20-12 44-16l10 226q-30 2-54-10-10-108 0-200ZM72-476q-20-12-42-16l-8 226q28 2 50-10 10-108 0-200Z" fill="#8c3d6b" />
      <path d="M-16-524h34v38Q1-468-16-486Z" fill="#8c5430" />
      <path d="M-46-560q-10-48 46-50 52 0 50 52 0 60 12 92-26 12-44 0h-44q-20 10-40-4 24-40 20-90Z" fill="#2a1a16" />
      <path d="M-33-566q0-26 38-26t36 28v18q-4 42-34 46-34-4-40-46Z" fill={SKIN_M} />
      <path d="M-36-552q-4-44 40-46 34 0 38 40-24-2-40-22-14 22-38 28Z" fill="#2a1a16" />
      <path d="M0-563q8-6 15-2M23-565q7-3 13 3" fill="none" stroke="#2a1a16" strokeWidth="3.500" strokeLinecap="round" />
      <circle cx="9" cy="-552" r="3.600" fill="#1d1210" /><circle cx="29" cy="-552" r="3.600" fill="#1d1210" />
      <path d="M6-528q12 11 24 0" fill="none" stroke="#6d3a1e" strokeWidth="4" strokeLinecap="round" />
      <circle cx="-30" cy="-532" r="5" fill="#ffd166" />
    </g>
  );
}

function View() {
  return (
    <g>
      <path d="M650-1600h1200V900H650Z" fill="#a9defa" />
      <circle cx="838" cy="300" r="44" fill="#fff" />
      <path d="M650 560q70-60 150-34t400-30v360H650Z" fill="#8fd0a0" />
      <path d="M690 500h70v62h-70Z" fill="#f0603f" /><path d="m682 502 43-34 43 34Z" fill="#8c2f1d" /><path d="M716 530h18v32h-18Z" fill="#fff" />
      <path d="M786 470h62v84h-62Z" fill="#fff" /><path d="M796 482h14v14h-14ZM822 482h14v14h-14ZM796 508h14v14h-14ZM822 508h14v14h-14Z" fill="#2f6fb3" />
      <path d="M868 498h90v62h-90Z" fill="#ffd166" /><path d="M862 498h100v16H862Z" fill="#146350" />
      <path d="M650 640q120-90 560-60v320H650Z" fill="#4fae74" />
      <path d="M664 900q26-150 96-236 40-52 22-98h26q26 60-10 112-48 90-34 222Z" fill="#ffe9bd" />
    </g>
  );
}

/** The frame, the student who grows, and the mentor who makes the mark. */
export function Doorway() {
  const [q, setQ] = useState(0);
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const middles = [...document.querySelectorAll("[data-stage]")].map((el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; });
      const next = progress(middles, innerHeight * (innerWidth < 1000 ? 0.76 : 0.56));
      setQ(still() ? Math.round(next) : Math.round(next * 400) / 400);
    };
    const ask = () => { frame ||= requestAnimationFrame(read); };
    ask();
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    const off = onMotionChange(ask);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", ask); removeEventListener("resize", ask); off(); };
  }, []);
  const { shoulder, elbow, hand } = reach(q);
  const year = Math.round(q);
  const door = 158 - q * 42;
  return (
    <svg className="doorway" viewBox="0 0 900 900" aria-hidden="true">
      <path d={`M-4000 ${FLOOR - 46}H480v46H-4000Z`} fill="#fff" /><path d={`M-4000 ${FLOOR - 46}H480v5H-4000Z`} fill="#e6c98a" />
      <View />
      <path d={`M1900 -1600H${900 - door}V${FLOOR + 22}L900 ${FLOOR}H1900Z`} fill="#2456a6" />
      <path d={`M${900 - door} -1600h9V${FLOOR + 21}h-9Z`} fill="#173c78" /><circle cx={900 - door + 28} cy="500" r="11" fill="#ffd166" />
      <path d={`M-4000 ${FLOOR}H4900v1200H-4000Z`} fill="#c98442" /><path d={`M-4000 ${FLOOR}H4900v5H-4000Z`} fill="#9c6029" />
      <path d={`M474-1600h192V${FLOOR + 6}H474Z`} fill="#fff" /><path d={`M474-1600h9V${FLOOR + 6}h-9Z`} fill="#eadfc8" /><path d={`M654-1600h12V${FLOOR + 6}h-12Z`} fill="#d5dcdf" />
      <g className="pencil">
        <text x="506" y="150" fontSize="42">how high?</text>
        <path className="ink-line" d="M560 116q4-32 2-66m-14 18q8-10 14-20 6 12 16 18" />
        {launch.stages.map((stage, i) => {
          const d = drawn(i, q);
          return (
            <g key={stage.mark} style={{ opacity: d === 0 ? 0 : 1 }}>
              <path className="ink-line" pathLength="1" strokeDasharray="1 1" strokeDashoffset={1 - d} d={`M488 ${markY(i)}q74-3 158 1`} />
              <text x="547" y={markY(i) - 8} fontSize="30" style={{ opacity: d }}>{stage.mark}</text>
            </g>
          );
        })}
      </g>
      <ellipse cx={STUDENT_X} cy={FLOOR + 6} rx="82" ry="9" fill="#9c6029" /><ellipse cx="272" cy={FLOOR + 8} rx="84" ry="9" fill="#9c6029" />
      <g transform={`translate(272 ${FLOOR + 6}) scale(.975)`}><Mentor /></g>
      {[0, 1, 2, 3].map((y) => (
        <g key={y} className="outfit" data-on={y === year ? "" : undefined} transform={`translate(${STUDENT_X} ${FLOOR + 6}) scale(${studentHeight(q) / 600})`}><Student year={y} /></g>
      ))}
      <path d={`M${hand.x + 6} ${hand.y + 3}h86`} stroke="#ffb400" strokeWidth="9" /><path d={`M${hand.x + 92} ${hand.y - 1.500}l17 4.500-17 4.500Z`} fill={PENCIL} />
      <path d={`M${shoulder.x} ${shoulder.y}L${elbow.x} ${elbow.y}L${hand.x - 14} ${hand.y + 8}`} fill="none" stroke="#a24b7d" strokeWidth="35" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={hand.x} cy={hand.y + 4} r="17" fill={SKIN_M} />
    </svg>
  );
}
