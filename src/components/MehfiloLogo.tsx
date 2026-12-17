import React from 'react';
import Image from 'next/image';

interface MehfiloLogoProps {
  variant?: 'horizontal' | 'mark' | 'full';
  theme?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  withTagline?: boolean;
}

export default function MehfiloLogo({
  variant = 'horizontal',
  theme = 'light',
  size = 'md',
  className = '',
  withTagline = false,
}: MehfiloLogoProps) {
  const isDark = theme === 'dark';

  if (variant === 'mark') {
    const markDimensions = {
      sm: { width: 32, height: 32, cls: 'w-8 h-8' },
      md: { width: 44, height: 44, cls: 'w-11 h-11' },
      lg: { width: 64, height: 64, cls: 'w-16 h-16' },
      xl: { width: 96, height: 96, cls: 'w-24 h-24' },
    }[size];

    const src = isDark
      ? '/images/branding/mehfilo-logo-mark-dark.png'
      : '/images/branding/mehfilo-logo-mark.png';

    return (
      <div className={`relative inline-flex items-center justify-center shrink-0 ${markDimensions.cls} ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt="Mehfilo Symbol"
          width={markDimensions.width}
          height={markDimensions.height}
          className="w-full h-full object-contain"
          loading="eager"
        />
      </div>
    );
  }

  if (variant === 'full') {
    const fullDimensions = {
      sm: { width: 140, height: 125, cls: 'w-36' },
      md: { width: 200, height: 178, cls: 'w-52' },
      lg: { width: 280, height: 250, cls: 'w-72' },
      xl: { width: 360, height: 320, cls: 'w-90' },
    }[size];

    const src = isDark
      ? '/images/branding/mehfilo-logo-full.png'
      : '/images/branding/mehfilo-logo-full.png';

    return (
      <div className={`relative inline-flex flex-col items-center shrink-0 ${fullDimensions.cls} ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt="Mehfilo — Har Event, Sab Kuch Ek Jagah"
          width={fullDimensions.width}
          height={fullDimensions.height}
          className="w-full h-auto object-contain"
          loading="eager"
        />
      </div>
    );
  }

  // Default: Horizontal header version
  // Perfectly proportioned horizontal logo: Mark on left + Serif Mehfilo on right
  const dimensions = {
    sm: { height: 36, imgH: 'h-8 sm:h-9' },
    md: { height: 44, imgH: 'h-10 sm:h-11' },
    lg: { height: 56, imgH: 'h-13 sm:h-14' },
    xl: { height: 68, imgH: 'h-16 sm:h-18' },
  }[size];

  const src = isDark
    ? '/images/branding/mehfilo-logo-horizontal-dark.png'
    : '/images/branding/mehfilo-logo-horizontal.png';

  return (
    <div className={`inline-flex items-center gap-3 shrink-0 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt="Mehfilo"
        className={`${dimensions.imgH} w-auto object-contain select-none`}
        loading="eager"
      />
      {withTagline && (
        <span
          className={`text-[11px] font-medium tracking-wide hidden lg:inline-block border-l pl-3 ml-1 ${
            isDark ? 'text-stone-400 border-white/20' : 'text-[#667085] border-[#E5E2D9]'
          }`}
        >
          Har Event, Sab Kuch Ek Jagah
        </span>
      )}
    </div>
  );
}
