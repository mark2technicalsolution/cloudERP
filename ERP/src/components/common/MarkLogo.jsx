import React, { useState } from 'react';
import { useAppSelector } from '../../app/hooks';

/**
 * MarkLogo Component
 * Renders the official Nexmool SVG logo with environment-aware base path resolution
 * and an inline SVG brand fallback if asset loading fails.
 *
 * @param {'auto' | 'light' | 'dark'} variant - 'auto' detects active theme, 'light' for light backgrounds, 'dark' for dark backgrounds (white wordmark).
 * @param {string} className - CSS styling classes for width, height, object-fit.
 * @param {string} alt - Alt text (default: 'Nexmool Logo').
 */
export default function MarkLogo({
  variant = 'auto',
  className = 'h-9 w-auto object-contain',
  alt = 'Nexmool Logo',
  ...props
}) {
  const [hasError, setHasError] = useState(false);
  const resolvedTheme = useAppSelector((s) => s.theme?.resolvedTheme || 'light');

  const effectiveVariant = variant === 'auto' ? resolvedTheme : variant;

  const basePath = import.meta.env.BASE_URL || '/';
  const cleanBase = basePath.endsWith('/') ? basePath : `${basePath}/`;
  const logoFile = effectiveVariant === 'dark' ? 'nexmool_transparent_logo.svg' : 'nexmool_logo.svg';
  const logoSrc = `${cleanBase}${logoFile}`;

  if (hasError) {
    return (
      <div className={`inline-flex items-center gap-2 font-display font-extrabold select-none ${className}`} {...props}>
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#083828] via-[#1b6b53] to-[#6d3af5] flex items-center justify-center text-white text-[11px] font-bold shadow-sm shrink-0">
          NM
        </div>
        <span className={`text-base tracking-wider font-bold ${effectiveVariant === 'dark' ? 'text-white' : 'text-[#083828]'}`}>
          NE<span className="bg-gradient-to-r from-[#083828] to-[#6d3af5] bg-clip-text text-transparent">X</span>MOOL
        </span>
      </div>
    );
  }

  return (
    <img
      src={logoSrc}
      alt={alt}
      className={className}
      onError={() => setHasError(true)}
      loading="eager"
      {...props}
    />
  );
}
