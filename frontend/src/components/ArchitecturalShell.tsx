import React from 'react';

interface ArchitecturalShellProps {
  children: React.ReactNode;
  rightTelemetry?: string;
}

/**
 * Provides the signature CrewArcade-inspired Obsidian architectural frame,
 * corner registration squares, telemetry labels, and subtle orbital SVG arcs.
 */
export const ArchitecturalShell: React.FC<ArchitecturalShellProps> = ({
  children,
  rightTelemetry = 'ARENA TELEMETRY 01',
}) => {
  return (
    <div className="min-h-screen bg-[#08080A] bg-architectural-grid relative overflow-x-hidden flex flex-col">
      {/* Perimeter Architectural Frame & Corner Registration Markers */}
      <div className="pointer-events-none fixed inset-2 sm:inset-3 border border-white/[0.08] z-0">
        <span className="absolute -top-1 -left-1 w-2.5 h-2.5 bg-[#D4FF33]" />
        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-white/80" />
        <span className="absolute -bottom-1 -left-1 w-2.5 h-2.5 bg-white/80" />
        <span className="absolute -bottom-1 -right-1 w-2.5 h-2.5 bg-[#D4FF33]" />
        <span className="hidden sm:block absolute bottom-1.5 left-4 font-mono-tech text-[9px] tracking-[0.22em] text-zinc-600 uppercase">
          SYS.STAGEPASS // LIVE
        </span>
        <span className="hidden sm:block absolute bottom-1.5 right-4 font-mono-tech text-[9px] tracking-[0.22em] text-zinc-600 uppercase">
          {rightTelemetry}
        </span>
      </div>

      {/* Subtle Orbital Ellipses & Crosshairs */}
      <svg
        className="pointer-events-none fixed inset-0 w-full h-full opacity-25 z-0"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        <ellipse
          cx="720"
          cy="450"
          rx="660"
          ry="380"
          stroke="rgba(255,255,255,0.12)"
          strokeDasharray="4 6"
        />
        <ellipse
          cx="720"
          cy="450"
          rx="480"
          ry="260"
          stroke="rgba(212,255,51,0.10)"
        />
        <line x1="0" y1="450" x2="1440" y2="450" stroke="rgba(255,255,255,0.035)" />
        <line x1="720" y1="0" x2="720" y2="900" stroke="rgba(255,255,255,0.035)" />
      </svg>

      {/* Ambient Corner Glows */}
      <div className="pointer-events-none fixed -top-24 -left-24 w-[460px] h-[460px] rounded-full bg-[#9B7BFF]/[0.07] blur-[130px] z-0" />
      <div className="pointer-events-none fixed -bottom-24 -right-24 w-[500px] h-[420px] rounded-full bg-[#D4FF33]/[0.06] blur-[140px] z-0" />

      <div className="relative z-10 flex-1 flex flex-col">{children}</div>
    </div>
  );
};
