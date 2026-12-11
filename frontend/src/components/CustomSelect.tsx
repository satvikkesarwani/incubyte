import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  dotClass?: string;
}

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  variant?: 'input' | 'pill';
  ariaLabel?: string;
  id?: string;
}

/**
 * Custom glassmorphic dropdown selector replacing native OS <select> menus.
 */
export const CustomSelect: React.FC<CustomSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Select...',
  variant = 'input',
  ariaLabel,
  id,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = options.find((opt) => opt.value === value);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const triggerClasses =
    variant === 'pill'
      ? 'inline-flex items-center justify-between gap-3 px-4 py-2 rounded-full bg-[#111115] border border-white/15 hover:border-white/30 font-mono-tech text-xs text-zinc-200 transition cursor-pointer min-w-[215px]'
      : 'w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 hover:border-white/30 text-sm text-white transition cursor-pointer text-left';

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`${triggerClasses} ${open ? 'border-[#D4FF33]/70 ring-1 ring-[#D4FF33]/30' : ''}`}
      >
        <span className="flex items-center gap-2 truncate">
          {selected?.dotClass && <span className={`w-2 h-2 rounded-full shrink-0 ${selected.dotClass}`} />}
          <span className="truncate">{selected ? selected.label : placeholder}</span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#D4FF33]' : ''
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className="absolute right-0 left-0 mt-2 z-50 rounded-2xl p-1.5 border border-white/20 glass-modal shadow-2xl space-y-0.5 min-w-[190px]"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left transition cursor-pointer ${
                    variant === 'pill' ? 'font-mono-tech text-xs' : 'text-sm'
                  } ${
                    isSelected
                      ? 'bg-[#D4FF33]/15 text-[#D4FF33] font-semibold'
                      : 'text-zinc-200 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    {opt.dotClass && <span className={`w-2 h-2 rounded-full shrink-0 ${opt.dotClass}`} />}
                    <span className="truncate">{opt.label}</span>
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-[#D4FF33] shrink-0" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
