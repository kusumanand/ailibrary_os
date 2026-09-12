import React from 'react';
import Image from 'next/image';

/**
 * BrandLogo
 * Single Source of Truth for the LibrariCore primary brand logo image.
 * 
 * Sizes:
 * - 'xs': 24x24
 * - 'sm': 32x32
 * - 'md': 38x38 (default)
 * - 'lg': 48x48
 * - 'xl': 56x56
 * - '2xl': 64x64
 */
const SIZE_MAP = {
  xs: { width: 24, height: 24, px: 'w-6 h-6' },
  sm: { width: 32, height: 32, px: 'w-8 h-8' },
  md: { width: 38, height: 38, px: 'w-[38px] h-[38px]' },
  lg: { width: 48, height: 48, px: 'w-12 h-12' },
  xl: { width: 56, height: 56, px: 'w-14 h-14' },
  '2xl': { width: 64, height: 64, px: 'w-16 h-16' },
};

export default function BrandLogo({
  size = 'md',
  className = '',
  alt = 'LIBRARICORE Logo',
  priority = false,
  withContainer = false,
  containerClassName = '',
}) {
  const sizeConfig = SIZE_MAP[size] || (typeof size === 'number' ? { width: size, height: size, px: '' } : SIZE_MAP.md);

  const imageElement = (
    <Image
      src="/logo.png"
      alt={alt}
      width={sizeConfig.width}
      height={sizeConfig.height}
      priority={priority}
      className={`object-contain rounded-xl shadow-xs transition-transform duration-200 ${className}`}
      style={!sizeConfig.px ? { width: sizeConfig.width, height: sizeConfig.height } : undefined}
    />
  );

  if (withContainer) {
    return (
      <div className={`flex items-center justify-center rounded-2xl bg-white dark:bg-[#0c1328] p-1 border border-slate-200/80 dark:border-white/10 shadow-md ${containerClassName}`}>
        {imageElement}
      </div>
    );
  }

  return imageElement;
}
