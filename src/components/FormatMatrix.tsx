import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  FORMAT_MATRIX,
  PLAYER_COMPARISON,
  type FormatCategory,
} from '../data/codecMatrix';

const CATEGORIES: Array<'All' | FormatCategory> = [
  'All',
  'Container',
  'Video Codec',
  'Audio Codec',
  'Subtitle',
  'Streaming',
];

export function FormatMatrix() {
  const [category, setCategory] = useState<'All' | FormatCategory>('All');
  const [search, setSearch] = useState('');

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FORMAT_MATRIX.filter((entry) => {
      if (category !== 'All' && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.extensions.toLowerCase().includes(q) ||
        entry.backend.toLowerCase().includes(q) ||
        entry.notes.toLowerCase().includes(q)
      );
    });
  }, [category, search]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      {/* Architecture comparison vs VLC / mpv / IINA */}
      <section className="space-y-5">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-tight text-[var(--text-primary)] leading-[1.12]">
            Formats & Architecture
          </h1>
          <p className="text-sm text-[var(--text-muted)] leading-relaxed">
            How Lisko compares architecturally against VLC, mpv, and IINA—and which containers, codecs, subtitles, and network protocols decode natively in the Rust build versus directly in this browser preview.
          </p>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-xs font-medium text-[var(--text-muted)]">
                  <th className="py-3.5 px-5">Architecture</th>
                  <th className="py-3.5 px-5 text-[var(--accent-text)] font-semibold">Lisko (Rust)</th>
                  <th className="py-3.5 px-5">VLC</th>
                  <th className="py-3.5 px-5">mpv</th>
                  <th className="py-3.5 px-5">IINA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                {PLAYER_COMPARISON.map((row) => (
                  <tr key={row.dimension} className="hover:bg-[var(--bg-hover)] transition-colors">
                    <td className="py-3.5 px-5 font-medium text-[var(--text-primary)] whitespace-nowrap">
                      {row.dimension}
                    </td>
                    <td className="py-3.5 px-5 text-[var(--text-primary)] font-semibold">{row.kestrel}</td>
                    <td className="py-3.5 px-5 text-[var(--text-muted)]">{row.vlc}</td>
                    <td className="py-3.5 px-5 text-[var(--text-muted)]">{row.mpv}</td>
                    <td className="py-3.5 px-5 text-[var(--text-muted)]">{row.iina}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)]">
            Note: Cold-start figures reflect architectural design targets and published typical ranges, not live benchmarks run on your hardware.
          </div>
        </div>
      </section>

      {/* Universal Codec Matrix */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight">
              Codec & Container Support
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Every format listed runs in the native Rust binary; browser support depends on your OS and browser decoders.
            </p>
          </div>
          <label className="relative block sm:w-72">
            <Search className="w-3.5 h-3.5 text-[var(--text-subtle)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search MKV, AV1, FLAC, ASS..."
              className="w-full h-9 pl-9 pr-3 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-[var(--bg-surface-alt)] p-1 rounded-lg border border-[var(--border-subtle)] w-fit">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                category === cat
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-xs font-medium text-[var(--text-muted)]">
                  <th className="py-3.5 px-5">Format</th>
                  <th className="py-3.5 px-5">Category</th>
                  <th className="py-3.5 px-5">Decoder Backend</th>
                  <th className="py-3.5 px-5">Hardware Path</th>
                  <th className="py-3.5 px-5">Web Preview</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                {rows.map((entry) => (
                  <tr key={entry.name} className="hover:bg-[var(--bg-hover)] transition-colors align-top">
                    <td className="py-3.5 px-5">
                      <div className="font-medium text-[var(--text-primary)]">{entry.name}</div>
                      <div className="font-mono text-[11px] text-[var(--text-muted)] mt-0.5">
                        {entry.extensions}
                      </div>
                      <p className="text-[11px] text-[var(--text-subtle)] mt-1 max-w-sm leading-relaxed">
                        {entry.notes}
                      </p>
                    </td>
                    <td className="py-3.5 px-5 text-[var(--text-secondary)] whitespace-nowrap">
                      {entry.category}
                    </td>
                    <td className="py-3.5 px-5 font-mono text-[11px] text-[var(--text-secondary)] whitespace-nowrap">
                      {entry.backend}
                    </td>
                    <td className="py-3.5 px-5 text-[var(--text-muted)]">{entry.hwAccel}</td>
                    <td
                      className={`py-3.5 px-5 whitespace-nowrap font-medium ${
                        entry.browserPlayable === 'Native'
                          ? 'text-[var(--text-primary)]'
                          : entry.browserPlayable === 'Partial'
                            ? 'text-[var(--accent-text)]'
                            : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {entry.browserPlayable}
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-xs text-[var(--text-muted)]">
                      No formats match &ldquo;{search}&rdquo;.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
