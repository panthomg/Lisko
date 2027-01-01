import React, { useState } from 'react';
import { Check, Copy, Download, Terminal } from 'lucide-react';
import { BUILD_TARGETS } from '../data/codecMatrix';

interface BuildsPanelProps {
  onDownloadZip: () => void;
}

export function BuildsPanel({ onDownloadZip }: BuildsPanelProps) {
  const [selectedTriple, setSelectedTriple] = useState<string>(BUILD_TARGETS[0].triple);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const active = BUILD_TARGETS.find((t) => t.triple === selectedTriple) ?? BUILD_TARGETS[0];

  const copyText = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    });
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-tight text-white leading-[1.12]">
            Native Builds for Windows, macOS & Linux
          </h1>
          <p className="text-sm text-[#9BA1AE] leading-relaxed">
            Compile native, link-time-optimized release binaries directly from the included Rust workspace and GitHub Actions workflow.
          </p>
        </div>
        <button
          onClick={onDownloadZip}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#E86A33] hover:bg-[#F07B47] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Download Source Archive
        </button>
      </div>

      {/* Platform target selector grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {BUILD_TARGETS.map((target) => {
          const isSelected = target.triple === active.triple;
          return (
            <button
              key={target.triple}
              onClick={() => setSelectedTriple(target.triple)}
              className={`text-left p-5 rounded-xl border transition-colors cursor-pointer space-y-2 ${
                isSelected
                  ? 'bg-[#171B24] border-[#E86A33]'
                  : 'bg-[#111318] border-white/[0.08] hover:border-white/20'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-base font-semibold text-white">{target.os}</h2>
                <span className="text-[11px] font-mono text-[#8D93A1] truncate">
                  {target.arch.split(' ')[0]}
                </span>
              </div>
              <p className="font-mono text-[11px] text-[#E86A33] truncate">{target.triple}</p>
              <p className="text-xs text-[#9BA1AE] pt-1 leading-relaxed">
                {target.videoBackend} · {target.audioBackend}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected target build instructions */}
      <div className="bg-[#111318] border border-white/[0.08] rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-white/[0.08] grid sm:grid-cols-3 gap-6">
          <div>
            <p className="text-xs text-[#8D93A1]">Video & Presentation</p>
            <p className="text-sm font-medium text-white mt-1">{active.videoBackend}</p>
          </div>
          <div>
            <p className="text-xs text-[#8D93A1]">Audio Output</p>
            <p className="text-sm font-medium text-white mt-1">{active.audioBackend}</p>
          </div>
          <div>
            <p className="text-xs text-[#8D93A1]">Hardware Decoding</p>
            <p className="text-sm font-medium text-white mt-1">{active.hwDecode}</p>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#E6E7EB] inline-flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-[#8D93A1]" />
                01. Install native media dependencies
              </span>
              <button
                onClick={() => copyText('deps', active.depsCommand)}
                className="inline-flex items-center gap-1.5 text-xs text-[#9BA1AE] hover:text-white cursor-pointer"
              >
                {copiedId === 'deps' ? (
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
            </div>
            <pre className="p-4 rounded-lg bg-[#0B0C0F] border border-white/[0.06] font-mono text-xs text-[#D7DBE3] overflow-x-auto">
              <code>{active.depsCommand}</code>
            </pre>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#E6E7EB] inline-flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-[#8D93A1]" />
                02. Build optimized release binary
              </span>
              <button
                onClick={() => copyText('build', active.buildCommand)}
                className="inline-flex items-center gap-1.5 text-xs text-[#9BA1AE] hover:text-white cursor-pointer"
              >
                {copiedId === 'build' ? (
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
            </div>
            <pre className="p-4 rounded-lg bg-[#0B0C0F] border border-white/[0.06] font-mono text-xs text-[#D7DBE3] overflow-x-auto">
              <code>{active.buildCommand}</code>
            </pre>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#E6E7EB] inline-flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-[#8D93A1]" />
                Optional: Pure-Rust audio build (no FFmpeg system dependency)
              </span>
              <button
                onClick={() =>
                  copyText(
                    'pure',
                    'cargo build --release --no-default-features --features "symphonia-fastpath"'
                  )
                }
                className="inline-flex items-center gap-1.5 text-xs text-[#9BA1AE] hover:text-white cursor-pointer"
              >
                {copiedId === 'pure' ? (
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
            </div>
            <pre className="p-4 rounded-lg bg-[#0B0C0F] border border-white/[0.06] font-mono text-xs text-[#D7DBE3] overflow-x-auto">
              <code>
                cargo build --release --no-default-features --features &quot;symphonia-fastpath&quot;
              </code>
            </pre>
          </div>
        </div>
      </div>

      {/* Release profile rationale */}
      <section className="grid md:grid-cols-3 gap-6 border-t border-white/[0.08] pt-8">
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-white">Full Link-Time Optimization</h3>
          <p className="text-xs text-[#9BA1AE] leading-relaxed">
            <span className="font-mono text-[#E6E7EB]">lto = &quot;fat&quot;</span> and{' '}
            <span className="font-mono text-[#E6E7EB]">codegen-units = 1</span> inline audio DSP, subtitle binary search, and frame pacing across crate boundaries.
          </p>
        </div>
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-white">Zero Unwind Overhead</h3>
          <p className="text-xs text-[#9BA1AE] leading-relaxed">
            Release builds use <span className="font-mono text-[#E6E7EB]">panic = &quot;abort&quot;</span> and symbol stripping to cut binary size and avoid runtime stack unwinding tables.
          </p>
        </div>
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-white">Automated Release Matrix</h3>
          <p className="text-xs text-[#9BA1AE] leading-relaxed">
            Push any <span className="font-mono text-[#E6E7EB]">v*</span> tag and the bundled{' '}
            <span className="font-mono text-[#E6E7EB]">.github/workflows/release.yml</span> workflow builds native artifacts for Windows x64, macOS Apple Silicon, macOS Intel, and Linux x64.
          </p>
        </div>
      </section>
    </div>
  );
}
