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
          <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-tight text-white leading-[1.12]">
            Formats & Architecture
          </h1>
          <p className="text-sm text-[#9BA1AE] leading-relaxed">
            How Lisko compares architecturally against VLC, mpv, and IINA—and which containers, codecs, subtitles, and network protocols decode natively in the Rust build versus directly in this browser preview.
          </p>
        </div>

        <div className="bg-[#111318] border border-white/[0.08] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#0E1015] text-xs font-medium text-[#9BA1AE]">
                  <th className="py-3.5 px-5">Architecture</th>
                  <th className="py-3.5 px-5 text-[#F4A582]">Lisko (Rust)</th>
                  <th className="py-3.5 px-5">VLC</th>
                  <th className="py-3.5 px-5">mpv</th>
                  <th className="py-3.5 px-5">IINA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {PLAYER_COMPARISON.map((row) => (
                  <tr key={row.dimension} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3.5 px-5 font-medium text-[#E6E7EB] whitespace-nowrap">
                      {row.dimension}
                    </td>
                    <td className="py-3.5 px-5 text-white font-medium">{row.kestrel}</td>
                    <td className="py-3.5 px-5 text-[#9BA1AE]">{row.vlc}</td>
                    <td className="py-3.5 px-5 text-[#9BA1AE]">{row.mpv}</td>
                    <td className="py-3.5 px-5 text-[#9BA1AE]">{row.iina}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 border-t border-white/[0.06] text-[11px] text-[#7D8494]">
            Note: Cold-start figures reflect architectural design targets and published typical ranges, not live benchmarks run on your hardware.
          </div>
        </div>
      </section>

      {/* Universal Codec Matrix */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-white tracking-tight">
              Codec & Container Support
            </h2>
            <p className="text-xs text-[#9BA1AE]">
              Every format listed runs in the native Rust binary; browser support depends on your OS and browser decoders.
            </p>
          </div>
          <label className="relative block sm:w-72">
            <Search className="w-3.5 h-3.5 text-[#6F7685] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search MKV, AV1, FLAC, ASS..."
              className="w-full h-9 pl-9 pr-3 rounded-md bg-[#12141A] border border-white/[0.08] text-xs text-white placeholder:text-[#6F7685] focus:border-[#E86A33] focus:outline-none"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-[#12141A] p-1 rounded-lg border border-white/[0.06] w-fit">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                category === cat
                  ? 'bg-[#20242E] text-white'
                  : 'text-[#8D93A1] hover:text-[#E6E7EB]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="bg-[#111318] border border-white/[0.08] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#0E1015] text-xs font-medium text-[#9BA1AE]">
                  <th className="py-3.5 px-5">Format</th>
                  <th className="py-3.5 px-5">Category</th>
                  <th className="py-3.5 px-5">Decoder Backend</th>
                  <th className="py-3.5 px-5">Hardware Path</th>
                  <th className="py-3.5 px-5">Web Preview</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {rows.map((entry) => (
                  <tr key={entry.name} className="hover:bg-white/[0.02] transition-colors align-top">
                    <td className="py-3.5 px-5">
                      <div className="font-medium text-white">{entry.name}</div>
                      <div className="font-mono text-[11px] text-[#8D93A1] mt-0.5">
                        {entry.extensions}
                      </div>
                      <p className="text-[11px] text-[#7D8494] mt-1 max-w-sm leading-relaxed">
                        {entry.notes}
                      </p>
                    </td>
                    <td className="py-3.5 px-5 text-[#C5C9D3] whitespace-nowrap">
                      {entry.category}
                    </td>
                    <td className="py-3.5 px-5 font-mono text-[11px] text-[#C5C9D3] whitespace-nowrap">
                      {entry.backend}
                    </td>
                    <td className="py-3.5 px-5 text-[#9BA1AE]">{entry.hwAccel}</td>
                    <td
                      className={`py-3.5 px-5 whitespace-nowrap font-medium ${
                        entry.browserPlayable === 'Native'
                          ? 'text-[#E6E7EB]'
                          : entry.browserPlayable === 'Partial'
                            ? 'text-[#D9B08C]'
                            : 'text-[#8D93A1]'
                      }`}
                    >
                      {entry.browserPlayable}
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-xs text-[#8D93A1]">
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
