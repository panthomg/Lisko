import React, { useCallback, useEffect, useState } from 'react';
import { AppWindow, Download } from 'lucide-react';
import { PlayerStudio } from './components/PlayerStudio';
import { RustSourceExplorer } from './components/RustSourceExplorer';
import { FormatMatrix } from './components/FormatMatrix';
import { BuildsPanel } from './components/BuildsPanel';
import { LiskoLogoMark } from './components/LiskoLogo';
import { ThemeSwitcher } from './components/ThemeSwitcher';
import { PWAInstallButton } from './components/PWAInstallButton';
import { applyTheme, loadSavedTheme, type ThemeId } from './theme';
import { downloadRustProjectZip } from './utils/zipDownload';

type AppView = 'player' | 'source' | 'formats' | 'builds';

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'player', label: 'Player' },
  { id: 'source', label: 'Rust Source' },
  { id: 'formats', label: 'Formats' },
  { id: 'builds', label: 'Builds' },
];

function detectAppMode(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get('mode') === 'app') return true;
  if (window.matchMedia('(display-mode: standalone)').matches) return true;
  if ((window.navigator as unknown as { standalone?: boolean }).standalone === true) return true;
  return false;
}

export default function App() {
  const [view, setView] = useState<AppView>('player');
  const [theme, setTheme] = useState<ThemeId>(() => loadSavedTheme());
  const [appMode, setAppMode] = useState<boolean>(() => detectAppMode());
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const mq = window.matchMedia('(display-mode: standalone)');
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) setAppMode(true);
    };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const handleDownloadZip = useCallback(() => {
    const result = downloadRustProjectZip();
    const kb = Math.max(1, Math.round(result.bytes / 1024));
    setNotice(`Downloaded lisko-player-rust.zip (${result.fileCount} files · ${kb} KB)`);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 3000);
    return () => window.clearTimeout(t);
  }, [notice]);

  const showWebChrome = !appMode;

  return (
    <div
      className={
        appMode
          ? 'h-screen w-screen overflow-hidden flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]'
          : 'min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]'
      }
    >
      {/* Top Bar Contract (web view only — hidden in installed standalone player mode) */}
      {showWebChrome && (
        <>
          <header className="sticky top-0 z-40 h-16 bg-[var(--bg-canvas)] border-b border-[var(--border-subtle)]">
            <div className="mx-auto max-w-[1440px] h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-8">
              {/* Zone 1: Brand mark & wordmark */}
              <button
                type="button"
                onClick={() => setView('player')}
                className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LiskoLogoMark className="w-3.5 h-5 shrink-0" />
                <span>Lisko</span>
              </button>

              {/* Zone 2: 4 clean single-line navigation links */}
              <nav
                aria-label="Primary navigation"
                className="flex items-center gap-3.5 sm:gap-7"
              >
                {NAV_ITEMS.map((item) => {
                  const active = view === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setView(item.id)}
                      className={`relative py-2 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'text-[var(--text-primary)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {item.label}
                      {active && (
                        <span className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-[var(--accent)]" />
                      )}
                    </button>
                  );
                })}
              </nav>

              {/* Zone 3: 1 primary action */}
              <button
                type="button"
                onClick={handleDownloadZip}
                className="hidden md:inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download Source
              </button>
            </div>
          </header>

          {/* Compact workspace toolbar hosting one-click app install & 3-theme selector */}
          <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
            <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <PWAInstallButton compact />
                <button
                  type="button"
                  onClick={() => {
                    setView('player');
                    setAppMode(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <AppWindow className="w-3.5 h-3.5" />
                  Player Window
                </button>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-[var(--text-muted)] hidden sm:inline">Theme</span>
                <ThemeSwitcher theme={theme} onChange={setTheme} />
              </div>
            </div>
          </div>
        </>
      )}

      {/* Main viewport — keep PlayerStudio mounted so playback continues across tabs */}
      <main className={appMode ? 'flex-1 min-h-0 overflow-hidden' : 'flex-1'}>
        <div className={appMode || view === 'player' ? 'block h-full' : 'hidden'}>
          <PlayerStudio
            themeId={theme}
            onThemeChange={setTheme}
            appMode={appMode}
            onExitAppMode={() => setAppMode(false)}
            onDownloadZip={handleDownloadZip}
            onOpenRustSource={() => {
              setAppMode(false);
              setView('source');
            }}
          />
        </div>
        {showWebChrome && view === 'source' && <RustSourceExplorer onDownloadZip={handleDownloadZip} />}
        {showWebChrome && view === 'formats' && <FormatMatrix />}
        {showWebChrome && view === 'builds' && <BuildsPanel onDownloadZip={handleDownloadZip} />}
      </main>

      {/* Quiet minimal footer (web view only) */}
      {showWebChrome && (
        <footer className="border-t border-[var(--border-subtle)] py-5 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1440px] flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
            <span>Lisko · MIT / Apache-2.0 · Windows, macOS &amp; Linux</span>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => setView('source')}
                className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                Rust Source
              </button>
              <button
                type="button"
                onClick={() => setView('formats')}
                className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                Format Matrix
              </button>
              <button
                type="button"
                onClick={() => setView('builds')}
                className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                Build Guide
              </button>
            </div>
          </div>
        </footer>
      )}

      {/* Download confirmation toast */}
      {notice && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] shadow-xl"
        >
          {notice}
        </div>
      )}
    </div>
  );
}
