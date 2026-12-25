import React from 'react';
import { AVAILABLE_LANGUAGES, LANGUAGE_COLORS } from '../data/guides.js';
import { Check } from 'lucide-react';

export default function LanguageSelector({
  selected = [],
  onChange,
  maxSelect = null,
  compact = false,
}) {
  const toggleLanguage = (lang) => {
    const exists = selected.includes(lang);
    if (exists) {
      onChange(selected.filter((l) => l !== lang));
      return;
    }
    if (maxSelect && selected.length >= maxSelect) {
      onChange([...selected.slice(1), lang]);
      return;
    }
    onChange([...selected, lang]);
  };

  return (
    <div className="flex flex-wrap gap-2">
      {AVAILABLE_LANGUAGES.map((lang) => {
        const active = selected.includes(lang);
        const dotColor = LANGUAGE_COLORS[lang] || '#8b949e';
        return (
          <button
            key={lang}
            type="button"
            onClick={() => toggleLanguage(lang)}
            aria-pressed={active}
            className={`inline-flex items-center gap-1.5 rounded-full border font-medium transition-all ${
              compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-xs'
            } ${
              active
                ? 'border-[#388bfd] bg-[#1f6feb]/20 text-[#e6edf3] shadow-sm'
                : 'border-[#30363d] bg-[#0d1117] text-[#8b949e] hover:border-[#484f58] hover:text-[#e6edf3]'
            }`}
          >
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0"
              style={{ backgroundColor: dotColor }}
              aria-hidden="true"
            />
            <span>{lang}</span>
            {active && <Check className="h-3 w-3 text-[#58a6ff]" />}
          </button>
        );
      })}
    </div>
  );
}
