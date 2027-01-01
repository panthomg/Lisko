import React from 'react';
import { THEMES, type ThemeId } from '../theme';

interface ThemeSwitcherProps {
  theme: ThemeId;
  onChange: (next: ThemeId) => void;
}

export function ThemeSwitcher({ theme, onChange }: ThemeSwitcherProps) {
  return (
    <div
      role="group"
      aria-label="Theme"
      className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]"
    >
      {THEMES.map((item) => {
        const active = item.id === theme;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            title={item.description}
            aria-pressed={active}
            className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              active
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs border border-[var(--border-strong)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
            }`}
          >
            <span className="inline-flex items-center gap-[2px]" aria-hidden="true">
              {item.swatches.map((hex, i) => (
                <span
                  key={`${item.id}-${i}`}
                  className="w-2 h-2 block border border-black/15"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </span>
            <span>{item.name}</span>
          </button>
        );
      })}
    </div>
  );
}
