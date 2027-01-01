import React, { useState } from 'react';
import { MonitorDown, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-2 font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-3.5 py-2 text-xs' : 'px-4 py-2.5 text-xs'
        }`}
      >
        <MonitorDown className="w-3.5 h-3.5" />
        Install Player
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Install Lisko Media Player
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close dialog"
                className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {isIOS ? (
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                Tap the <strong className="text-[var(--text-primary)]">Share</strong> button in Safari, then choose{' '}
                <strong className="text-[var(--text-primary)]">Add to Home Screen</strong>. It will open straight into the media player window with no landing page.
              </p>
            ) : (
              <div className="space-y-2.5 text-sm text-[var(--text-muted)] leading-relaxed">
                <p>
                  Lisko installs as a standalone player window—no address bar, no landing page, no terminal setup:
                </p>
                <ol className="list-decimal list-inside space-y-1.5 text-xs text-[var(--text-secondary)]">
                  <li>Open Lisko in Chrome, Edge, or Brave.</li>
                  <li>
                    Click the <strong className="text-[var(--text-primary)]">Install Lisko</strong> icon in the address bar (or menu → Save &amp; Share → Install page as app).
                  </li>
                  <li>Launch Lisko directly from your Start Menu, Applications folder, or dock—it opens straight to the player.</li>
                </ol>
                <p className="text-xs text-[var(--text-muted)] pt-1">
                  Need native MKV, HEVC, AV1, or DTS hardware decoding? Grab the Rust source and launcher scripts from the <strong className="text-[var(--text-primary)]">Builds</strong> tab (signed native binaries cannot be compiled inside this browser sandbox).
                </p>
              </div>
            )}
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:opacity-90 rounded-md cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
