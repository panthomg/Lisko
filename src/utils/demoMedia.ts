export interface DemoSignalTrack {
  id: string;
  title: string;
  subtitle: string;
  posterUrl: string;
  durationSecs: number;
  container: string;
  videoCodec: string;
  audioCodec: string;
  resolution: string;
  baseFreqHz: number;
  chordRatios: number[];
  pulseHz: number;
}

export const DEMO_SIGNAL_TRACKS: DemoSignalTrack[] = [
  {
    id: 'signal-coastal',
    title: 'Coastal Dusk Reference Reel',
    subtitle: 'Interactive procedural audio synth + HDR preview frame',
    posterUrl: '/src/assets/images/kestrel_cinema_still_1798800180542.jpg',
    durationSecs: 90,
    container: 'Web Audio Synth',
    videoCodec: 'Canvas 2D Signal',
    audioCodec: 'Float32 PCM 48 kHz',
    resolution: '1920 × 1080',
    baseFreqHz: 110,
    chordRatios: [1, 1.5, 2, 2.5],
    pulseHz: 0.25,
  },
  {
    id: 'signal-mastering',
    title: 'Studio Dial Harmonic Sweep',
    subtitle: 'Rich mid-high harmonic bed for testing the 10-band EQ',
    posterUrl: '/src/assets/images/kestrel_studio_wave_1798800180735.jpg',
    durationSecs: 90,
    container: 'Web Audio Synth',
    videoCodec: 'Canvas 2D Signal',
    audioCodec: 'Float32 PCM 48 kHz',
    resolution: '1920 × 1080',
    baseFreqHz: 146.83,
    chordRatios: [1, 1.25, 1.5, 2.25],
    pulseHz: 0.5,
  },
  {
    id: 'signal-alpine',
    title: 'Alpine Sunrise Wide Gamut',
    subtitle: 'Warm ambient chord drone with live spectrum analyzer',
    posterUrl: '/src/assets/images/kestrel_alpine_hdr_1798800181206.jpg',
    durationSecs: 90,
    container: 'Web Audio Synth',
    videoCodec: 'Canvas 2D Signal',
    audioCodec: 'Float32 PCM 48 kHz',
    resolution: '1920 × 1080',
    baseFreqHz: 98,
    chordRatios: [1, 1.5, 1.875, 3],
    pulseHz: 0.16,
  },
];

export const EQ_BANDS = [
  { freq: 31, label: '31' },
  { freq: 62, label: '62' },
  { freq: 125, label: '125' },
  { freq: 250, label: '250' },
  { freq: 500, label: '500' },
  { freq: 1000, label: '1k' },
  { freq: 2000, label: '2k' },
  { freq: 4000, label: '4k' },
  { freq: 8000, label: '8k' },
  { freq: 16000, label: '16k' },
];

export const EQ_PRESETS: Record<string, number[]> = {
  Flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  Cinema: [4, 3, 1.5, 0, -0.5, 0, 1.5, 2.5, 3, 2],
  Dialogue: [-3, -2, 0, 2, 4, 4.5, 3.5, 2, 0, -1],
  Bass: [6, 5, 3.5, 1.5, 0, 0, 0, 0.5, 1, 1],
  Bright: [-1, -1, 0, 0, 1, 2, 3.5, 4.5, 5, 4],
  Night: [-4, -3, -1, 1.5, 3, 3, 1.5, -1, -3, -4],
};
