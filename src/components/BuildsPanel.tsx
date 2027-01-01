import React, { useState } from 'react';
import { Check, Copy, Download, Monitor, Terminal } from 'lucide-react';
import { BUILD_TARGETS } from '../data/codecMatrix';
import { RUST_PROJECT_FILES } from '../data/rustProject';
import { downloadSingleFile } from '../utils/zipDownload';
import { PWAInstallButton } from './PWAInstallButton';

interface BuildsPanelProps {
  onDownloadZip: () => void;
}

const INSTALLER_MAP = {
  Windows: {
    scriptPath: 'scripts/install-windows.ps1',
    launcherPath: 'scripts/Install-Lisko-Windows.cmd',
    launcherHint: 'Extract the ZIP and double-click scripts\\Install-Lisko-Windows.cmd.',
    runCmd: 'powershell -ExecutionPolicy Bypass -File .\\scripts\\install-windows.ps1',
    output: 'Installs Lisko.exe + FFmpeg DLLs into %LOCALAPPDATA%\\Lisko and adds a Start Menu shortcut.',
  },
  macOS: {
    scriptPath: 'scripts/install-macos.sh',
    launcherPath: 'scripts/Install-Lisko-macOS.command',
    launcherHint: 'Extract the ZIP and double-click scripts/Install-Lisko-macOS.command.',
    runCmd: 'bash ./scripts/install-macos.sh',
    output: 'Builds and installs a native Lisko.app bundle into /Applications.',
  },
  Linux: {
    scriptPath: 'scripts/install-linux.sh',
    launcherPath: null,
    launcherHint: 'Extract the ZIP and run install-linux.sh once in Terminal.',
    runCmd: 'bash ./scripts/install-linux.sh',
    output: 'Installs /usr/local/bin/lisko and adds a desktop application launcher.',
  },
} as const;

export function BuildsPanel({ onDownloadZip }: BuildsPanelProps) {
  const [selectedTriple, setSelectedTriple] = useState<string>(BUILD_TARGETS[0].triple);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const active = BUILD_TARGETS.find((t) => t.triple === selectedTriple) ?? BUILD_TARGETS[0];
  const installerInfo = INSTALLER_MAP[active.os];
  const installerFile = RUST_PROJECT_FILES.find((f) => f.path === installerInfo.scriptPath);
  const launcherFile = installerInfo.launcherPath
    ? RUST_PROJECT_FILES.find((f) => f.path === installerInfo.launcherPath)
    : undefined;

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
          <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-tight text-[var(--text-primary)] leading-[1.12]">
            Install Lisko
          </h1>
          <p className="text-sm text-[var(--text-muted)] leading-relaxed">
            Install the standalone desktop web app in one click below—no terminal or build tools
            required. For the native Rust engine (MKV, HEVC, AV1, HDR), signed{' '}
            <span className="font-mono text-[var(--text-primary)]">.exe</span> and{' '}
            <span className="font-mono text-[var(--text-primary)]">.dmg</span> binaries cannot be
            compiled inside this browser sandbox, so use the double-click launcher scripts inside
            the source archive or push a tag to GitHub Actions.
          </p>
        </div>
        <button
          onClick={onDownloadZip}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-strong)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Download Source &amp; Launchers
        </button>
      </div>

      {/* Zero-terminal one-click desktop app card */}
      <div className="bg-[var(--bg-elevated)] border border-[var(--accent)] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-lg bg-[var(--accent-soft)] flex items-center justify-center shrink-0">
            <Monitor className="w-5 h-5 text-[var(--accent-text)]" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              One-Click Desktop App (Recommended)
            </h2>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed max-w-xl">
              Installs Lisko as an offline-ready standalone window on Windows, macOS, Linux, or
              mobile—complete with local video/audio playback, 10-band EQ, SRT/VTT subtitles, and
              true fullscreen. Zero terminal commands.
            </p>
          </div>
        </div>
        <div className="shrink-0">
          <PWAInstallButton />
        </div>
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
                  ? 'bg-[var(--bg-elevated)] border-[var(--accent)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-base font-semibold text-[var(--text-primary)]">{target.os}</h2>
                <span className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                  {target.arch.split(' ')[0]}
                </span>
              </div>
              <p className="font-mono text-[11px] text-[var(--accent-text)] truncate">{target.triple}</p>
              <p className="text-xs text-[var(--text-muted)] pt-1 leading-relaxed">
                {target.videoBackend} · {target.audioBackend}
              </p>
            </button>
          );
        })}
      </div>

      {/* Native Rust installer box */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Native Rust Installer for {active.os}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {installerInfo.launcherHint} {installerInfo.output}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {launcherFile && (
              <button
                onClick={() => downloadSingleFile(launcherFile)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-xs font-semibold text-[var(--accent-fg)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download {launcherFile.path.split('/').pop()}
              </button>
            )}
            {installerFile && (
              <button
                onClick={() => downloadSingleFile(installerFile)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-[var(--bg-elevated)] hover:opacity-90 border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download {installerInfo.scriptPath.split('/').pop()}
              </button>
            )}
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Or run manually inside the extracted lisko-player/ folder</span>
            <button
              onClick={() => copyText('installer', installerInfo.runCmd)}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {copiedId === 'installer' ? (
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
          </div>
          <pre className="p-4 rounded-lg bg-[var(--bg-code)] border border-[var(--border-subtle)] font-mono text-xs text-[var(--text-secondary)] overflow-x-auto">
            <code>{installerInfo.runCmd}</code>
          </pre>
        </div>
      </div>

      {/* Selected target build instructions */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-[var(--border-subtle)] grid sm:grid-cols-3 gap-6">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Video & Presentation</p>
            <p className="text-sm font-medium text-[var(--text-primary)] mt-1">{active.videoBackend}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">Audio Output</p>
            <p className="text-sm font-medium text-[var(--text-primary)] mt-1">{active.audioBackend}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">Hardware Decoding</p>
            <p className="text-sm font-medium text-[var(--text-primary)] mt-1">{active.hwDecode}</p>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                01. Install native media dependencies
              </span>
              <button
                onClick={() => copyText('deps', active.depsCommand)}
                className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {copiedId === 'deps' ? (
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
            </div>
            <pre className="p-4 rounded-lg bg-[var(--bg-code)] border border-[var(--border-subtle)] font-mono text-xs text-[var(--text-secondary)] overflow-x-auto">
              <code>{active.depsCommand}</code>
            </pre>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                02. Build optimized release binary
              </span>
              <button
                onClick={() => copyText('build', active.buildCommand)}
                className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {copiedId === 'build' ? (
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
            </div>
            <pre className="p-4 rounded-lg bg-[var(--bg-code)] border border-[var(--border-subtle)] font-mono text-xs text-[var(--text-secondary)] overflow-x-auto">
              <code>{active.buildCommand}</code>
            </pre>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                Optional: Pure-Rust audio build (no FFmpeg system dependency)
              </span>
              <button
                onClick={() =>
                  copyText(
                    'pure',
                    'cargo build --release --no-default-features --features "symphonia-fastpath"'
                  )
                }
                className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {copiedId === 'pure' ? (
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
            </div>
            <pre className="p-4 rounded-lg bg-[var(--bg-code)] border border-[var(--border-subtle)] font-mono text-xs text-[var(--text-secondary)] overflow-x-auto">
              <code>
                cargo build --release --no-default-features --features &quot;symphonia-fastpath&quot;
              </code>
            </pre>
          </div>
        </div>
      </div>

      {/* Release profile rationale */}
      <section className="grid md:grid-cols-3 gap-6 border-t border-[var(--border-subtle)] pt-8">
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">Full Link-Time Optimization</h3>
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            <span className="font-mono text-[var(--text-primary)]">lto = &quot;fat&quot;</span> and{' '}
            <span className="font-mono text-[var(--text-primary)]">codegen-units = 1</span> inline audio DSP, subtitle binary search, and frame pacing across crate boundaries.
          </p>
        </div>
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">Zero Unwind Overhead</h3>
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            Release builds use <span className="font-mono text-[var(--text-primary)]">panic = &quot;abort&quot;</span> and symbol stripping to cut binary size and avoid runtime stack unwinding tables.
          </p>
        </div>
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">Automated Release Matrix</h3>
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            Push any <span className="font-mono text-[var(--text-primary)]">v*</span> tag and the bundled{' '}
            <span className="font-mono text-[var(--text-primary)]">.github/workflows/release.yml</span> workflow builds native artifacts for Windows x64, macOS Apple Silicon, macOS Intel, and Linux x64.
          </p>
        </div>
      </section>
    </div>
  );
}
