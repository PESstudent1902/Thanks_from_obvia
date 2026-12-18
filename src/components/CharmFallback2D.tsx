import { useState } from 'react';
import type { CharmId, PersonTheme } from '../types/story';

interface CharmFallback2DProps {
  charmId: CharmId;
  theme: PersonTheme;
}

export function CharmFallback2D({ charmId, theme }: CharmFallback2DProps) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({ x: ny * -14, y: nx * 16 });
  };

  return (
    <div
      onPointerMove={handleMove}
      onPointerLeave={() => setTilt({ x: 0, y: 0 })}
      style={{
        width: '240px',
        height: '240px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        perspective: '700px',
      }}
    >
      <div
        style={{
          width: '200px',
          height: '200px',
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg viewBox="0 0 200 200" width="200" height="200" aria-hidden="true">
          <ellipse cx="100" cy="182" rx="54" ry="10" fill="rgba(0,0,0,0.34)" />
          {renderCharmSvg(charmId, theme)}
        </svg>
      </div>
    </div>
  );
}

function renderCharmSvg(charmId: CharmId, theme: PersonTheme) {
  const a = theme.accent;
  const s = theme.secondary;
  const p = theme.primary;

  switch (charmId) {
    case 'powerbank':
      return (
        <g>
          <rect x="64" y="34" width="72" height="128" rx="16" fill={s} stroke={p} strokeWidth="4" />
          <rect x="76" y="48" width="48" height="20" rx="6" fill={p} />
          <text x="100" y="62" textAnchor="middle" fill={s} fontSize="12" fontFamily="monospace">100%</text>
          <path d="M100 132 C88 122 80 112 88 103 C94 97 100 104 100 104 C100 104 106 97 112 103 C120 112 112 122 100 132 Z" fill={a} />
        </g>
      );
    case 'blueant':
      return (
        <g>
          <circle cx="100" cy="40" r="14" fill="none" stroke="#DCE9FF" strokeWidth="5" />
          <ellipse cx="100" cy="78" rx="16" ry="18" fill="#1860D8" />
          <ellipse cx="100" cy="108" rx="13" ry="16" fill="#0B3C8C" />
          <ellipse cx="100" cy="140" rx="22" ry="26" fill="#1860D8" />
          <path d="M84 96 L56 84 M116 96 L144 84 M86 112 L54 114 M114 112 L146 114 M86 126 L60 144 M114 126 L140 144" stroke="#DCE9FF" strokeWidth="4" strokeLinecap="round" />
        </g>
      );
    case 'redbull':
      return (
        <g>
          <rect x="74" y="34" width="52" height="128" rx="8" fill="#E2E6EC" stroke="#0D3EA8" strokeWidth="3" />
          <rect x="74" y="34" width="26" height="64" fill="#0D3EA8" />
          <rect x="100" y="98" width="26" height="64" fill="#0D3EA8" />
          <circle cx="100" cy="98" r="16" fill="#F7C91E" />
          <ellipse cx="90" cy="99" rx="10" ry="5" fill="#D91B38" />
          <ellipse cx="110" cy="99" rx="10" ry="5" fill="#D91B38" />
          <rect x="82" y="28" width="36" height="8" rx="3" fill="#CBD2DB" />
        </g>
      );
    case 'goat':
      return (
        <g>
          <polygon points="100,158 64,116 56,70 100,56 144,70 136,116" fill="#E8B923" stroke="#FFF4C2" strokeWidth="3" />
          <path d="M72 64 C52 38 38 42 42 64 M128 64 C148 38 162 42 158 64" fill="none" stroke="#E8B923" strokeWidth="10" strokeLinecap="round" />
          <polygon points="84,92 94,96 86,102" fill="#101010" />
          <polygon points="116,92 106,96 114,102" fill="#101010" />
        </g>
      );
    case 'sportbike':
      return (
        <g>
          <circle cx="58" cy="136" r="24" fill="none" stroke="#A6FF00" strokeWidth="6" />
          <circle cx="132" cy="136" r="24" fill="none" stroke="#A6FF00" strokeWidth="6" />
          <path d="M58 136 L90 96 L124 94 L132 136 M88 96 L72 78 L104 78" fill="none" stroke="#EFEFEF" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="148" y="92" width="28" height="66" rx="6" fill="#111" stroke="#A6FF00" strokeWidth="3" />
        </g>
      );
    case 'hooktrophy':
      return (
        <g>
          <rect x="66" y="142" width="68" height="22" rx="4" fill="#141010" />
          <path d="M72 90 L128 90 L114 134 L86 134 Z" fill="#F2C14E" />
          <path d="M100 42 L100 76 C100 90 120 90 120 74" fill="none" stroke="#FFF6EB" strokeWidth="6" strokeLinecap="round" />
        </g>
      );
    case 'sugarcanebulb':
      return (
        <g>
          <circle cx="100" cy="86" r="38" fill="#F2D45C" />
          <rect x="84" y="120" width="32" height="28" rx="4" fill="#8C998A" />
          <path d="M62 156 C54 114 146 102 134 52" fill="none" stroke="#4D8A2B" strokeWidth="10" strokeLinecap="round" />
        </g>
      );
    case 'brassstamp':
      return (
        <g>
          <path d="M84 44 C84 32 116 32 116 44 L108 106 L92 106 Z" fill="#D9A84E" />
          <rect x="58" y="106" width="84" height="26" rx="4" fill="#E4BA66" />
          <rect x="58" y="132" width="84" height="10" fill="#3DDCFF" />
          <text x="100" y="168" textAnchor="middle" fill="#3DDCFF" fontSize="26" fontWeight="800">A+</text>
        </g>
      );
    case 'reelphone':
      return (
        <g>
          <rect x="64" y="30" width="72" height="138" rx="14" fill="#111110" stroke="#FFD21F" strokeWidth="4" />
          <rect x="72" y="42" width="56" height="108" rx="6" fill="#232119" />
          <path d="M100 102 C86 90 78 78 88 68 C94 62 100 70 100 70 C100 70 106 62 112 68 C122 78 114 90 100 102 Z" fill="#FF3B5C" />
          <text x="100" y="132" textAnchor="middle" fill="#FFD21F" fontSize="16" fontFamily="monospace">999+</text>
        </g>
      );
    case 'twinstars':
      return (
        <g>
          <path d="M62 100 C88 86 112 86 138 100" fill="none" stroke={a} strokeWidth="3" strokeDasharray="4 4" />
          <polygon points="56,64 64,84 86,84 68,96 74,116 56,104 38,116 44,96 26,84 48,84" fill="#FFB59E" stroke="#0F5257" strokeWidth="3" />
          <polygon points="144,64 152,84 174,84 156,96 162,116 144,104 126,116 132,96 114,84 136,84" fill="#FFB59E" stroke="#0F5257" strokeWidth="3" />
        </g>
      );
    case 'vadapav':
      return (
        <g>
          <ellipse cx="100" cy="138" rx="74" ry="26" fill="#D5D8DC" stroke="#858A90" strokeWidth="4" />
          <ellipse cx="96" cy="116" rx="46" ry="26" fill="#E8B968" />
          <ellipse cx="96" cy="108" rx="34" ry="14" fill="#D18A22" />
          <ellipse cx="96" cy="90" rx="42" ry="22" fill="#F2C87B" />
          <path d="M138 134 C150 124 162 128 168 140" fill="none" stroke="#3C7A2E" strokeWidth="8" strokeLinecap="round" />
        </g>
      );
    case 'marigold':
      return (
        <g>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const cx = 100 + Math.cos(rad) * 44;
            const cy = 98 + Math.sin(rad) * 44;
            return <circle key={deg} cx={cx} cy={cy} r="18" fill={deg % 90 === 0 ? '#F4A300' : '#FF7B00'} />;
          })}
        </g>
      );
    case 'compass':
      return (
        <g>
          <circle cx="100" cy="100" r="56" fill="#1F2A37" stroke="#F2A83B" strokeWidth="8" />
          <polygon points="100,56 112,100 100,144 88,100" fill="#F2A83B" />
          <polygon points="100,56 112,100 88,100" fill="#E8432E" />
        </g>
      );
    case 'toyrocket':
      return (
        <g>
          <path d="M100 32 C122 60 126 106 116 140 L84 140 C74 106 78 60 100 32 Z" fill="#E8432E" />
          <circle cx="100" cy="84" r="14" fill="#FFF3C4" />
          <polygon points="84,120 62,146 84,140" fill="#14110F" />
          <polygon points="116,120 138,146 116,140" fill="#14110F" />
          <circle cx="100" cy="142" r="8" fill="#FFF3C4" />
        </g>
      );
    case 'apartmentkey':
      return (
        <g>
          <circle cx="80" cy="70" r="24" fill="none" stroke="#F28C38" strokeWidth="8" />
          <rect x="75" y="92" width="10" height="62" rx="3" fill="#F28C38" />
          <rect x="85" y="130" width="16" height="8" fill="#F28C38" />
          <rect x="85" y="144" width="12" height="8" fill="#F28C38" />
          <polygon points="132,88 158,110 158,144 106,144 106,110" fill="#F9EEDD" stroke="#3B2417" strokeWidth="3" />
        </g>
      );
    case 'ladyjustice':
      return (
        <g>
          <rect x="64" y="152" width="72" height="18" rx="4" fill="#EAE3D5" stroke="#14213D" strokeWidth="2.5" />
          <path d="M84 152 L92 90 L108 90 L116 152 Z" fill="#C9A24B" />
          <circle cx="100" cy="72" r="14" fill="#C9A24B" />
          <rect x="86" y="66" width="28" height="6" fill="#F5EFE2" />
          <path d="M52 74 L148 74" stroke="#C9A24B" strokeWidth="4" />
          <path d="M58 74 L48 102 L68 102 Z M142 74 L132 102 L152 102 Z" fill="none" stroke="#F5EFE2" strokeWidth="2.5" />
        </g>
      );
    case 'twinducks':
      return (
        <g>
          <ellipse cx="100" cy="146" rx="64" ry="14" fill="#1B3654" stroke="#7CC4F2" strokeWidth="2.5" />
          <ellipse cx="70" cy="120" rx="22" ry="16" fill="#7CC4F2" />
          <circle cx="80" cy="96" r="14" fill="#7CC4F2" />
          <ellipse cx="94" cy="98" rx="8" ry="4" fill="#FF8A34" />
          <circle cx="84" cy="93" r="2.5" fill="#111D2B" />
          <ellipse cx="130" cy="120" rx="22" ry="16" fill="#FFE08A" />
          <circle cx="120" cy="96" r="14" fill="#FFE08A" />
          <ellipse cx="106" cy="98" rx="8" ry="4" fill="#FF8A34" />
          <circle cx="116" cy="93" r="2.5" fill="#111D2B" />
        </g>
      );
    case 'basketball':
      return (
        <g>
          <rect x="44" y="154" width="112" height="14" rx="4" fill="#C98A4B" stroke="#121826" strokeWidth="3" />
          <circle cx="100" cy="96" r="46" fill="#C96D2E" stroke="#121826" strokeWidth="4" />
          <path d="M54 96 L146 96 M100 50 L100 142 M66 64 C84 84 84 108 66 128 M134 64 C116 84 116 108 134 128" fill="none" stroke="#121826" strokeWidth="3.5" />
          <rect x="132" y="106" width="32" height="18" rx="3" fill="#121826" stroke="#C98A4B" strokeWidth="2" />
          <text x="148" y="119" textAnchor="middle" fill="#F4F1EA" fontSize="10" fontFamily="monospace">DPS</text>
        </g>
      );
    case 'energycans':
      return (
        <g>
          <g transform="rotate(3 74 100)">
            <rect x="52" y="34" width="42" height="128" rx="7" fill="#C9D1D9" stroke="#0D1B2A" strokeWidth="3" />
            <rect x="52" y="72" width="42" height="44" fill="#0D1B2A" />
            <rect x="52" y="72" width="42" height="5" fill="#FF6B5A" />
          </g>
          <g transform="rotate(-4 126 110)">
            <rect x="102" y="54" width="52" height="108" rx="7" fill="#15181D" stroke="#C9D1D9" strokeWidth="2.5" />
            <line x1="112" y1="96" x2="144" y2="96" stroke="#FF6B5A" strokeWidth="4" />
          </g>
        </g>
      );
    case 'tabbycat':
      return (
        <g>
          {/* Small slate cushion with apricot piping */}
          <ellipse cx="78" cy="154" rx="46" ry="15" fill="#2A3044" stroke="#FFB26B" strokeWidth="3" />
          {/* Sitting tabby body */}
          <ellipse cx="78" cy="120" rx="26" ry="30" fill="#DC8E50" />
          <ellipse cx="78" cy="124" rx="13" ry="20" fill="#FAF1E2" />
          {/* Ears */}
          <polygon points="56,74 52,44 74,62" fill="#DC8E50" />
          <polygon points="100,74 104,44 82,62" fill="#DC8E50" />
          {/* Head + whiskers */}
          <circle cx="78" cy="78" r="24" fill="#DF9356" />
          <circle cx="69" cy="76" r="3" fill="#1E2230" />
          <circle cx="87" cy="76" r="3" fill="#1E2230" />
          <ellipse cx="78" cy="86" rx="9" ry="7" fill="#FAF1E2" />
          <polygon points="75,82 81,82 78,86" fill="#CA6E63" />
          <path d="M52 84 L66 86 M50 90 L66 89 M104 84 L90 86 M106 90 L90 89" stroke="#FAF1E2" strokeWidth="1.8" strokeLinecap="round" />
          {/* Tail curled around cream paws */}
          <path d="M54 136 C44 150 62 162 94 156" fill="none" stroke="#8C4921" strokeWidth="8" strokeLinecap="round" />
          <ellipse cx="70" cy="148" rx="6" ry="4" fill="#FAF1E2" />
          <ellipse cx="86" cy="148" rx="6" ry="4" fill="#FAF1E2" />
          {/* Plain unbranded cream & slate gamepad */}
          <rect x="122" y="130" width="52" height="32" rx="12" fill="#EFE5D3" stroke="#1E2230" strokeWidth="2.5" />
          <circle cx="136" cy="148" r="5" fill="#232839" />
          <circle cx="158" cy="148" r="5" fill="#232839" />
          <circle cx="163" cy="138" r="2.5" fill="#FFB26B" />
        </g>
      );
    default:
      return (
        <g>
          <circle cx="100" cy="100" r="42" fill={s} stroke={a} strokeWidth="6" />
        </g>
      );
  }
}
