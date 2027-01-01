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
          <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-tight text-[var(--text-primary)] leading-[1.12]">
            Cross-Platform Rust Repository
          </h1>
          <p className="text-sm text-[var(--text-muted)] leading-relaxed">
            Inspect every crate module—zero-copy <span className="font-mono text-[var(--text-primary)]">wgpu</span> presentation, lock-free <span className="font-mono text-[var(--text-primary)]">cpal</span> audio clock, dual Symphonia/FFmpeg demuxer, WGSL HDR shaders, and Windows/macOS/Linux platform hooks.
          </p>
          <p className="text-xs text-[var(--text-muted)] font-mono tabular-nums">
            {RUST_FILE_STATS.totalFiles} source files · {RUST_FILE_STATS.totalLines.toLocaleString()} lines · MIT / Apache-2.0
          </p>
        </div>
        <button
          onClick={onDownloadZip}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Download lisko-player-rust.zip
        </button>
      </div>

      {/* Category filter + search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
        <div className="flex flex-wrap items-center gap-1 bg-[var(--bg-surface-alt)] p-1 rounded-lg border border-[var(--border-subtle)]">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <label className="relative block sm:w-72">
          <Search className="w-3.5 h-3.5 text-[var(--text-subtle)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter files or symbols..."
            className="w-full h-9 pl-9 pr-3 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none"
          />
        </label>
      </div>

      {/* Split explorer */}
      <div className="grid lg:grid-cols-[310px_minmax(0,1fr)] gap-5 items-stretch">
        <nav
          aria-label="Project files"
          className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden flex flex-col max-h-[680px]"
        >
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-xs font-mono text-[var(--text-muted)] tabular-nums">
            lisko-player/ · {filteredFiles.length} shown
          </div>
          <div className="overflow-y-auto divide-y divide-[var(--border-subtle)] flex-1">
            {filteredFiles.map((file) => {
              const selected = activeFile.path === file.path;
              return (
                <button
                  key={file.path}
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                    selected ? 'bg-[var(--bg-elevated)]' : 'hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <FileCode2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        selected ? 'text-[var(--accent-text)]' : 'text-[var(--text-subtle)]'
                      }`}
                    />
                    <span
                      className={`font-mono text-xs truncate ${
                        selected ? 'text-[var(--text-primary)] font-semibold' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {file.path}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] mt-1 line-clamp-2 leading-relaxed">
                    {file.summary}
                  </p>
                </button>
              );
            })}
            {filteredFiles.length === 0 && (
              <div className="px-4 py-8 text-center text-xs text-[var(--text-muted)]">
                No files match &ldquo;{query}&rdquo;.
              </div>
            )}
          </div>
        </nav>

        {/* Code Viewer */}
        <article className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden flex flex-col max-h-[680px]">
          <header className="px-5 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-xs font-semibold text-[var(--text-primary)] truncate">
                {activeFile.path}
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 line-clamp-1">
                {activeFile.category} · {activeFile.content.split('\n').length} lines ·{' '}
                {activeFile.language.toUpperCase()}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--bg-elevated)] hover:opacity-90 text-xs font-medium text-[var(--text-primary)] transition-opacity cursor-pointer"
              >
                {copiedPath === activeFile.path ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--accent-text)]" />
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--bg-elevated)] hover:opacity-90 text-xs font-medium text-[var(--text-primary)] transition-opacity cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Save File
              </button>
            </div>
          </header>

          <div className="overflow-auto flex-1 bg-[var(--bg-code)]">
            <pre className="p-5 font-mono text-[12.5px] leading-[1.65] text-[var(--text-secondary)] tabular-nums">
              <code>
                {activeFile.content.split('\n').map((line, i) => (
                  <div key={i} className="flex gap-5 hover:bg-[var(--bg-hover)] -mx-5 px-5">
                    <span className="select-none text-[var(--text-subtle)] text-right w-7 shrink-0">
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
