import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArchitecturalShell } from '../components/ArchitecturalShell';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, hasCompletedOnboarding } = useAuth();

  const handlePrimaryCta = () => {
    if (isAuthenticated && hasCompletedOnboarding) {
      navigate('/discover');
      return;
    }
    navigate('/onboarding');
  };

  return (
    <ArchitecturalShell rightTelemetry="LIVE ARENA ENGINE">
      <Navbar />

      <main className="max-w-[1360px] w-full mx-auto px-5 sm:px-10 py-10 lg:py-0 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left Editorial Hero */}
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 font-mono-tech text-[11px] tracking-[0.2em] uppercase text-[#D4FF33] px-3.5 py-1.5 rounded-full border border-[#D4FF33]/35 bg-[#D4FF33]/10 mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D4FF33]" />
            LIVE ARENA & THEATRE TICKETING
          </div>

          <h1 className="font-display text-5xl sm:text-6xl xl:text-[74px] font-bold tracking-tight uppercase leading-[0.94] text-white mb-6">
            YOUR NIGHT.
            <br />
            <span className="text-[#D4FF33]">YOUR EXACT SEATS.</span>
          </h1>

          {/* Corner-Bracketed Subtitle */}
          <div className="relative px-5 py-4 border-l border-r border-white/20 bg-white/[0.02] max-w-xl mb-8">
            <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-[#D4FF33]" />
            <span className="absolute top-0 right-0 w-2.5 h-2.5 border-t border-r border-white/60" />
            <span className="absolute bottom-0 left-0 w-2.5 h-2.5 border-b border-l border-white/60" />
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-[#D4FF33]" />
            <p className="text-zinc-300 text-base leading-relaxed">
              Answer 3 quick vibe questions, explore personalized concerts, conferences, sports
              &amp; theatre, pick your exact stadium seats, and carry your digital pass anywhere.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 mb-10">
            <button
              type="button"
              onClick={handlePrimaryCta}
              className="rounded-full bg-[#D4FF33] hover:bg-[#c5f022] text-black font-mono-tech text-xs font-bold tracking-[0.16em] uppercase px-8 py-4 shadow-[0_0_45px_rgba(212,255,51,0.28)] transition cursor-pointer"
            >
              {isAuthenticated && hasCompletedOnboarding
                ? 'GO TO DISCOVER →'
                : 'FIND EVENTS NEAR YOU →'}
            </button>
            <button
              type="button"
              onClick={() => navigate(isAuthenticated ? '/events' : '/login')}
              className="rounded-full border border-white/20 bg-white/[0.03] hover:border-white/40 text-zinc-200 font-mono-tech text-xs tracking-[0.16em] uppercase px-7 py-4 transition cursor-pointer"
            >
              {isAuthenticated ? 'BROWSE ALL EVENTS' : 'SIGN IN TO BOOK'}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-4 max-w-lg pt-6 border-t border-white/10 font-mono-tech">
            <div>
              <span className="text-xl font-bold text-white block">4</span>
              <span className="text-[10px] tracking-widest text-zinc-500 uppercase">
                LIVE CATEGORIES
              </span>
            </div>
            <div>
              <span className="text-xl font-bold text-[#D4FF33] block">100%</span>
              <span className="text-[10px] tracking-widest text-zinc-500 uppercase">
                REAL-TIME SEATS
              </span>
            </div>
            <div>
              <span className="text-xl font-bold text-white block">.ICS</span>
              <span className="text-[10px] tracking-widest text-zinc-500 uppercase">
                INSTANT PASS & ALERT
              </span>
            </div>
          </div>
        </div>

        {/* Right Floating Holographic Pass */}
        <div className="lg:col-span-5 relative flex justify-center items-center py-6">
          <div className="hidden sm:block absolute w-[340px] h-[285px] rounded-3xl border border-[#9B7BFF]/30 bg-[#111118]/80 rotate-[6deg] translate-x-6 translate-y-4" />
          <div className="relative w-full max-w-[370px] rounded-3xl p-6 border border-white/25 glass-card animate-float-pass">
            <div className="absolute -top-3 -right-3 font-mono-tech text-[10px] tracking-[0.18em] uppercase px-3.5 py-1 rounded-full bg-[#D4FF33] text-black font-bold rotate-[5deg] shadow-lg">
              INSTANT PASS
            </div>
            <div className="flex items-center justify-between mb-6">
              <span className="font-mono-tech text-[11px] tracking-[0.16em] text-[#9B7BFF]">
                CONCERT • EVT-101
              </span>
              <span className="font-mono-tech text-[11px] text-emerald-400">● CONFIRMED</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-white mb-1">
              Neon Nights Symphony
            </h2>
            <p className="text-sm text-zinc-400 mb-6">Grand Arena • Dec 24, 19:30</p>
            <div className="grid grid-cols-3 gap-3 p-3.5 rounded-2xl bg-black/50 border border-white/10 mb-5 font-mono-tech">
              <div>
                <span className="text-[9px] text-zinc-500 block">ROW</span>
                <span className="text-sm font-bold text-white">C</span>
              </div>
              <div>
                <span className="text-[9px] text-zinc-500 block">SEATS</span>
                <span className="text-sm font-bold text-[#D4FF33]">04, 05</span>
              </div>
              <div>
                <span className="text-[9px] text-zinc-500 block">PRICE</span>
                <span className="text-sm font-bold text-white">$170</span>
              </div>
            </div>
            <div className="border-t border-dashed border-white/20 pt-4 flex items-center justify-between">
              <span className="font-mono-tech text-[11px] text-zinc-400">#BK-0042</span>
              <div className="flex gap-1" aria-hidden="true">
                <span className="w-1 h-6 bg-white/80" />
                <span className="w-0.5 h-6 bg-white/40" />
                <span className="w-1.5 h-6 bg-white/80" />
                <span className="w-0.5 h-6 bg-white/60" />
                <span className="w-1 h-6 bg-white/80" />
                <span className="w-1.5 h-6 bg-white/40" />
                <span className="w-1 h-6 bg-white/80" />
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Electric Lime Ticker */}
      <footer className="border-t border-white/10 bg-[#D4FF33] text-black py-2.5 overflow-hidden">
        <div className="flex w-max animate-marquee font-mono-tech text-xs font-bold tracking-[0.22em] uppercase whitespace-nowrap">
          <span className="px-6">
            CONCERTS → CONFERENCES → LIVE SPORTS → THEATRE → STADIUM SEAT PICKER → INSTANT TICKET DOWNLOAD →
          </span>
          <span className="px-6">
            CONCERTS → CONFERENCES → LIVE SPORTS → THEATRE → STADIUM SEAT PICKER → INSTANT TICKET DOWNLOAD →
          </span>
        </div>
      </footer>
    </ArchitecturalShell>
  );
};
