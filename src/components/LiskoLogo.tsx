import React from 'react';

interface LiskoLogoMarkProps {
  className?: string;
}

/**
 * Exact 9-pixel staggered play triangle mark from the Lisko brand board.
 * Colors bind to active theme CSS variables (--px-1, --px-2, --px-3).
 */
export function LiskoLogoMark({ className = 'w-4 h-5' }: LiskoLogoMarkProps) {
  return (
    <svg
      viewBox="0 0 54 90"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Column 1 (5 pixels) */}
      <rect x="0" y="0" width="16" height="16" fill="var(--px-1)" />
      <rect x="0" y="18" width="16" height="16" fill="var(--px-1)" />
      <rect x="0" y="36" width="16" height="16" fill="var(--px-1)" />
      <rect x="0" y="54" width="16" height="16" fill="var(--px-1)" />
      <rect x="0" y="72" width="16" height="16" fill="var(--px-1)" />
      {/* Column 2 (3 pixels) */}
      <rect x="18" y="18" width="16" height="16" fill="var(--px-2)" />
      <rect x="18" y="36" width="16" height="16" fill="var(--px-2)" />
      <rect x="18" y="54" width="16" height="16" fill="var(--px-2)" />
      {/* Tip pixel */}
      <rect x="36" y="36" width="16" height="16" fill="var(--px-3)" />
    </svg>
  );
}
