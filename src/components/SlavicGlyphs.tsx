import React, { memo, useEffect, useRef } from 'react';
import { getMapLayout } from '../game/biomes';
import { MAP_HALF_SIZE, RELIC_DEFS } from '../game/constants';
import { AbilityId, HudSnapshot, RelicId } from '../game/types';

export const PortraitGlyph: React.FC<{ kind: string; compact?: boolean }> = ({ kind, compact = false }) => {
  const cls = compact ? 'w-9 h-9' : 'w-11 h-11 sm:w-14 sm:h-14';
  if (kind === 'voivode') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <defs>
          <radialGradient id="voivodeBg" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#2e2116" />
            <stop offset="100%" stopColor="#120c08" />
          </radialGradient>
        </defs>
        <rect width="64" height="64" fill="url(#voivodeBg)" />
        <path d="M12 56 C15 39 49 39 52 56" fill="#541712" stroke="#b6863f" strokeWidth="2" />
        <path d="M18 54 L22 44 M46 54 L42 44" stroke="#9e7438" strokeWidth="1.6" />
        <path d="M21 34 L21 44 L43 44 L43 34" fill="#4f545c" stroke="#2c3036" strokeWidth="1.4" />
        <circle cx="32" cy="29" r="10.5" fill="#ba9172" />
        <path d="M24 35 Q32 42 40 35" fill="none" stroke="#422a1b" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M19 26 L32 7 L45 26 Z" fill="#89929c" stroke="#c89645" strokeWidth="2" />
        <path d="M24 23 L32 10 L32 25 Z" fill="#a8b2bd" opacity="0.55" />
        <rect x="30.2" y="21" width="3.6" height="12" rx="1" fill="#cfa050" stroke="#4a3114" strokeWidth="0.8" />
        <circle cx="27.5" cy="29" r="1.4" fill="#1b120b" />
        <circle cx="36.5" cy="29" r="1.4" fill="#1b120b" />
      </svg>
    );
  }
  if (kind === 'vedunya') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#0d1717" />
        <path d="M12 56 C15 39 49 39 52 56" fill="#214235" stroke="#6aa6b8" strokeWidth="2" />
        <path d="M21 20 Q16 10 25 8 M43 20 Q48 10 39 8" fill="none" stroke="#c8a86a" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M23 19 Q32 13 41 19" fill="none" stroke="#dfb96d" strokeWidth="3" />
        <circle cx="32" cy="29" r="9.5" fill="#d0b098" />
        <circle cx="50" cy="18" r="4.2" fill="#5daec4" stroke="#b6e2f0" strokeWidth="1" />
        <line x1="50" y1="22" x2="50" y2="54" stroke="#855e36" strokeWidth="2.6" />
      </svg>
    );
  }
  if (kind === 'vereteynik') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#1a110d" />
        <path d="M14 56 C18 39 46 39 50 56" fill="#5e2412" stroke="#e89238" strokeWidth="2" />
        <circle cx="32" cy="28" r="10" fill="#c99f7d" />
        <path d="M22 25 Q32 14 42 25" fill="#462814" stroke="#d88e3a" strokeWidth="1.5" />
        <polygon points="49,12 54,23 44,23" fill="#ff7b29" stroke="#ffd27d" strokeWidth="1.4" />
        <line x1="49" y1="23" x2="49" y2="54" stroke="#7c522d" strokeWidth="2.4" />
      </svg>
    );
  }
  if (kind === 'dobrynya') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#111318" />
        <path d="M12 56 C16 39 48 39 52 56" fill="#2c303a" stroke="#98a4b5" strokeWidth="2" />
        <circle cx="32" cy="29" r="10" fill="#bfa184" />
        <path d="M20 26 Q32 10 44 26 Z" fill="#232830" stroke="#a6b2c2" strokeWidth="1.6" />
        <path d="M46 14 L54 22 L46 34" fill="#a8b4c4" stroke="#363e4a" strokeWidth="1.5" />
        <line x1="46" y1="16" x2="46" y2="54" stroke="#6f5033" strokeWidth="2.4" />
      </svg>
    );
  }
  if (kind === 'malusha') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#17140e" />
        <path d="M14 56 C18 39 46 39 50 56" fill="#4a3922" stroke="#d6a54f" strokeWidth="2" />
        <circle cx="32" cy="28" r="9.5" fill="#d3b297" />
        <path d="M21 22 Q32 15 43 22" fill="none" stroke="#e6c478" strokeWidth="3.2" strokeLinecap="round" />
        <rect x="44" y="16" width="12" height="7" rx="1.5" fill="#9ea6af" stroke="#2c3036" strokeWidth="1.3" />
        <line x1="50" y1="23" x2="50" y2="54" stroke="#7c522d" strokeWidth="2.6" />
      </svg>
    );
  }
  if (kind === 'spirit_wolf') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#09151c" />
        <polygon points="18,48 22,22 28,12 32,22 36,12 42,22 46,48" fill="#328ca8" stroke="#8eeeff" strokeWidth="2" />
        <circle cx="27" cy="29" r="2.3" fill="#c7fbff" />
        <circle cx="37" cy="29" r="2.3" fill="#c7fbff" />
        <polygon points="32,34 28,42 36,42" fill="#9ef0ff" />
      </svg>
    );
  }
  if (kind === 'ratnik') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#141618" />
        <circle cx="32" cy="36" r="16" fill="#5c3c24" stroke="#9aa4af" strokeWidth="3" />
        <circle cx="32" cy="36" r="5" fill="#9aa4af" />
        <path d="M22 22 L32 9 L42 22 Z" fill="#88929b" stroke="#2d333b" strokeWidth="2" />
      </svg>
    );
  }
  if (kind === 'luchnik') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#121814" />
        <path d="M18 50 Q42 32 18 14" fill="none" stroke="#a3774c" strokeWidth="3.5" />
        <line x1="18" y1="14" x2="18" y2="50" stroke="#c8c0b4" strokeWidth="1.2" />
        <line x1="14" y1="32" x2="48" y2="32" stroke="#f0d28c" strokeWidth="2.2" />
        <polygon points="48,32 41,28 41,36" fill="#9aa4af" />
      </svg>
    );
  }
  if (kind === 'volkhv') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#161210" />
        <path d="M24 28 L14 10 M40 28 L50 10" stroke="#bcb3a2" strokeWidth="3" strokeLinecap="round" />
        <polygon points="32,18 42,32 32,48 22,32" fill="#ff7b29" stroke="#ffd27d" strokeWidth="2" />
      </svg>
    );
  }
  if (kind === 'kholop') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#171410" />
        <path d="M16 54 C19 40 45 40 48 54" fill="#b89f80" stroke="#7a5b3b" strokeWidth="2" />
        <circle cx="32" cy="28" r="9.5" fill="#c99f80" />
        <path d="M23 24 Q32 15 41 24" fill="#5e4128" />
        <line x1="47" y1="16" x2="47" y2="52" stroke="#8f673f" strokeWidth="3" />
        <path d="M47 16 L57 20 L55 29 L47 26 Z" fill="#9aa4af" stroke="#d8a146" strokeWidth="1.5" />
      </svg>
    );
  }
  if (kind === 'vezha' || kind === 'strelnitsa') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#131618" />
        <polygon points="18,24 32,10 46,24" fill={kind === 'strelnitsa' ? '#522618' : '#3a291c'} stroke="#d8a146" strokeWidth="2" />
        <rect x="23" y="24" width="18" height="28" fill="#5c4028" stroke="#a48048" strokeWidth="2" />
        <rect x="29" y="30" width="6" height="8" fill="#ff9e3b" />
      </svg>
    );
  }
  if (kind === 'wall' || kind === 'gate') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#161411" />
        <rect x="10" y="24" width="10" height="28" fill="#6b4b2a" stroke="#b68a4c" strokeWidth="1.5" />
        <rect x="22" y="20" width="10" height="32" fill="#7c5833" stroke="#b68a4c" strokeWidth="1.5" />
        <rect x="34" y="20" width="10" height="32" fill="#7c5833" stroke="#b68a4c" strokeWidth="1.5" />
        <rect x="46" y="24" width="10" height="28" fill="#6b4b2a" stroke="#b68a4c" strokeWidth="1.5" />
      </svg>
    );
  }
  if (kind === 'bell_tower') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#171410" />
        <polygon points="16,26 32,10 48,26" fill="#4f3218" stroke="#e2b458" strokeWidth="2" />
        <path d="M24 44 C24 30 40 30 40 44 Z" fill="#d9a84a" stroke="#472b0c" strokeWidth="1.8" />
        <circle cx="32" cy="46" r="3" fill="#f5d57a" />
      </svg>
    );
  }
  if (kind === 'kapishche' || kind === 'sacred_stone') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#121716" />
        <ellipse cx="32" cy="48" rx="20" ry="7" fill="#4f565b" stroke="#8f98a0" strokeWidth="2" />
        <rect x="27" y="16" width="10" height="30" fill="#8b653c" stroke="#d8a146" strokeWidth="1.5" />
        <polygon points="25,16 32,9 39,16" fill="#d8a146" />
        <circle cx="20" cy="40" r="4" fill="#ff8d2e" />
      </svg>
    );
  }
  if (kind === 'strelomet') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#171410" />
        <path d="M16 42 Q32 22 48 42" fill="none" stroke="#8b653c" strokeWidth="4" />
        <line x1="16" y1="42" x2="48" y2="42" stroke="#c8c0b4" strokeWidth="1.5" />
        <line x1="32" y1="52" x2="32" y2="14" stroke="#d8a146" strokeWidth="3.5" />
        <polygon points="32,8 26,20 38,20" fill="#cbd5e1" />
        <circle cx="18" cy="49" r="5" fill="#52341f" stroke="#9aa4af" strokeWidth="2" />
        <circle cx="46" cy="49" r="5" fill="#52341f" stroke="#9aa4af" strokeWidth="2" />
      </svg>
    );
  }
  if (kind === 'merchant') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#191210" />
        <polygon points="10,32 32,10 54,32" fill="#7a1e18" stroke="#e8b954" strokeWidth="2.5" />
        <rect x="16" y="32" width="32" height="20" fill="#4f3622" stroke="#a48048" strokeWidth="2" />
        <circle cx="32" cy="42" r="5.5" fill="#f2c94c" />
      </svg>
    );
  }
  if (kind === 'fountain') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#0d171c" />
        <ellipse cx="32" cy="46" rx="20" ry="8" fill="#3a454d" stroke="#7de2f4" strokeWidth="2" />
        <ellipse cx="32" cy="44" rx="14" ry="5" fill="#38bdf8" />
        <polygon points="32,12 40,26 32,38 24,26" fill="#7de2f4" stroke="#e0f9ff" strokeWidth="1.5" />
      </svg>
    );
  }
  if (kind === 'vodyanoy' || kind === 'boss_vodyanoy' || kind === 'boss_poloz') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#0c1b1a" />
        <path d="M16 52 C18 35 46 35 48 52" fill="#1e5952" stroke="#52f2c8" strokeWidth="2" />
        <polygon points="15,28 24,22 24,36" fill="#2b7a70" />
        <polygon points="49,28 40,22 40,36" fill="#2b7a70" />
        <circle cx="32" cy="28" r="11" fill="#296e65" stroke="#5ce0c4" strokeWidth="1.8" />
        <circle cx="27" cy="27" r="2.5" fill="#9ef7e4" />
        <circle cx="37" cy="27" r="2.5" fill="#9ef7e4" />
      </svg>
    );
  }
  if (kind === 'striga') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#1a0d12" />
        <polygon points="8,18 24,30 16,44" fill="#591722" stroke="#e05b52" strokeWidth="1.5" />
        <polygon points="56,18 40,30 48,44" fill="#591722" stroke="#e05b52" strokeWidth="1.5" />
        <circle cx="32" cy="29" r="10" fill="#8f2938" stroke="#ff7a70" strokeWidth="1.8" />
        <circle cx="28" cy="28" r="2.4" fill="#ffdf6b" />
        <circle cx="36" cy="28" r="2.4" fill="#ffdf6b" />
      </svg>
    );
  }
  if (kind === 'volkodlak' || kind === 'volkolak') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#141114" />
        <polygon points="16,52 21,20 27,10 32,20 37,10 43,20 48,52" fill="#3a2f35" stroke="#c96b4b" strokeWidth="2" />
        <circle cx="27" cy="29" r="2.5" fill="#ff6b35" />
        <circle cx="37" cy="29" r="2.5" fill="#ff6b35" />
        <polygon points="27,39 29,44 31,39 33,39 35,44 37,39" fill="#efe4d2" />
      </svg>
    );
  }
  if (kind === 'kurgan') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#121417" />
        <path d="M8 52 Q32 24 56 52 Z" fill="#352d36" stroke="#a855f7" strokeWidth="2" />
        <polygon points="32,12 38,32 26,32" fill="#232a27" stroke="#52f28e" strokeWidth="1.8" />
        <circle cx="32" cy="25" r="2.8" fill="#52f28e" />
      </svg>
    );
  }
  if (kind === 'mayak') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#14161a" />
        <polygon points="22,52 27,24 37,24 42,52" fill="#5c4028" stroke="#d8a146" strokeWidth="2" />
        <polygon points="32,8 40,22 24,22" fill="#ffb838" stroke="#fff0b8" strokeWidth="1.5" />
      </svg>
    );
  }
  if (kind === 'trapeznaya') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#17120e" />
        <polygon points="10,32 32,12 54,32" fill="#4f331c" stroke="#e2b458" strokeWidth="2" />
        <rect x="16" y="32" width="32" height="20" fill="#6b4b2a" stroke="#b68a4c" strokeWidth="2" />
        <circle cx="25" cy="40" r="3" fill="#ff9f43" />
        <circle cx="39" cy="40" r="3" fill="#ff9f43" />
        <path d="M26 52 L26 44 L38 44 L38 52" fill="#2b1b0f" />
      </svg>
    );
  }
  if (kind === 'ambar') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#15140e" />
        <polygon points="14,30 32,13 50,30" fill="#5a3c22" stroke="#d8a146" strokeWidth="2" />
        <rect x="18" y="30" width="28" height="19" fill="#7a5733" stroke="#b88c4e" strokeWidth="2" />
        <circle cx="32" cy="39" r="5" fill="#d9a84a" stroke="#472b0c" strokeWidth="1.4" />
        <rect x="20" y="49" width="6" height="5" fill="#636b73" />
        <rect x="38" y="49" width="6" height="5" fill="#636b73" />
      </svg>
    );
  }
  if (
    kind === 'monolith' ||
    kind.startsWith('boss_') ||
    kind === 'upyr' ||
    kind === 'likho' ||
    kind === 'morovik' ||
    kind === 'leshy' ||
    kind === 'navka' ||
    kind === 'kostnoy_griden' ||
    kind === 'chernava' ||
    kind === 'naviy_taran'
  ) {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect width="64" height="64" fill="#0d1712" />
        <polygon points="32,8 46,52 18,52" fill="#232a27" stroke="#3ce882" strokeWidth="2" />
        <circle cx="32" cy="34" r="5" fill="#52f28e" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className={cls}>
      <rect width="64" height="64" fill="#161412" />
      <polygon points="12,34 32,14 52,34 52,52 12,52" fill="#4f3622" stroke="#a48048" strokeWidth="2" />
      <rect x="26" y="38" width="12" height="14" fill="#1a1410" />
    </svg>
  );
};

export const RelicGlyph: React.FC<{ id: RelicId }> = ({ id }) => {
  const color = RELIC_DEFS[id].color;
  if (id === 'living_water') {
    return (
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
        {/* Cork & thick smoky glass bottle */}
        <rect x="9.6" y="2.3" width="4.8" height="2.6" rx="0.7" fill="#5e4026" stroke="#26160b" strokeWidth="0.9" />
        <path
          d="M9.5 5h5v2.4l3.3 3.4a5.8 5.8 0 0 1 1.4 3.8A5.4 5.4 0 0 1 13.8 20h-3.6a5.4 5.4 0 0 1-5.4-5.4 5.8 5.8 0 0 1 1.4-3.8L9.5 7.4V5z"
          fill="#0c1a12"
          fillOpacity="0.95"
          stroke="#4d604b"
          strokeWidth="1.35"
        />
        {/* Deep murky emerald herbal elixir behind thick glass */}
        <path
          d="M6.2 14a4.7 4.7 0 0 0 4 5h3.6a4.7 4.7 0 0 0 4-5c-1.8 0.7-3.9-0.5-5.8 0-1.9 0.5-4-0.7-5.8 0z"
          fill="#1b452c"
        />
        <ellipse cx="12" cy="15.4" rx="3.4" ry="1.6" fill="#29613f" fillOpacity="0.48" />
        {/* Dark leather harness straps & aged brass buckle */}
        <path d="M5.7 13.4c4.1 1.1 8.5 1.1 12.6 0" stroke="#472b15" strokeWidth="2" strokeLinecap="round" />
        <path d="M8.3 9.4L15.7 18.2M15.7 9.4L8.3 18.2" stroke="#361f0e" strokeWidth="1.35" strokeLinecap="round" />
        <rect x="10.7" y="12.2" width="2.6" height="2.6" rx="0.4" fill="#9e7434" stroke="#2c1a0a" strokeWidth="0.7" />
        {/* Faint muted glass glint */}
        <path d="M8.5 10.2a3.2 3.2 0 0 0-1.1 2.2" stroke="#8aa88b" strokeOpacity="0.34" strokeWidth="1" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'perun_amulet') {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
        <polygon points="13,2 6,13 12,13 11,22 18,11 12,11" fill={color} fillOpacity="0.7" stroke={color} strokeWidth="1.4" />
      </svg>
    );
  }
  if (id === 'rod_ward') {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
        <path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z" fill={color} fillOpacity="0.28" stroke={color} strokeWidth="1.8" />
        <circle cx="12" cy="11" r="2.2" fill={color} />
      </svg>
    );
  }
  if (id === 'svarog_ring') {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
        <circle cx="12" cy="13" r="6" stroke={color} strokeWidth="2.4" />
        <polygon points="12,3 15,7 12,10 9,7" fill={color} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
      <path d="M12 3L5 19l7-3 7 3L12 3z" fill={color} fillOpacity="0.32" stroke={color} strokeWidth="1.8" />
    </svg>
  );
};

export const AbilityGlyph: React.FC<{ id: AbilityId; className?: string }> = ({
  id,
  className = 'w-6 h-6',
}) => {
  if (id === 'thunder_clap' || id === 'execute_strike') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <polygon
          points="13.5,2 6,13 11.4,13 9.8,22 18.2,10.5 12.6,10.5"
          fill="#e2b358"
          stroke="#462b0b"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path d="M5 18l3-2.5M19 6l-2.8 2.2" stroke="#f0d592" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'war_cry' || id === 'shadow_dash') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path
          d="M4 16.8c4.8-.9 9.2-3.9 13.8-10.8l2.5 2.4c-4.7 6.8-9.5 10.5-15.8 11.4L4 16.8z"
          fill="#c49345"
          stroke="#3b230a"
          strokeWidth="1.3"
        />
        <path d="M17.5 14a4 4 0 001.5-3.2M19.8 16.5a6.6 6.6 0 002.2-5.4" stroke="#ecd198" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'sunfire' || id === 'burn_taint') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="4.2" fill="#d97236" stroke="#451908" strokeWidth="1.3" />
        <path
          d="M12 2.5v3.2M12 18.3v3.2M2.5 12h3.2M18.3 12h3.2M5.2 5.2l2.3 2.3M16.5 16.5l2.3 2.3M18.8 5.2l-2.3 2.3M7.5 16.5l-2.3 2.3"
          stroke="#ebb65c"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (id === 'frost_nova' || id === 'curse_weakness') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path
          d="M12 2.5v19M4.2 7.2l15.6 9.6M19.8 7.2L4.2 16.8"
          stroke="#88cee6"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="12" cy="12" r="2.6" fill="#d2f2fc" stroke="#225266" strokeWidth="1.1" />
      </svg>
    );
  }
  if (id === 'summon_wolf' || id === 'shadow_stealth') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <polygon
          points="5,19 7.5,9.5 10.2,5 12,9.2 13.8,5 16.5,9.5 19,19"
          fill="#5ca9bf"
          stroke="#1c3b47"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <circle cx="10" cy="12.5" r="1.2" fill="#e6fcff" />
        <circle cx="14" cy="12.5" r="1.2" fill="#e6fcff" />
      </svg>
    );
  }
  if (id === 'rapid_build' || id === 'snare_trap') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <rect x="4" y="6" width="16" height="5" rx="1.2" fill="#c49345" stroke="#3b230a" strokeWidth="1.3" />
        <line x1="12" y1="11" x2="12" y2="21" stroke="#d8a146" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M12 3.5C9.2 7.6 7 10.6 7 14a5 5 0 0010 0c0-3.4-2.2-6.4-5-10.5z" fill="#63b584" stroke="#1b3d28" strokeWidth="1.3" />
      <path d="M12 9.5v6M9.2 12.8h5.6" stroke="#dcf5e4" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
};

interface MinimapCanvasProps {
  hud: HudSnapshot;
  ariaLabel: string;
  sizeClass?: string;
  circular?: boolean;
  onMinimapClick: (x: number, z: number) => void;
}

export const MinimapCanvas: React.FC<MinimapCanvasProps> = memo(({
  hud,
  ariaLabel,
  sizeClass = 'w-[112px] h-[112px] lg:w-[132px] lg:h-[132px]',
  circular = false,
  onMinimapClick,
}) => {
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const staticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevStaticSigRef = useRef<string>('');
  const prevFogRef = useRef<number[] | null>(null);
  const minimapDraggingRef = useRef(false);
  const mapHalf = hud.mapHalfSize || MAP_HALF_SIZE;

  useEffect(() => {
    const canvas = minimapRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const invSpan = 1 / (mapHalf * 2);
    const toPx = (val: number) => (val + mapHalf) * invSpan * w;

    // Build cheap signature for static terrain + resources + buildings
    let bldSig = '';
    for (let i = 0; i < hud.minimapBuildings.length; i++) {
      const b = hud.minimapBuildings[i];
      bldSig += `${b.kind[0]}${b.faction[0]}${b.captured ? 1 : 0}${b.underConstruction ? 1 : 0}${Math.round(b.x)},${Math.round(b.z)};`;
    }
    const staticSig = `${hud.chapter ?? 1}|${mapHalf}|${hud.minimapResources.length}|${bldSig}`;

    let fogDirty = false;
    const prevFog = prevFogRef.current;
    if (prevFog !== hud.minimapFog) {
      if (!prevFog || prevFog.length !== hud.minimapFog.length) {
        fogDirty = true;
      } else {
        for (let i = 0; i < hud.minimapFog.length; i++) {
          if (prevFog[i] !== hud.minimapFog[i]) {
            fogDirty = true;
            break;
          }
        }
      }
    }

    if (!staticCanvasRef.current) {
      staticCanvasRef.current = document.createElement('canvas');
      staticCanvasRef.current.width = w;
      staticCanvasRef.current.height = h;
      fogDirty = true;
    }

    const staticCanvas = staticCanvasRef.current;
    if (staticCanvas.width !== w || staticCanvas.height !== h) {
      staticCanvas.width = w;
      staticCanvas.height = h;
      fogDirty = true;
    }

    if (prevStaticSigRef.current !== staticSig || fogDirty) {
      prevStaticSigRef.current = staticSig;
      prevFogRef.current = hud.minimapFog;
      const sctx = staticCanvas.getContext('2d');
      if (sctx) {
        const layout = getMapLayout(hud.chapter ?? 1);
        const pal = layout.palette;

        sctx.fillStyle = pal.minimapBg;
        sctx.fillRect(0, 0, w, h);

        const [rx1, rz1, rx2, rz2] = layout.riverMinimapLine;
        sctx.strokeStyle = pal.minimapRiver;
        sctx.lineWidth = 8;
        sctx.beginPath();
        sctx.moveTo(toPx(rx1), toPx(rz1));
        sctx.lineTo(toPx(rx2), toPx(rz2));
        sctx.stroke();

        const [dx1, dz1, dx2, dz2] = layout.roadMinimapLine;
        sctx.strokeStyle = pal.minimapRoad;
        sctx.lineWidth = 4;
        sctx.beginPath();
        sctx.moveTo(toPx(dx1), toPx(dz1));
        sctx.lineTo(toPx(dx2), toPx(dz2));
        sctx.stroke();

        sctx.fillStyle = '#8b6a44';
        for (let i = 0; i < layout.bridges.length; i++) {
          const br = layout.bridges[i];
          sctx.fillRect(toPx(br.x) - 4, toPx(br.z) - 4, 8, 8);
        }

        for (let i = 0; i < hud.minimapResources.length; i++) {
          const r = hud.minimapResources[i];
          sctx.fillStyle = r.kind === 'gold' ? '#f2c94c' : '#4a8f5c';
          sctx.fillRect(toPx(r.x) - 2.5, toPx(r.z) - 2.5, 5, 5);
        }

        for (let i = 0; i < hud.minimapBuildings.length; i++) {
          const b = hud.minimapBuildings[i];
          sctx.fillStyle = b.underConstruction
            ? '#f2c94c'
            : b.kind === 'mayak'
              ? b.captured
                ? '#f2d085'
                : '#8b949e'
              : b.kind === 'sacred_stone'
                ? '#8fe4ff'
                : b.kind === 'taint_patch' || b.kind === 'banner_mokosh'
                  ? '#d946ef'
                  : b.kind === 'kurgan'
                    ? '#a855f7'
                    : b.faction === 'player'
                      ? '#d8a146'
                      : b.faction === 'neutral'
                        ? '#7de2f4'
                        : '#45e68b';
          sctx.fillRect(toPx(b.x) - 4, toPx(b.z) - 4, 8, 8);
        }

        // Batch fog fillStyle changes into 2 passes (unexplored = 0, shroud = 1)
        if (hud.minimapFog.length > 0) {
          const fogDim = Math.round(Math.sqrt(hud.minimapFog.length));
          if (fogDim > 0) {
            const cellW = w / fogDim;
            const cellH = h / fogDim;
            const cw = cellW + 0.6;
            const ch = cellH + 0.6;

            sctx.fillStyle = 'rgba(5, 8, 12, 0.92)';
            for (let gz = 0; gz < fogDim; gz++) {
              const row = gz * fogDim;
              const py = gz * cellH;
              for (let gx = 0; gx < fogDim; gx++) {
                if (hud.minimapFog[row + gx] === 0) {
                  sctx.fillRect(gx * cellW, py, cw, ch);
                }
              }
            }

            sctx.fillStyle = 'rgba(7, 10, 15, 0.56)';
            for (let gz = 0; gz < fogDim; gz++) {
              const row = gz * fogDim;
              const py = gz * cellH;
              for (let gx = 0; gx < fogDim; gx++) {
                if (hud.minimapFog[row + gx] === 1) {
                  sctx.fillRect(gx * cellW, py, cw, ch);
                }
              }
            }
          }
        }
      }
    }

    // Dynamic foreground pass: single blit of cached static+fog canvas + units + beacons + camera box
    ctx.drawImage(staticCanvas, 0, 0);

    for (let i = 0; i < hud.minimapUnits.length; i++) {
      const u = hud.minimapUnits[i];
      ctx.fillStyle = u.isHero ? '#ffe07d' : u.isBoss ? '#ff492e' : u.faction === 'player' ? '#5ec26e' : '#e04f4f';
      const r = u.isHero || u.isBoss ? 3.2 : 2.1;
      ctx.beginPath();
      ctx.arc(toPx(u.x), toPx(u.z), r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < hud.minimapBuildings.length; i++) {
      const b = hud.minimapBuildings[i];
      if (b.faction !== 'neutral' && b.kind !== 'mayak') continue;
      ctx.fillStyle =
        b.kind === 'mayak'
          ? b.captured
            ? '#f2d085'
            : '#94a3b8'
          : b.kind === 'merchant'
            ? '#f2c94c'
            : '#7de2f4';
      ctx.strokeStyle = '#0f1417';
      ctx.lineWidth = 1.2;
      const bx = toPx(b.x) - 3.5;
      const bz = toPx(b.z) - 3.5;
      ctx.fillRect(bx, bz, 7, 7);
      ctx.strokeRect(bx, bz, 7, 7);
    }

    if (hud.camX !== undefined && hud.camZ !== undefined) {
      const dist = hud.camDist ?? 23.5;
      const boxW = Math.max(12, ((dist * 1.45) * invSpan) * w);
      const boxH = Math.max(9, ((dist * 0.98) * invSpan) * h);
      const vx = Math.max(1, Math.min(w - boxW - 1, toPx(hud.camX) - boxW * 0.5));
      const vz = Math.max(1, Math.min(h - boxH - 1, toPx(hud.camZ) - boxH * 0.5));
      ctx.strokeStyle = 'rgba(242, 208, 133, 0.92)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(vx, vz, boxW, boxH);
    }
  }, [
    hud.chapter,
    mapHalf,
    hud.minimapUnits,
    hud.minimapBuildings,
    hud.minimapResources,
    hud.minimapFog,
    hud.camX,
    hud.camZ,
    hud.camDist,
  ]);

  const handleMinimapPointer = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const nz = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const wx = nx * mapHalf * 2 - mapHalf;
    const wz = nz * mapHalf * 2 - mapHalf;
    onMinimapClick(wx, wz);
  };

  return (
    <div className={circular ? 'rounded-full overflow-hidden border-2 border-[#9e773e] shadow-[inset_0_0_10px_rgba(0,0,0,0.85)]' : ''}>
      <canvas
        ref={minimapRef}
        width={132}
        height={132}
        onClick={handleMinimapPointer}
        onMouseDown={(e) => {
          if (e.button !== 0) return;
          minimapDraggingRef.current = true;
          handleMinimapPointer(e);
        }}
        onMouseMove={(e) => {
          if (minimapDraggingRef.current && (e.buttons & 1) === 1) {
            handleMinimapPointer(e);
          }
        }}
        onMouseUp={() => {
          minimapDraggingRef.current = false;
        }}
        onMouseLeave={() => {
          minimapDraggingRef.current = false;
        }}
        className={`block cursor-crosshair ${circular ? '' : 'border border-[#4a3b28]'} ${sizeClass}`}
        aria-label={ariaLabel}
      />
    </div>
  );
});
