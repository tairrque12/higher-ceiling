/** Scale figures, seen from behind, looking at what's ahead. Drawn 360 units tall. */
export function Student() {
  return (
    <svg className="fig" viewBox="0 0 140 360" aria-hidden="true">
      <path d="M40 338q14-7 26 2v14q0 4-5 4H37q-5 0-5-5 0-10 8-15ZM100 338q-14-7-26 2v14q0 4 5 4h24q5 0 5-5 0-10-8-15Z" fill="#fff" />
      <path d="M36 200 41 342h24l5-108 5 108h24l5-142Z" fill="#2a2f6b" />
      <path d="M37 98Q19 108 17 142l-3 58q0 13 8 13t10-13l10-66ZM103 98q18 10 20 44l3 58q0 13-8 13t-10-13l-10-66Z" fill="#2f8fe0" />
      <circle cx="22" cy="214" r="8" fill="#7a4326" /><circle cx="118" cy="214" r="8" fill="#7a4326" />
      <path d="M38 96q32-16 64 0 9 8 7 36l-2 80q-37 12-74 0l-2-80q-2-28 7-36Z" fill="#4fb0ff" />
      <path d="M61 62h18v24H61z" fill="#6a3820" />
      <path d="M44 92q26-18 52 0-4 14-26 14T44 92Z" fill="#2f8fe0" />
      <ellipse cx="70" cy="46" rx="19" ry="25" fill="#7a4326" />
      <path d="M44 38q0-30 26-30t26 30q0 26-14 30-12 4-24 0-14-4-14-30Z" fill="#23100f" />
      <rect x="42" y="106" width="56" height="86" rx="17" fill="#ffc02e" />
      <path d="M50 150h40v24q0 10-10 10H60q-10 0-10-10Z" fill="#e89a0c" />
      <path d="M60 107q0-10 10-10t10 10" fill="none" stroke="#e89a0c" strokeWidth="4" />
    </svg>
  );
}

export function Mentor() {
  return (
    <svg className="fig" viewBox="0 0 150 380" aria-hidden="true">
      <path d="M46 360q12-6 25 2v11q0 4-5 4H42q-5 0-5-5 0-8 9-12ZM104 360q-12-6-25 2v11q0 4 5 4h24q5 0 5-5 0-8-9-12Z" fill="#3b0a1c" />
      <path d="M40 206 45 364h25l5-124 5 124h25l5-158Z" fill="#5a1530" />
      <path d="M41 100q-20 9-23 46l-4 62q0 13 8 13t10-13l12-70ZM109 100q20 9 23 46l4 62q0 13-8 13t-10-13l-12-70Z" fill="#e9dccf" />
      <circle cx="22" cy="222" r="8.500" fill="#5b2f1c" /><circle cx="128" cy="222" r="8.500" fill="#5b2f1c" />
      <path d="M42 98q33-14 66 0 9 9 8 38l-3 82q-38 10-76 0l-3-82q-1-29 8-38Z" fill="#fff8ef" />
      <path d="M66 62h18v30q-9 6-18 0z" fill="#4d2716" />
      <ellipse cx="75" cy="44" rx="20" ry="26" fill="#5b2f1c" />
      <path d="M50 42Q48 10 75 10t25 32q2 30 4 52-6 7-12 1-4 7-10 2-7 6-14 0-6 5-10-2-6 6-12-1 2-22 4-52Z" fill="#23100f" />
    </svg>
  );
}
