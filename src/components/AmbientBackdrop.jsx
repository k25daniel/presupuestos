import React from 'react';
import heroBackdrop from '../assets/hero-backdrop.jpg';

/**
 * Step 4 (Full-Bleed Backdrop + Contrast Scrim)
 * Step 6 (Organic Ambient Radial Lighting)
 */
export function AmbientBackdrop() {
  return (
    <>
      {/* Full-bleed atmospheric backdrop with theme-aware readability scrim */}
      <div className="app-backdrop" aria-hidden="true">
        <img
          src={heroBackdrop}
          alt=""
          className="app-backdrop-image"
        />
        <div className="app-backdrop-scrim" />
      </div>

      {/* Organic ambient radial light orbs illuminating layered glass surfaces */}
      <div className="ambient-light-layer" aria-hidden="true">
        <div className="ambient-orb ambient-orb-primary" />
        <div className="ambient-orb ambient-orb-secondary" />
        <div className="ambient-orb ambient-orb-tertiary" />
      </div>
    </>
  );
}
