import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ArchitecturalShell } from '../components/ArchitecturalShell';
import { useAuth } from '../context/AuthContext';
import { BudgetTier, TimeHorizon, UserPreferences } from '../types';
import {
  getUserPreferences,
  savePendingPreferences,
  saveUserPreferences,
} from '../utils/storage';

const CATEGORY_OPTIONS = [
  {
    id: 'concert',
    index: '01 • LIVE MUSIC',
    title: 'Concerts',
    desc: 'Arena tours, indie nights, symphony & festivals',
    accent: 'text-[#9B7BFF]',
    glow: 'bg-[#9B7BFF]/20',
  },
  {
    id: 'conference',
    index: '02 • SUMMITS',
    title: 'Conferences',
    desc: 'Tech keynotes, workshops & creator meetups',
    accent: 'text-[#E5A94C]',
    glow: 'bg-[#E5A94C]/20',
  },
  {
    id: 'sports',
    index: '03 • STADIUM',
    title: 'Sports',
    desc: 'Championship finals, cricket, football & derby nights',
    accent: 'text-[#56C2F0]',
    glow: 'bg-[#56C2F0]/20',
  },
  {
    id: 'theatre',
    index: '04 • STAGE ARTS',
    title: 'Theatre',
    desc: 'Drama, stand-up comedy specials & musicals',
    accent: 'text-rose-400',
    glow: 'bg-rose-500/20',
  },
];

const BUDGET_OPTIONS: { id: BudgetTier; label: string; sub: string }[] = [
  { id: 'under_50', label: 'Under $50', sub: 'Budget-friendly & indie picks' },
  { id: '50_150', label: '$50 – $150', sub: 'Sweet spot for arena & club nights' },
  { id: 'over_150', label: '$150+', sub: 'VIP, front row & major summits' },
  { id: 'any', label: 'Show Everything', sub: 'No price limit on recommendations' },
];

const TIME_OPTIONS: { id: TimeHorizon; label: string }[] = [
  { id: 'this_week', label: 'This Week' },
  { id: 'this_month', label: 'This Month' },
  { id: 'any', label: 'Any Upcoming Date' },
];

export const OnboardingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const existing = user ? getUserPreferences(user.id) : null;

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [categories, setCategories] = useState<string[]>(existing?.categories ?? []);
  const [preferredVenue, setPreferredVenue] = useState<string>(existing?.preferredVenue ?? '');
  const [timeHorizon, setTimeHorizon] = useState<TimeHorizon>(existing?.timeHorizon ?? 'any');
  const [budgetTier, setBudgetTier] = useState<BudgetTier>(existing?.budgetTier ?? 'any');

  const toggleCategory = (cat: string) => {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat],
    );
  };

  const finishOnboarding = (overridePrefs?: Partial<UserPreferences>) => {
    const prefs: UserPreferences = {
      categories: overridePrefs?.categories ?? categories,
      preferredVenue: overridePrefs?.preferredVenue ?? preferredVenue.trim(),
      timeHorizon: overridePrefs?.timeHorizon ?? timeHorizon,
      budgetTier: overridePrefs?.budgetTier ?? budgetTier,
      completedAt: new Date().toISOString(),
    };

    if (isAuthenticated && user) {
      saveUserPreferences(user.id, prefs);
      navigate('/discover');
    } else {
      savePendingPreferences(prefs);
      navigate('/register');
    }
  };

  const progressWidth = step === 1 ? 'w-1/3' : step === 2 ? 'w-2/3' : 'w-full';

  return (
    <ArchitecturalShell rightTelemetry={`ONBOARDING // STEP 0${step}`}>
      <header className="max-w-[1360px] w-full mx-auto px-5 sm:px-10 pt-8 flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-3 text-left"
        >
          <div className="w-8 h-8 rounded-lg bg-[#D4FF33] flex items-center justify-center text-black font-display font-bold">
            S
          </div>
          <span className="font-mono-tech text-sm font-bold tracking-[0.22em] text-white">
            STAGEPASS
          </span>
        </button>

        <div className="flex items-center gap-4">
          <span className="hidden sm:inline font-mono-tech text-[11px] tracking-[0.18em] text-zinc-500">
            ONBOARDING // STEP 0{step} OF 03
          </span>
          <button
            type="button"
            onClick={() =>
              finishOnboarding({
                categories: [],
                preferredVenue: '',
                timeHorizon: 'any',
                budgetTier: 'any',
              })
            }
            className="font-mono-tech text-xs tracking-[0.16em] uppercase px-4 py-2 rounded-full border border-white/15 text-zinc-300 hover:text-white transition"
          >
            SKIP FOR NOW →
          </button>
        </div>
      </header>

      <main className="max-w-[1360px] w-full mx-auto px-5 sm:px-10 py-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left Curation Engine Summary Rail */}
        <aside className="lg:col-span-4 rounded-3xl p-7 border border-white/15 glass-card">
          <div className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-[#D4FF33] mb-3">
            CURATION ENGINE
          </div>
          <h2 className="font-display text-3xl font-bold uppercase text-white mb-3">
            TAILOR YOUR BOX OFFICE
          </h2>
          <p className="text-sm text-zinc-400 mb-6 leading-relaxed">
            Tell us what moves you. We rank every upcoming event and surface your top 6 matches
            instantly.
          </p>

          <div className="space-y-2.5 mb-7 font-mono-tech text-xs">
            {[
              { num: 1, title: '01. EVENT VIBES' },
              { num: 2, title: '02. VENUE & TIMING' },
              { num: 3, title: '03. COMFORT BUDGET' },
            ].map((item) => {
              const active = step === item.num;
              const done = step > item.num;
              return (
                <div
                  key={item.num}
                  className={`flex items-center justify-between p-3 rounded-xl border ${
                    active
                      ? 'bg-[#D4FF33]/10 border-[#D4FF33]/40 text-[#D4FF33]'
                      : done
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                      : 'bg-white/[0.02] border-white/10 text-zinc-500'
                  }`}
                >
                  <span>{item.title}</span>
                  <span>{active ? 'ACTIVE' : done ? 'DONE' : 'PENDING'}</span>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-white/10">
            <span className="font-mono-tech text-[10px] tracking-widest uppercase text-zinc-500 block mb-2">
              SELECTED SIGNALS
            </span>
            <div className="flex flex-wrap gap-2">
              {categories.length === 0 ? (
                <span className="font-mono-tech text-[11px] px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-zinc-400">
                  ALL CATEGORIES
                </span>
              ) : (
                categories.map((cat) => (
                  <span
                    key={cat}
                    className="font-mono-tech text-[11px] px-2.5 py-1 rounded-full bg-[#D4FF33]/15 text-[#D4FF33] border border-[#D4FF33]/35 uppercase"
                  >
                    {cat} ✓
                  </span>
                ))
              )}
              {preferredVenue.trim() && (
                <span className="font-mono-tech text-[11px] px-2.5 py-1 rounded-full bg-white/10 text-white uppercase">
                  {preferredVenue.trim()}
                </span>
              )}
            </div>
          </div>
        </aside>

        {/* Right Interactive Step Panel */}
        <section className="lg:col-span-8">
          <div className="w-full h-1 bg-white/10 rounded-full mb-8 overflow-hidden">
            <div className={`h-full bg-[#D4FF33] transition-all duration-300 ${progressWidth}`} />
          </div>

          {step === 1 && (
            <>
              <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white mb-2">
                WHAT VIBES ARE YOU INTO?
              </h1>
              <p className="text-zinc-400 text-sm mb-6">
                Pick one or more categories (or leave empty to explore everything).
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                {CATEGORY_OPTIONS.map((cat) => {
                  const selected = categories.includes(cat.id);
                  return (
                    <button
                      type="button"
                      key={cat.id}
                      onClick={() => toggleCategory(cat.id)}
                      className={`relative text-left rounded-2xl p-6 border transition overflow-hidden cursor-pointer ${
                        selected
                          ? 'border-2 border-[#D4FF33] bg-[#111115]'
                          : 'border-white/15 bg-[#111115]/80 hover:border-white/30'
                      }`}
                    >
                      {selected && (
                        <div
                          className={`pointer-events-none absolute -bottom-10 -right-10 w-36 h-36 rounded-full blur-2xl ${cat.glow}`}
                        />
                      )}
                      <div className="flex items-center justify-between mb-3 relative z-10">
                        <span
                          className={`font-mono-tech text-xs tracking-[0.16em] uppercase ${cat.accent}`}
                        >
                          {cat.index}
                        </span>
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                            selected
                              ? 'bg-[#D4FF33] text-black'
                              : 'border border-white/20 text-transparent'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      </div>
                      <div className="font-display text-2xl font-bold text-white mb-1 relative z-10">
                        {cat.title}
                      </div>
                      <p className="text-xs text-zinc-400 relative z-10">{cat.desc}</p>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white mb-2">
                PREFERRED CITY OR VENUE?
              </h1>
              <p className="text-zinc-400 text-sm mb-6">
                Optional — helps us rank nearby venues and upcoming dates higher in your Top 6.
              </p>

              <div className="space-y-6 mb-8">
                <div>
                  <label className="font-mono-tech text-[10px] tracking-widest uppercase text-zinc-400 block mb-2">
                    CITY OR VENUE KEYWORD
                  </label>
                  <input
                    type="text"
                    value={preferredVenue}
                    onChange={(e) => setPreferredVenue(e.target.value)}
                    placeholder="e.g., Grand Arena, Mumbai, Convention Center (leave blank for anywhere)"
                    className="w-full px-4 py-3.5 rounded-2xl bg-[#111115] border border-white/15 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#D4FF33]"
                  />
                </div>

                <div>
                  <span className="font-mono-tech text-[10px] tracking-widest uppercase text-zinc-400 block mb-2">
                    WHEN DO YOU WANT TO GO?
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {TIME_OPTIONS.map((opt) => (
                      <button
                        type="button"
                        key={opt.id}
                        onClick={() => setTimeHorizon(opt.id)}
                        className={`rounded-2xl p-4 border font-mono-tech text-xs tracking-wider uppercase transition cursor-pointer ${
                          timeHorizon === opt.id
                            ? 'border-[#D4FF33] bg-[#D4FF33]/10 text-[#D4FF33] font-bold'
                            : 'border-white/15 bg-[#111115] text-zinc-300 hover:border-white/30'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white mb-2">
                COMFORT TICKET BUDGET?
              </h1>
              <p className="text-zinc-400 text-sm mb-6">
                Choose a typical price tier per seat — you can still browse all events anytime.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                {BUDGET_OPTIONS.map((opt) => {
                  const selected = budgetTier === opt.id;
                  return (
                    <button
                      type="button"
                      key={opt.id}
                      onClick={() => setBudgetTier(opt.id)}
                      className={`text-left rounded-2xl p-5 border transition cursor-pointer ${
                        selected
                          ? 'border-2 border-[#D4FF33] bg-[#111115]'
                          : 'border-white/15 bg-[#111115]/80 hover:border-white/30'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-display text-xl font-bold text-white">
                          {opt.label}
                        </span>
                        {selected && (
                          <span className="w-5 h-5 rounded-full bg-[#D4FF33] text-black flex items-center justify-center text-xs font-bold">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-400">{opt.sub}</p>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          <div className="flex items-center justify-between pt-6 border-t border-white/10">
            <button
              type="button"
              onClick={() => (step === 1 ? navigate('/') : setStep((s) => (s - 1) as 1 | 2 | 3))}
              className="font-mono-tech text-xs tracking-[0.16em] uppercase text-zinc-400 hover:text-white px-6 py-3 rounded-full border border-white/15 transition"
            >
              ← BACK
            </button>

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}
                className="rounded-full bg-[#D4FF33] hover:bg-[#c5f022] text-black font-mono-tech text-xs font-bold tracking-[0.16em] uppercase px-8 py-3.5 shadow-[0_0_30px_rgba(212,255,51,0.2)] transition cursor-pointer"
              >
                {step === 1 ? 'CONTINUE TO VENUE →' : 'CONTINUE TO BUDGET →'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => finishOnboarding()}
                className="rounded-full bg-[#D4FF33] hover:bg-[#c5f022] text-black font-mono-tech text-xs font-bold tracking-[0.16em] uppercase px-8 py-3.5 shadow-[0_0_30px_rgba(212,255,51,0.25)] transition cursor-pointer"
              >
                {isAuthenticated ? 'SEE MY TOP 6 PICKS →' : 'UNLOCK MY TOP 6 PICKS →'}
              </button>
            )}
          </div>
        </section>
      </main>
    </ArchitecturalShell>
  );
};
