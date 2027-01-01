import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, Search } from 'lucide-react';
import { RUST_FILE_STATS, RUST_PROJECT_FILES, type ProjectFile } from '../data/rustProject';
import { downloadSingleFile } from '../utils/zipDownload';

interface RustSourceExplorerProps {
  onDownloadZip: () => void;
}

const CATEGORIES: Array<'All' | ProjectFile['category']> = [
  'All',
  'Core',
  'Engine',
  'Platform',
  'Shaders',
  'UI & Build',
];

export function RustSourceExplorer({ onDownloadZip }: RustSourceExplorerProps) {
  const [selectedPath, setSelectedPath] = useState<string>('Cargo.toml');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ProjectFile['category']>('All');
  const [query, setQuery] = useState('');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const filteredFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RUST_PROJECT_FILES.filter((file) => {
      if (categoryFilter !== 'All' && file.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        file.path.toLowerCase().includes(q) ||
        file.summary.toLowerCase().includes(q) ||
        file.content.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, query]);

  const activeFile =
    RUST_PROJECT_FILES.find((f) => f.path === selectedPath) ?? filteredFiles[0] ?? RUST_PROJECT_FILES[0];

  const handleCopy = () => {
    navigator.clipboard?.writeText(activeFile.content).then(() => {
      setCopiedPath(activeFile.path);
      window.setTimeout(() => setCopiedPath(null), 1600);
    });
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-tight text-white leading-[1.12]">
            Cross-Platform Rust Repository
          </h1>
          <p className="text-sm text-[#9BA1AE] leading-relaxed">
            Inspect every crate module—zero-copy <span className="font-mono text-[#E6E7EB]">wgpu</span> presentation, lock-free <span className="font-mono text-[#E6E7EB]">cpal</span> audio clock, dual Symphonia/FFmpeg demuxer, WGSL HDR shaders, and Windows/macOS/Linux platform hooks.
          </p>
          <p className="text-xs text-[#8D93A1] font-mono tabular-nums">
            {RUST_FILE_STATS.totalFiles} source files · {RUST_FILE_STATS.totalLines.toLocaleString()} lines · MIT / Apache-2.0
          </p>
        </div>
        <button
          onClick={onDownloadZip}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#E86A33] hover:bg-[#F07B47] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Download lisko-player-rust.zip
        </button>
      </div>

      {/* Category filter + search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
        <div className="flex flex-wrap items-center gap-1 bg-[#12141A] p-1 rounded-lg border border-white/[0.06]">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#20242E] text-white'
                  : 'text-[#8D93A1] hover:text-[#E6E7EB]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <label className="relative block sm:w-72">
          <Search className="w-3.5 h-3.5 text-[#6F7685] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter files or symbols..."
            className="w-full h-9 pl-9 pr-3 rounded-md bg-[#12141A] border border-white/[0.08] text-xs text-white placeholder:text-[#6F7685] focus:border-[#E86A33] focus:outline-none"
          />
        </label>
      </div>

      {/* Split explorer */}
      <div className="grid lg:grid-cols-[310px_minmax(0,1fr)] gap-5 items-stretch">
        <nav
          aria-label="Project files"
          className="bg-[#111318] border border-white/[0.08] rounded-xl overflow-hidden flex flex-col max-h-[680px]"
        >
          <div className="px-4 py-3 border-b border-white/[0.08] text-xs font-mono text-[#8D93A1] tabular-nums">
            lisko-player/ · {filteredFiles.length} shown
          </div>
          <div className="overflow-y-auto divide-y divide-white/[0.05] flex-1">
            {filteredFiles.map((file) => {
              const selected = activeFile.path === file.path;
              return (
                <button
                  key={file.path}
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                    selected ? 'bg-[#191D26]' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <FileCode2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        selected ? 'text-[#E86A33]' : 'text-[#6F7685]'
                      }`}
                    />
                    <span
                      className={`font-mono text-xs truncate ${
                        selected ? 'text-white font-medium' : 'text-[#C5C9D3]'
                      }`}
                    >
                      {file.path}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8D93A1] mt-1 line-clamp-2 leading-relaxed">
                    {file.summary}
                  </p>
                </button>
              );
            })}
            {filteredFiles.length === 0 && (
              <div className="px-4 py-8 text-center text-xs text-[#8D93A1]">
                No files match &ldquo;{query}&rdquo;.
              </div>
            )}
          </div>
        </nav>

        {/* Code Viewer */}
        <article className="bg-[#111318] border border-white/[0.08] rounded-xl overflow-hidden flex flex-col max-h-[680px]">
          <header className="px-5 py-3.5 border-b border-white/[0.08] bg-[#0E1015] flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-xs font-medium text-white truncate">
                {activeFile.path}
              </p>
              <p className="text-xs text-[#8D93A1] mt-0.5 line-clamp-1">
                {activeFile.category} · {activeFile.content.split('\n').length} lines ·{' '}
                {activeFile.language.toUpperCase()}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#181B22] hover:bg-[#222630] text-xs font-medium text-[#E6E7EB] transition-colors cursor-pointer"
              >
                {copiedPath === activeFile.path ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#E86A33]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </button>
              <button
                onClick={() => downloadSingleFile(activeFile)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#181B22] hover:bg-[#222630] text-xs font-medium text-[#E6E7EB] transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Save File
              </button>
            </div>
          </header>

          <div className="overflow-auto flex-1 bg-[#0B0C0F]">
            <pre className="p-5 font-mono text-[12.5px] leading-[1.65] text-[#D7DBE3] tabular-nums">
              <code>
                {activeFile.content.split('\n').map((line, i) => (
                  <div key={i} className="flex gap-5 hover:bg-white/[0.02] -mx-5 px-5">
                    <span className="select-none text-[#4F5563] text-right w-7 shrink-0">
                      {i + 1}
                    </span>
                    <span className="whitespace-pre">{line || ' '}</span>
                  </div>
                ))}
              </code>
            </pre>
          </div>
        </article>
      </div>
    </div>
  );
}
