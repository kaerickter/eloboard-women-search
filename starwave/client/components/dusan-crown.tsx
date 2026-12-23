'use client';

import { useEffect, useState } from 'react';

const medals = [
  { top: '#fff6a1', main: '#f6b900', shade: '#b97800', jewel: '#fff3b8' },
  { top: '#ffffff', main: '#c7d1e4', shade: '#8491ac', jewel: '#f8fcff' },
  { top: '#ffd8a4', main: '#cd824b', shade: '#8a4b2f', jewel: '#ffe6c7' },
];

export function DusanCrown({ place }: { place: number }) {
  const medal = medals[place - 1];
  if (!medal) return <span className="font-black">{place}</span>;
  return <svg viewBox="0 0 44 44" className="size-9 drop-shadow-[0_2px_2px_rgba(0,0,0,.4)]" role="img" aria-label={`${place}위 ${['금', '은', '동'][place - 1]} 왕관`}>
    <path d="M4 13 12 19 22 6 32 19 40 13 36 32 8 32Z" fill={medal.main} stroke={medal.shade} strokeWidth="2" strokeLinejoin="round" />
    <path d="M4 13 12 19 22 6 22 29 8 29Z" fill={medal.top} opacity=".65" />
    <path d="M22 6 32 19 40 13 36 29 22 29Z" fill={medal.shade} opacity=".35" />
    <path d="M8 30h28v7H8z" fill={medal.main} stroke={medal.shade} strokeWidth="2" rx="2" />
    <circle cx="4" cy="12" r="2.5" fill={medal.jewel} /><circle cx="22" cy="6" r="3" fill={medal.jewel} /><circle cx="40" cy="12" r="2.5" fill={medal.jewel} />
    <path d="m22 17 4 5-4 5-4-5z" fill={medal.jewel} stroke={medal.shade} strokeWidth="1" />
    <text x="22" y="36" textAnchor="middle" fill="#292040" stroke="#292040" strokeWidth=".15" fontSize="8" fontWeight="900">{place}</text>
  </svg>;
}

export function DusanProfile({ name, profile }: { name: string; profile?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [profile]);
  return <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-white/70 bg-[#e6e0fa] text-[#372b79] shadow-sm">
    {profile && !failed ? <img src={profile} alt="" className="size-full object-cover" onError={() => setFailed(true)} /> : <span className="text-sm font-black">{name.slice(0, 1)}</span>}
  </span>;
}
