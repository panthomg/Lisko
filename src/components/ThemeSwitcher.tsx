import React from 'react';
import { THEMES, type ThemeId } from '../theme';

interface ThemeSwitcherProps {
  theme: ThemeId;
  onChange: (next: ThemeId) => void;
  compact?: boolean;
}

export function ThemeSwitcher({ theme, onChange, compact = false }: ThemeSwitcherProps) {
  return (
    <div
      role="group"
      aria-label="Theme"
      className={`inline-flex items-center rounded-lg bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] ${
        compact ? 'gap-0.5 p-0.5' : 'gap-1 p-1'
      }`}
    >
      {THEMES.map((item) => {
        const active = item.id === theme;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            title={`${item.name} — ${item.description}`}
            aria-label={`Switch to ${item.name} theme`}
            aria-pressed={active}
            className={`inline-flex items-center whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              compact ? 'gap-1 px-2 py-1 rounded-md' : 'gap-2 px-3 py-1.5 text-xs font-medium rounded-md'
            } ${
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
            {!compact && <span>{item.name}</span>}
          </button>
        );
      })}
    </div>
  );
}
