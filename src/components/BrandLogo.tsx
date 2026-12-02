import React from 'react';

interface BrandLogoProps {
  className?: string;
  compact?: boolean;
}

/**
 * Renders the official ACERLIM "Cubriendo tu Hogar" logo asset
 * cleanly framed inside a crisp container without whitespace artifacts.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ className = '', compact = false }) => {
  return (
    <div
      className={`bg-white rounded-xl overflow-hidden border border-slate-200/80 shadow-2xs flex items-center justify-center ${
        compact ? 'px-2 py-1' : 'px-3 py-1.5'
      } ${className}`}
    >
      <img
        src="/assets/aistudio/image_3ee31aef.png"
        alt="ACERLIM - Cubriendo tu Hogar"
        className="w-full aspect-[4/1] object-cover object-[50%_74%] select-none"
        draggable={false}
      />
    </div>
  );
};
