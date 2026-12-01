import React, { useState } from 'react';
import type { PerfumeImageMetadata } from '../types/fragrance';

interface PerfumeBottleArtworkProps {
  imageMeta?: PerfumeImageMetadata;
  perfumeName: string;
  houseName: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  verifiedLabel?: string;
  illustrationLabel?: string;
  showProvenanceBadge?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PerfumeBottleArtworkProps['size']>, string> = {
  xs: 'w-11 aspect-[3/4] rounded-md',
  sm: 'w-16 aspect-[3/4] rounded-lg',
  md: 'w-28 aspect-[3/4] rounded-xl',
  lg: 'w-full max-w-[260px] aspect-[3/4] rounded-2xl',
};

export const PerfumeBottleArtwork: React.FC<PerfumeBottleArtworkProps> = ({
  imageMeta,
  perfumeName,
  houseName,
  size = 'md',
  verifiedLabel,
  illustrationLabel,
  showProvenanceBadge = false,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const silhouette = imageMeta?.bottleSilhouette ?? 'flacon-classic';
  const tintHex = imageMeta?.glassTintHex ?? '#B89B6A';
  const capHex = imageMeta?.capToneHex ?? '#8E7346';
  const hasVerifiedPhoto =
    imageMeta?.status === 'verified-official' && Boolean(imageMeta.src) && !imgFailed;

  const monogram = houseName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || 'VPL';

  const containerCls = `relative overflow-hidden border border-[var(--vpl-border-gold-soft)] bg-[var(--vpl-bg-inset)] flex items-center justify-center shrink-0 ${SIZE_CLASSES[size]} ${className}`;

  if (hasVerifiedPhoto && imageMeta?.src) {
    return (
      <div className={containerCls}>
        <picture className="w-full h-full">
          {imageMeta.avifSrc && <source srcSet={imageMeta.avifSrc} type="image/avif" />}
          {imageMeta.webpSrc && <source srcSet={imageMeta.webpSrc} type="image/webp" />}
          <img
            src={imageMeta.src}
            alt={imageMeta.alt || `${perfumeName} by ${houseName}`}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-contain p-2"
          />
        </picture>
        {showProvenanceBadge && verifiedLabel && (
          <span className="absolute bottom-2 inset-x-2 text-center px-2 py-0.5 rounded bg-[var(--vpl-bg-card)]/90 border border-[var(--vpl-border-gold-soft)] text-[10px] font-mono text-[var(--vpl-accent)] truncate">
            {verifiedLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={containerCls}
      role="img"
      aria-label={imageMeta?.alt || `${perfumeName} — ${houseName} Atelier bottle silhouette`}
    >
      <div
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 50% 42%, ${tintHex}55, transparent 72%)`,
        }}
      />
      <svg
        viewBox="0 0 120 160"
        className="w-[78%] h-[78%] relative z-10 drop-shadow-xs"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`liq-${silhouette}-${tintHex.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={tintHex} stopOpacity="0.45" />
            <stop offset="50%" stopColor={tintHex} stopOpacity="0.72" />
            <stop offset="100%" stopColor={tintHex} stopOpacity="0.92" />
          </linearGradient>
        </defs>

        {/* Cap & Collar */}
        {silhouette === 'flacon-decanted' ? (
          <>
            <polygon points="46,14 74,14 78,28 42,28" fill={capHex} opacity="0.95" />
            <rect x="49" y="28" width="22" height="10" rx="2" fill={capHex} opacity="0.78" />
          </>
        ) : silhouette === 'flacon-tall' ? (
          <>
            <rect x="48" y="10" width="24" height="22" rx="3" fill={capHex} opacity="0.94" />
            <rect x="50" y="32" width="20" height="7" rx="1" fill={capHex} opacity="0.75" />
          </>
        ) : (
          <>
            <rect x="44" y="14" width="32" height="18" rx="4" fill={capHex} opacity="0.94" />
            <rect x="49" y="32" width="22" height="8" rx="1.5" fill={capHex} opacity="0.75" />
          </>
        )}

        {/* Bottle Glass Silhouette */}
        {silhouette === 'flacon-apothecary' ? (
          <>
            <path
              d="M49 40 L71 40 L86 58 L86 138 Q86 144 80 144 L40 144 Q34 144 34 138 L34 58 Z"
              fill="rgba(255,255,255,0.06)"
              stroke="rgba(212,175,110,0.55)"
              strokeWidth="1.6"
            />
            <path
              d="M36 74 L84 74 L84 137 Q84 141 80 141 L40 141 Q36 141 36 137 Z"
              fill={`url(#liq-${silhouette}-${tintHex.replace('#', '')})`}
            />
          </>
        ) : silhouette === 'flacon-tall' ? (
          <>
            <rect
              x="38"
              y="39"
              width="44"
              height="105"
              rx="8"
              fill="rgba(255,255,255,0.06)"
              stroke="rgba(212,175,110,0.55)"
              strokeWidth="1.6"
            />
            <rect
              x="41"
              y="66"
              width="38"
              height="75"
              rx="5"
              fill={`url(#liq-${silhouette}-${tintHex.replace('#', '')})`}
            />
          </>
        ) : silhouette === 'flacon-decanted' ? (
          <>
            <path
              d="M44 38 L76 38 L92 64 L85 138 Q84 144 77 144 L43 144 Q36 144 35 138 L28 64 Z"
              fill="rgba(255,255,255,0.06)"
              stroke="rgba(212,175,110,0.62)"
              strokeWidth="1.6"
            />
            <path
              d="M32 76 L88 76 L82 137 Q81 141 76 141 L44 141 Q39 141 38 137 Z"
              fill={`url(#liq-${silhouette}-${tintHex.replace('#', '')})`}
            />
          </>
        ) : (
          <>
            <rect
              x="31"
              y="40"
              width="58"
              height="104"
              rx="10"
              fill="rgba(255,255,255,0.06)"
              stroke="rgba(212,175,110,0.55)"
              strokeWidth="1.6"
            />
            <rect
              x="34"
              y="68"
              width="52"
              height="73"
              rx="7"
              fill={`url(#liq-${silhouette}-${tintHex.replace('#', '')})`}
            />
          </>
        )}

        {/* Glass Specular Highlight */}
        <line
          x1="42"
          y1="56"
          x2="42"
          y2="132"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Label Plaque */}
        {size !== 'xs' && (
          <>
            <rect
              x="40"
              y="84"
              width="40"
              height="32"
              rx="2.5"
              fill="rgba(20,17,13,0.82)"
              stroke="rgba(212,175,110,0.55)"
              strokeWidth="0.9"
            />
            <text
              x="60"
              y="103"
              textAnchor="middle"
              fill="#E7D3A3"
              fontSize="10"
              fontWeight="600"
              letterSpacing="1.2"
              fontFamily="serif"
            >
              {monogram}
            </text>
          </>
        )}
      </svg>

      {showProvenanceBadge && illustrationLabel && (
        <span className="absolute bottom-2 inset-x-2 z-20 text-center px-2 py-0.5 rounded bg-[var(--vpl-bg-card)]/90 border border-[var(--vpl-border)] text-[10px] font-mono text-[var(--vpl-text-muted)] truncate">
          {illustrationLabel}
        </span>
      )}
    </div>
  );
};
