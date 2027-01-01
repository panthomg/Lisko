export interface SubtitleCue {
  startSecs: number;
  endSecs: number;
  text: string;
}

export function formatTimecode(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (hrs > 0) {
    return `${hrs}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export function parseTimestamp(raw: string): number | null {
  const clean = raw.trim().replace(',', '.');
  const parts = clean.split(':');
  if (parts.length === 2) parts.unshift('0');
  if (parts.length !== 3) return null;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  const s = Number(parts[2]);
  if (!Number.isFinite(h) || !Number.isFinite(m) || !Number.isFinite(s)) return null;
  return h * 3600 + m * 60 + s;
}

export function parseSubtitles(content: string): SubtitleCue[] {
  const normalized = content.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const blocks = normalized.split(/\n{2,}/);
  const cues: SubtitleCue[] = [];

  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && line !== 'WEBVTT');

    const timingIndex = lines.findIndex((line) => line.includes('-->'));
    if (timingIndex === -1) continue;

    const timingParts = lines[timingIndex].split('-->');
    if (timingParts.length < 2) continue;

    const startSecs = parseTimestamp(timingParts[0]);
    const endToken = timingParts[1].trim().split(/\s+/)[0];
    const endSecs = parseTimestamp(endToken);
    if (startSecs === null || endSecs === null) continue;

    const text = lines
      .slice(timingIndex + 1)
      .join('\n')
      .replace(/<[^>]+>/g, '');

    if (text.length > 0) {
      cues.push({ startSecs, endSecs, text });
    }
  }

  return cues.sort((a, b) => a.startSecs - b.startSecs);
}

export function findActiveCue(
  cues: SubtitleCue[],
  currentTimeSecs: number,
  delayMs: number
): SubtitleCue | null {
  if (cues.length === 0) return null;
  const adjusted = currentTimeSecs - delayMs / 1000;
  let lo = 0;
  let hi = cues.length - 1;
  let candidate = -1;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (cues[mid].startSecs <= adjusted) {
      candidate = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  if (candidate === -1) return null;
  const cue = cues[candidate];
  return adjusted >= cue.startSecs && adjusted <= cue.endSecs ? cue : null;
}

export const DEMO_SUBTITLE_SRT = `1
00:00:01,000 --> 00:00:05,500
Lisko live audio test signal · Adjust the 10-band EQ in the right panel

2
00:00:06,200 --> 00:00:11,000
Drag and drop any local MP4, WebM, MOV, MP3, FLAC, WAV, or OGG file to play it directly

3
00:00:12,000 --> 00:00:17,500
Use Space to pause, arrows to seek, [ ] for playback speed, and . / , to frame step

4
00:00:18,500 --> 00:00:24,000
Open the Rust Source tab or click Download Source for the Windows, macOS, and Linux crate
`;
