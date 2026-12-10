import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface NavbarProps {
  bookmarkCount?: number;
  onGuardNavigate?: (to: string) => boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ bookmarkCount, onGuardNavigate }) => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (to: string) => {
    setMobileOpen(false);
    if (onGuardNavigate && !onGuardNavigate(to)) {
      return;
    }
    navigate(to);
  };

  const handleLogout = () => {
    setMobileOpen(false);
    if (onGuardNavigate && !onGuardNavigate('/')) {
      return;
    }
    logout();
    navigate('/');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="max-w-[1360px] w-full mx-auto px-5 sm:px-10 pt-6 pb-4 border-b border-white/10">
      <div className="flex items-center justify-between gap-4">
        {/* Brand */}
        <button
          type="button"
          onClick={() => handleNav(isAuthenticated ? '/discover' : '/')}
          className="flex items-center gap-3 text-left group"
        >
          <div className="w-9 h-9 rounded-xl bg-[#D4FF33] flex items-center justify-center text-black font-display font-bold text-lg shadow-[0_0_24px_rgba(212,255,51,0.3)] group-hover:scale-105 transition">
            S
          </div>
          <div>
            <span className="font-mono-tech text-sm font-bold tracking-[0.22em] text-white block leading-none">
              STAGEPASS
            </span>
            <span className="font-mono-tech text-[9px] tracking-[0.18em] text-zinc-500">
              BOX OFFICE ENGINE
            </span>
          </div>
        </button>

        {/* Desktop Links */}
        {isAuthenticated ? (
          <nav className="hidden md:flex items-center gap-7 font-mono-tech text-xs tracking-[0.16em] uppercase">
            <button
              type="button"
              onClick={() => handleNav('/discover')}
              className={
                isActive('/discover')
                  ? 'text-[#D4FF33] font-semibold'
                  : 'text-zinc-400 hover:text-white transition'
              }
            >
              DISCOVER
            </button>
            <button
              type="button"
              onClick={() => handleNav('/events')}
              className={
                isActive('/events')
                  ? 'text-[#D4FF33] font-semibold'
                  : 'text-zinc-400 hover:text-white transition'
              }
            >
              ALL EVENTS
            </button>
            <button
              type="button"
              onClick={() => handleNav('/bookings')}
              className={
                isActive('/bookings')
                  ? 'text-[#D4FF33] font-semibold'
                  : 'text-zinc-400 hover:text-white transition'
              }
            >
              MY BOOKINGS
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => handleNav('/admin')}
                className={
                  isActive('/admin')
                    ? 'text-[#D4FF33] font-semibold'
                    : 'text-zinc-400 hover:text-white transition'
                }
              >
                ADMIN PANEL
              </button>
            )}
          </nav>
        ) : (
          <div className="hidden md:flex items-center gap-8 font-mono-tech text-[11px] tracking-[0.18em] text-zinc-500">
            <span>01 CURATED PICKS</span>
            <span>02 STADIUM SEAT MAP</span>
            <span>03 INSTANT PASS</span>
          </div>
        )}

        {/* Right Controls */}
        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated && user ? (
            <>
              {bookmarkCount !== undefined && bookmarkCount > 0 && (
                <span className="font-mono-tech text-[10px] tracking-wider px-3 py-1 rounded-full bg-white/[0.04] border border-white/15 text-zinc-300">
                  {bookmarkCount} BOOKMARK{bookmarkCount > 1 ? 'S' : ''}
                </span>
              )}
              {isAdmin && (
                <span className="font-mono-tech text-[10px] tracking-[0.15em] uppercase px-3 py-1 rounded-full bg-[#D4FF33]/10 text-[#D4FF33] border border-[#D4FF33]/40">
                  ● ADMIN
                </span>
              )}
              <button
                type="button"
                onClick={() => handleNav('/onboarding')}
                className="font-mono-tech text-[11px] tracking-wider uppercase px-3.5 py-1.5 rounded-full border border-white/15 text-zinc-300 hover:border-white/35 transition"
              >
                EDIT PREFS
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="font-mono-tech text-xs tracking-wider uppercase px-4 py-1.5 rounded-full border border-white/20 text-zinc-200 hover:border-rose-400/50 hover:text-rose-300 transition"
              >
                LOGOUT
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="font-mono-tech text-xs tracking-[0.16em] uppercase text-zinc-300 hover:text-white px-4 py-2 transition"
              >
                SIGN IN
              </Link>
              <Link
                to="/register"
                className="font-mono-tech text-xs tracking-[0.16em] uppercase px-5 py-2.5 rounded-full border border-white/20 bg-white/[0.04] text-white hover:border-[#D4FF33]/60 transition"
              >
                CREATE ACCOUNT
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2 rounded-xl border border-white/15 text-zinc-200"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden mt-4 pt-4 border-t border-white/10 flex flex-col gap-3 font-mono-tech text-xs tracking-[0.14em] uppercase">
          {isAuthenticated ? (
            <>
              <button type="button" onClick={() => handleNav('/discover')} className="text-left py-2 text-zinc-200">
                DISCOVER
              </button>
              <button type="button" onClick={() => handleNav('/events')} className="text-left py-2 text-zinc-200">
                ALL EVENTS
              </button>
              <button type="button" onClick={() => handleNav('/bookings')} className="text-left py-2 text-zinc-200">
                MY BOOKINGS
              </button>
              {isAdmin && (
                <button type="button" onClick={() => handleNav('/admin')} className="text-left py-2 text-[#D4FF33]">
                  ADMIN PANEL
                </button>
              )}
              <button type="button" onClick={() => handleNav('/onboarding')} className="text-left py-2 text-zinc-400">
                EDIT PREFERENCES
              </button>
              <button type="button" onClick={handleLogout} className="text-left py-2 text-rose-400">
                LOGOUT ({user?.name})
              </button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={() => setMobileOpen(false)} className="py-2 text-zinc-200">
                SIGN IN
              </Link>
              <Link to="/register" onClick={() => setMobileOpen(false)} className="py-2 text-[#D4FF33]">
                CREATE ACCOUNT
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
};
