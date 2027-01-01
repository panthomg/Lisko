import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Code2,
  Download,
  FolderOpen,
  Link2,
  ListMusic,
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  RotateCw,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  Subtitles,
  SunMedium,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { DEMO_SIGNAL_TRACKS, EQ_BANDS, EQ_PRESETS, type DemoSignalTrack } from '../utils/demoMedia';
import { THEME_MAP, type ThemeId } from '../theme';
import { LiskoLogoMark } from './LiskoLogo';
import { ThemeSwitcher } from './ThemeSwitcher';
import {
  DEMO_SUBTITLE_SRT,
  findActiveCue,
  formatTimecode,
  parseSubtitles,
  type SubtitleCue,
} from '../utils/subtitles';

export interface PlaylistItem {
  id: string;
  title: string;
  kind: 'signal' | 'video' | 'audio';
  src?: string;
  signal?: DemoSignalTrack;
  posterUrl?: string;
  durationSecs: number;
  container: string;
  videoCodec: string;
  audioCodec: string;
  resolution: string;
  fileSizeBytes?: number;
}

type DrawerTab = 'queue' | 'eq' | 'picture' | 'subtitles';
type AspectMode = 'fit' | 'fill' | '16/9' | '4/3' | '21/9';
type RepeatMode = 'off' | 'all' | 'one';

interface PictureSettings {
  brightness: number;
  contrast: number;
  saturation: number;
  hue: number;
  aspect: AspectMode;
  rotation: number;
}

const DEFAULT_PICTURE: PictureSettings = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  hue: 0,
  aspect: 'fit',
  rotation: 0,
};

const SPEED_OPTIONS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];

const STORAGE_EQ_KEY = 'kestrel.eq.v1';
const STORAGE_VOLUME_KEY = 'kestrel.volume.v1';

function buildInitialQueue(): PlaylistItem[] {
  return DEMO_SIGNAL_TRACKS.map((signal) => ({
    id: signal.id,
    title: signal.title,
    kind: 'signal',
    signal,
    posterUrl: signal.posterUrl,
    durationSecs: signal.durationSecs,
    container: signal.container,
    videoCodec: signal.videoCodec,
    audioCodec: signal.audioCodec,
    resolution: signal.resolution,
  }));
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function inferMediaKind(file: File): 'video' | 'audio' {
  if (file.type.startsWith('audio/')) return 'audio';
  if (/\.(mp3|flac|wav|m4a|aac|ogg|opus|aiff|wma)$/i.test(file.name)) return 'audio';
  return 'video';
}

function inferExtLabel(name: string): string {
  const m = name.match(/\.([a-z0-9]+)$/i);
  return m ? m[1].toUpperCase() : 'STREAM';
}

interface PlayerStudioProps {
  themeId: ThemeId;
  onThemeChange?: (next: ThemeId) => void;
  appMode?: boolean;
  onExitAppMode?: () => void;
  onDownloadZip: () => void;
  onOpenRustSource: () => void;
}

export function PlayerStudio({
  themeId,
  onThemeChange,
  appMode = false,
  onExitAppMode,
  onDownloadZip,
  onOpenRustSource,
}: PlayerStudioProps) {
  const [queue, setQueue] = useState<PlaylistItem[]>(() => buildInitialQueue());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(DEMO_SIGNAL_TRACKS[0].durationSecs);
  const [volume, setVolume] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_VOLUME_KEY);
      return saved ? Math.min(1, Math.max(0, Number(saved))) : 0.72;
    } catch {
      return 0.72;
    }
  });
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [shuffle, setShuffle] = useState(false);
  const [loopA, setLoopA] = useState<number | null>(null);
  const [loopB, setLoopB] = useState<number | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fsControlsVisible, setFsControlsVisible] = useState(true);
  const [isDragOver, setIsDragOver] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('queue');
  const [showUrlModal, setShowUrlModal] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [hoverSeek, setHoverSeek] = useState<{ pct: number; secs: number } | null>(null);
  const [posterFailed, setPosterFailed] = useState(false);

  // EQ state persisted in localStorage
  const [eqBands, setEqBands] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_EQ_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === 10) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [...EQ_PRESETS.Flat];
  });
  const [activeEqPreset, setActiveEqPreset] = useState<string>('Flat');

  // Picture adjustments
  const [picture, setPicture] = useState<PictureSettings>(DEFAULT_PICTURE);

  // Subtitles state
  const [subtitleCues, setSubtitleCues] = useState<SubtitleCue[]>(() =>
    parseSubtitles(DEMO_SUBTITLE_SRT)
  );
  const [subtitleName, setSubtitleName] = useState<string>('lisko-demo.srt');
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(true);
  const [subtitleDelayMs, setSubtitleDelayMs] = useState(0);
  const [subtitleScale, setSubtitleScale] = useState(1);

  const [detectedDims, setDetectedDims] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const spectrumCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const subInputRef = useRef<HTMLInputElement>(null);
  const scrubRef = useRef<HTMLDivElement>(null);
  const objectUrlsRef = useRef<string[]>([]);
  const lastTimeUpdateRef = useRef(0);
  const fsHideTimerRef = useRef<number | null>(null);

  // Web Audio graph refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const eqNodesRef = useRef<BiquadFilterNode[]>([]);
  const gainNodeRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaSourceMapRef = useRef<WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>>(
    new WeakMap()
  );
  const synthNodesRef = useRef<{
    oscillators: OscillatorNode[];
    lfo: OscillatorNode;
    master: GainNode;
  } | null>(null);

  const currentItem = queue[currentIndex] ?? queue[0];
  const activeCue = useMemo(
    () => (subtitlesEnabled ? findActiveCue(subtitleCues, currentTime, subtitleDelayMs) : null),
    [subtitlesEnabled, subtitleCues, currentTime, subtitleDelayMs]
  );

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_EQ_KEY, JSON.stringify(eqBands));
    } catch {
      // ignore
    }
  }, [eqBands]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_VOLUME_KEY, String(volume));
    } catch {
      // ignore
    }
  }, [volume]);

  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      if (synthNodesRef.current) {
        synthNodesRef.current.oscillators.forEach((o) => {
          try {
            o.stop();
          } catch {
            // already stopped
          }
        });
        try {
          synthNodesRef.current.lfo.stop();
        } catch {
          // already stopped
        }
      }
      audioCtxRef.current?.close().catch(() => undefined);
    };
  }, []);

  // Ensure Web Audio graph exists (must be called after user gesture)
  const ensureAudioGraph = useCallback(() => {
    if (audioCtxRef.current) {
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => undefined);
      }
      return audioCtxRef.current;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    const ctx = new AudioCtx();

    const filters = EQ_BANDS.map((band, i) => {
      const filter = ctx.createBiquadFilter();
      filter.type = i === 0 ? 'lowshelf' : i === EQ_BANDS.length - 1 ? 'highshelf' : 'peaking';
      filter.frequency.value = band.freq;
      filter.Q.value = 1.4;
      filter.gain.value = eqBands[i] ?? 0;
      return filter;
    });

    for (let i = 0; i < filters.length - 1; i++) {
      filters[i].connect(filters[i + 1]);
    }

    const gainNode = ctx.createGain();
    gainNode.gain.value = muted ? 0 : volume;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.82;

    filters[filters.length - 1].connect(gainNode);
    gainNode.connect(analyser);
    analyser.connect(ctx.destination);

    audioCtxRef.current = ctx;
    eqNodesRef.current = filters;
    gainNodeRef.current = gainNode;
    analyserRef.current = analyser;
    return ctx;
  }, [eqBands, muted, volume]);

  // Connect HTMLMediaElement into EQ graph once
  const attachMediaElement = useCallback(
    (el: HTMLMediaElement | null) => {
      if (!el) return;
      const ctx = ensureAudioGraph();
      if (!ctx || eqNodesRef.current.length === 0) return;
      if (!mediaSourceMapRef.current.has(el)) {
        try {
          const src = ctx.createMediaElementSource(el);
          src.connect(eqNodesRef.current[0]);
          mediaSourceMapRef.current.set(el, src);
        } catch {
          // Cross-origin stream without CORS headers falls back to native playback
        }
      }
    },
    [ensureAudioGraph]
  );

  // Stop synth oscillators
  const stopSynth = useCallback(() => {
    const active = synthNodesRef.current;
    if (!active) return;
    synthNodesRef.current = null;
    const ctx = audioCtxRef.current;
    if (ctx) {
      const now = ctx.currentTime;
      active.master.gain.cancelScheduledValues(now);
      active.master.gain.setTargetAtTime(0, now, 0.04);
      window.setTimeout(() => {
        active.oscillators.forEach((o) => {
          try {
            o.stop();
            o.disconnect();
          } catch {
            // noop
          }
        });
        try {
          active.lfo.stop();
          active.lfo.disconnect();
        } catch {
          // noop
        }
        active.master.disconnect();
      }, 160);
    }
  }, []);

  // Start ambient Web Audio synth matching active reference reel
  const startSynth = useCallback(
    (signal: DemoSignalTrack) => {
      stopSynth();
      const ctx = ensureAudioGraph();
      if (!ctx || eqNodesRef.current.length === 0) return;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.35);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1100;
      filter.Q.value = 1.6;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = signal.pulseHz;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 480;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const oscillators: OscillatorNode[] = [];
      signal.chordRatios.forEach((ratio, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.value = signal.baseFreqHz * ratio * speed;
        osc.detune.value = (idx - 1.5) * 6;
        const oscGain = ctx.createGain();
        oscGain.gain.value = 1 / (signal.chordRatios.length * (idx === 0 ? 1.1 : 1.9));
        osc.connect(oscGain);
        oscGain.connect(filter);
        osc.start();
        oscillators.push(osc);
      });

      filter.connect(master);
      master.connect(eqNodesRef.current[0]);
      lfo.start();
      synthNodesRef.current = { oscillators, lfo, master };
    },
    [ensureAudioGraph, speed, stopSynth]
  );

  // Sync EQ gains to BiquadFilterNodes
  useEffect(() => {
    const ctx = audioCtxRef.current;
    eqNodesRef.current.forEach((node, idx) => {
      if (ctx) {
        node.gain.setTargetAtTime(eqBands[idx] ?? 0, ctx.currentTime, 0.03);
      } else {
        node.gain.value = eqBands[idx] ?? 0;
      }
    });
  }, [eqBands]);

  // Sync volume & mute to Web Audio + media elements
  useEffect(() => {
    const effective = muted ? 0 : volume;
    if (gainNodeRef.current && audioCtxRef.current) {
      gainNodeRef.current.gain.setTargetAtTime(effective, audioCtxRef.current.currentTime, 0.02);
    }
    if (videoRef.current) {
      videoRef.current.volume = effective;
      videoRef.current.muted = muted;
    }
    if (audioRef.current) {
      audioRef.current.volume = effective;
      audioRef.current.muted = muted;
    }
  }, [volume, muted]);

  // Sync playback speed
  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = speed;
    if (audioRef.current) audioRef.current.playbackRate = speed;
    if (synthNodesRef.current && currentItem?.signal) {
      synthNodesRef.current.oscillators.forEach((osc, idx) => {
        osc.frequency.value =
          currentItem.signal!.baseFreqHz * currentItem.signal!.chordRatios[idx] * speed;
      });
    }
  }, [speed, currentItem]);

  // Drive playback clock for procedural signal tracks
  useEffect(() => {
    if (currentItem?.kind !== 'signal' || !isPlaying) {
      stopSynth();
      return;
    }
    if (currentItem.signal) {
      startSynth(currentItem.signal);
    }
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = ((now - last) / 1000) * speed;
      last = now;
      setCurrentTime((prev) => {
        let next = prev + dt;
        if (loopA !== null && loopB !== null && loopB > loopA && next >= loopB) {
          return loopA;
        }
        if (next >= duration) {
          if (repeatMode === 'one') return 0;
          if (repeatMode === 'all') {
            setCurrentIndex((i) => (i + 1) % queue.length);
            return 0;
          }
          setIsPlaying(false);
          return duration;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      stopSynth();
    };
  }, [currentItem, isPlaying, speed, duration, loopA, loopB, repeatMode, queue.length, startSynth, stopSynth]);

  // FFT spectrum analyzer — runs RAF only while audio/signal is actively playing
  useEffect(() => {
    if (currentItem?.kind === 'video') return;
    const canvas = spectrumCanvasRef.current;
    if (!canvas) return;
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return;

    const bars = 48;
    const data = new Uint8Array(128);
    const spec = THEME_MAP[themeId];
    let raf = 0;

    const drawFrame = (active: boolean) => {
      const { width, height } = canvas;
      ctx2d.clearRect(0, 0, width, height);

      const analyser = analyserRef.current;
      if (analyser && active) {
        analyser.getByteFrequencyData(data);
      } else {
        data.fill(0);
      }

      const gap = 3;
      const barWidth = Math.max(2, (width - gap * (bars - 1)) / bars);

      for (let i = 0; i < bars; i++) {
        const binIndex = Math.floor((i / bars) * (data.length * 0.72));
        const raw = analyser && active ? data[binIndex] / 255 : 0.04;
        const shaped = Math.max(0.04, Math.pow(raw, 1.15));
        const barHeight = Math.round(shaped * (height - 4));
        const x = i * (barWidth + gap);
        const y = height - barHeight;

        ctx2d.fillStyle = !active
          ? spec.barIdle
          : shaped > 0.68
            ? spec.barPeak
            : spec.barBase;
        ctx2d.fillRect(x, y, barWidth, barHeight);
      }
    };

    if (!isPlaying) {
      drawFrame(false);
      return;
    }

    const tick = () => {
      drawFrame(true);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, currentItem?.kind, themeId]);

  // Reset poster error & metadata when track changes
  useEffect(() => {
    setPosterFailed(false);
    setMediaError(null);
    setDetectedDims(null);
    setLoopA(null);
    setLoopB(null);
    lastTimeUpdateRef.current = 0;
    setCurrentTime(0);
    if (currentItem) {
      setDuration(currentItem.durationSecs || 0);
    }
  }, [currentItem?.id]);

  const scheduleFsHide = useCallback(() => {
    if (fsHideTimerRef.current !== null) {
      window.clearTimeout(fsHideTimerRef.current);
      fsHideTimerRef.current = null;
    }
    setFsControlsVisible(true);
    if (isFullscreen && isPlaying) {
      fsHideTimerRef.current = window.setTimeout(() => {
        setFsControlsVisible(false);
      }, 2500);
    }
  }, [isFullscreen, isPlaying]);

  // Fullscreen change listener
  useEffect(() => {
    const onFsChange = () => {
      const fs = Boolean(document.fullscreenElement);
      setIsFullscreen(fs);
      setFsControlsVisible(true);
      if (!fs && fsHideTimerRef.current !== null) {
        window.clearTimeout(fsHideTimerRef.current);
        fsHideTimerRef.current = null;
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Auto-hide fullscreen transport bar after inactivity while playing
  useEffect(() => {
    if (!isFullscreen || !isPlaying) {
      if (fsHideTimerRef.current !== null) {
        window.clearTimeout(fsHideTimerRef.current);
        fsHideTimerRef.current = null;
      }
      setFsControlsVisible(true);
      return;
    }
    scheduleFsHide();
    return () => {
      if (fsHideTimerRef.current !== null) {
        window.clearTimeout(fsHideTimerRef.current);
        fsHideTimerRef.current = null;
      }
    };
  }, [isFullscreen, isPlaying, scheduleFsHide]);

  const getActiveMediaEl = useCallback((): HTMLMediaElement | null => {
    if (currentItem?.kind === 'video') return videoRef.current;
    if (currentItem?.kind === 'audio') return audioRef.current;
    return null;
  }, [currentItem]);

  const togglePlay = useCallback(() => {
    if (!currentItem) return;
    ensureAudioGraph();

    if (currentItem.kind === 'signal') {
      setIsPlaying((p) => !p);
      return;
    }

    const el = getActiveMediaEl();
    if (!el) return;
    if (el.paused) {
      attachMediaElement(el);
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => {
          setMediaError(
            'Your browser could not decode this container or codec. Use the native Rust Lisko build for full MKV, HEVC, DTS, AVI, and Blu-ray playback.'
          );
          setIsPlaying(false);
        });
    } else {
      el.pause();
      setIsPlaying(false);
    }
  }, [attachMediaElement, currentItem, ensureAudioGraph, getActiveMediaEl]);

  const seekTo = useCallback(
    (targetSecs: number) => {
      const clamped = Math.max(0, Math.min(duration || 0, targetSecs));
      lastTimeUpdateRef.current = clamped;
      setCurrentTime(clamped);
      const el = getActiveMediaEl();
      if (el) el.currentTime = clamped;
    },
    [duration, getActiveMediaEl]
  );

  const stepFrame = useCallback(
    (dir: -1 | 1) => {
      const el = getActiveMediaEl();
      if (el && !el.paused) {
        el.pause();
        setIsPlaying(false);
      } else if (currentItem?.kind === 'signal' && isPlaying) {
        setIsPlaying(false);
      }
      seekTo(currentTime + dir / 24);
    },
    [currentItem, currentTime, getActiveMediaEl, isPlaying, seekTo]
  );

  const selectTrack = useCallback(
    (index: number, autoPlay = true) => {
      if (index < 0 || index >= queue.length) return;
      stopSynth();
      setCurrentIndex(index);
      setCurrentTime(0);
      setIsPlaying(autoPlay);
    },
    [queue.length, stopSynth]
  );

  const playNext = useCallback(() => {
    if (queue.length <= 1) return;
    if (shuffle) {
      let next = Math.floor(Math.random() * queue.length);
      if (next === currentIndex) next = (next + 1) % queue.length;
      selectTrack(next, true);
    } else {
      selectTrack((currentIndex + 1) % queue.length, true);
    }
  }, [currentIndex, queue.length, selectTrack, shuffle]);

  const playPrev = useCallback(() => {
    if (currentTime > 3) {
      seekTo(0);
      return;
    }
    selectTrack((currentIndex - 1 + queue.length) % queue.length, true);
  }, [currentIndex, currentTime, queue.length, seekTo, selectTrack]);

  // Auto-play newly selected local/stream media element
  useEffect(() => {
    if (!currentItem || currentItem.kind === 'signal' || !isPlaying) return;
    const el = getActiveMediaEl();
    if (!el) return;
    attachMediaElement(el);
    el.play().catch(() => {
      // Browser may require gesture on first autoplay
      setIsPlaying(false);
    });
  }, [attachMediaElement, currentItem, getActiveMediaEl, isPlaying]);

  const ingestFiles = useCallback(
    (files: FileList | File[]) => {
      const list = Array.from(files);
      const newItems: PlaylistItem[] = [];
      let loadedSub: string | null = null;

      for (const file of list) {
        if (/\.(srt|vtt)$/i.test(file.name)) {
          file.text().then((text) => {
            const parsed = parseSubtitles(text);
            if (parsed.length > 0) {
              setSubtitleCues(parsed);
              setSubtitleName(file.name);
              setSubtitlesEnabled(true);
              showToast(`Loaded ${parsed.length} subtitle cues from ${file.name}`);
            }
          });
          loadedSub = file.name;
          continue;
        }
        const url = URL.createObjectURL(file);
        objectUrlsRef.current.push(url);
        const kind = inferMediaKind(file);
        newItems.push({
          id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          title: file.name.replace(/\.[^/.]+$/, ''),
          kind,
          src: url,
          durationSecs: 0,
          container: inferExtLabel(file.name),
          videoCodec: kind === 'video' ? 'Browser HW Decode' : 'Audio Only',
          audioCodec: 'Web Audio Pipeline',
          resolution: kind === 'video' ? 'Auto' : '—',
          fileSizeBytes: file.size,
        });
      }

      if (newItems.length > 0) {
        setQueue((prev) => {
          const next = [...prev, ...newItems];
          const firstNewIndex = prev.length;
          window.setTimeout(() => selectTrack(firstNewIndex, true), 0);
          return next;
        });
        showToast(
          newItems.length === 1
            ? `Added "${newItems[0].title}" to queue`
            : `Added ${newItems.length} files to queue`
        );
      } else if (!loadedSub) {
        showToast('Drop a video, audio, or .srt/.vtt subtitle file');
      }
    },
    [selectTrack, showToast]
  );

  // Support OS "Open with Lisko" file launches when installed as a desktop PWA
  useEffect(() => {
    const win = window as unknown as {
      launchQueue?: {
        setConsumer: (
          consumer: (params: { files?: Array<{ getFile: () => Promise<File> }> }) => void
        ) => void;
      };
    };
    if (!win.launchQueue?.setConsumer) return;
    win.launchQueue.setConsumer(async (params) => {
      if (!params.files?.length) return;
      const loaded = await Promise.all(params.files.map((handle) => handle.getFile()));
      ingestFiles(loaded);
    });
  }, [ingestFiles]);

  const handleOpenStreamUrl = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = urlInput.trim();
      if (!trimmed) return;
      try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
          showToast('Use an http:// or https:// direct media URL');
          return;
        }
        const name = parsed.pathname.split('/').pop() || parsed.hostname;
        const isAudio = /\.(mp3|flac|wav|m4a|aac|ogg|opus)$/i.test(parsed.pathname);
        const item: PlaylistItem = {
          id: `url-${Date.now()}`,
          title: decodeURIComponent(name),
          kind: isAudio ? 'audio' : 'video',
          src: trimmed,
          durationSecs: 0,
          container: inferExtLabel(parsed.pathname),
          videoCodec: isAudio ? 'Audio Only' : 'Stream Auto',
          audioCodec: 'Stream Audio',
          resolution: isAudio ? '—' : 'Auto',
        };
        setQueue((prev) => {
          const next = [...prev, item];
          window.setTimeout(() => selectTrack(prev.length, true), 0);
          return next;
        });
        setUrlInput('');
        setShowUrlModal(false);
        showToast('Stream added to queue');
      } catch {
        showToast('Enter a valid media URL');
      }
    },
    [selectTrack, showToast, urlInput]
  );

  const handleSnapshot = useCallback(() => {
    const canvas = document.createElement('canvas');
    if (currentItem?.kind === 'video' && videoRef.current && videoRef.current.videoWidth > 0) {
      const v = videoRef.current;
      canvas.width = v.videoWidth;
      canvas.height = v.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.filter = `brightness(${picture.brightness}%) contrast(${picture.contrast}%) saturate(${picture.saturation}%) hue-rotate(${picture.hue}deg)`;
      ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
    } else if (spectrumCanvasRef.current) {
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const spec = THEME_MAP[themeId];
      ctx.fillStyle = spec.canvasBg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(spectrumCanvasRef.current, 64, 520, 1152, 140);
      ctx.fillStyle = spec.textColor;
      ctx.font = '600 32px sans-serif';
      ctx.fillText(currentItem?.title ?? 'Lisko', 64, 120);
      ctx.globalAlpha = 0.7;
      ctx.font = '400 20px monospace';
      ctx.fillText(formatTimecode(currentTime), 64, 160);
      ctx.globalAlpha = 1;
    }
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lisko-frame-${Math.round(currentTime)}s.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Saved PNG frame snapshot');
    }, 'image/png');
  }, [currentItem, currentTime, picture, showToast, themeId]);

  const toggleFullscreen = useCallback(() => {
    if (!stageRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => undefined);
    } else {
      stageRef.current.requestFullscreen().catch(() => undefined);
    }
  }, []);

  const togglePiP = useCallback(() => {
    const v = videoRef.current;
    if (!v || currentItem?.kind !== 'video') {
      showToast('Picture-in-Picture is available during video playback');
      return;
    }
    if (document.pictureInPictureElement) {
      document.exitPictureInPicture().catch(() => undefined);
    } else if (v.requestPictureInPicture) {
      v.requestPictureInPicture().catch(() => undefined);
    }
  }, [currentItem, showToast]);

  const cycleABLoop = useCallback(() => {
    if (loopA === null) {
      setLoopA(currentTime);
      showToast(`Loop point A set at ${formatTimecode(currentTime)}`);
    } else if (loopB === null) {
      if (currentTime > loopA + 0.5) {
        setLoopB(currentTime);
        showToast(`A–B loop active (${formatTimecode(loopA)} → ${formatTimecode(currentTime)})`);
      } else {
        showToast('Point B must be after point A');
      }
    } else {
      setLoopA(null);
      setLoopB(null);
      showToast('A–B loop cleared');
    }
  }, [currentTime, loopA, loopB, showToast]);

  // Global keyboard shortcuts when focused inside Player
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekTo(currentTime + 5);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekTo(currentTime - 5);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setVolume((v) => Math.min(1, Number((v + 0.05).toFixed(2))));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setVolume((v) => Math.max(0, Number((v - 0.05).toFixed(2))));
      } else if (e.key === 'm' || e.key === 'M') {
        setMuted((m) => !m);
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      } else if (e.key === 's' || e.key === 'S') {
        handleSnapshot();
      } else if (e.key === '.') {
        stepFrame(1);
      } else if (e.key === ',') {
        stepFrame(-1);
      } else if (e.key === ']') {
        setSpeed((s) => {
          const idx = SPEED_OPTIONS.indexOf(s);
          return SPEED_OPTIONS[Math.min(SPEED_OPTIONS.length - 1, idx === -1 ? 3 : idx + 1)];
        });
      } else if (e.key === '[') {
        setSpeed((s) => {
          const idx = SPEED_OPTIONS.indexOf(s);
          return SPEED_OPTIONS[Math.max(0, idx === -1 ? 3 : idx - 1)];
        });
      } else if (e.key === 'c' || e.key === 'C') {
        setSubtitlesEnabled((s) => !s);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentTime, handleSnapshot, seekTo, stepFrame, toggleFullscreen, togglePlay]);

  const isDefaultFilter =
    picture.brightness === 100 &&
    picture.contrast === 100 &&
    picture.saturation === 100 &&
    picture.hue === 0;
  const filterCss = `brightness(${picture.brightness}%) contrast(${picture.contrast}%) saturate(${picture.saturation}%) hue-rotate(${picture.hue}deg)`;
  const objectFitClass =
    picture.aspect === 'fill' ? 'object-cover' : 'object-contain';
  const aspectStyle: React.CSSProperties =
    isFullscreen
      ? {}
      : picture.aspect === '16/9'
        ? { aspectRatio: '16 / 9' }
        : picture.aspect === '4/3'
          ? { aspectRatio: '4 / 3' }
          : picture.aspect === '21/9'
            ? { aspectRatio: '21 / 9' }
            : {};

  const videoStyle: React.CSSProperties = {
    ...(isDefaultFilter ? {} : { filter: filterCss }),
    ...(picture.rotation === 0 ? {} : { transform: `rotate(${picture.rotation}deg)` }),
    ...aspectStyle,
  };

  const posterStyle: React.CSSProperties = {
    ...(isDefaultFilter ? {} : { filter: filterCss }),
    ...(picture.rotation === 0 ? {} : { transform: `rotate(${picture.rotation}deg)` }),
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const ctrlMutedClass = isFullscreen
    ? 'text-white/75 hover:text-white hover:bg-white/15'
    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]';
  const ctrlSecondaryClass = isFullscreen
    ? 'text-white/85 hover:text-white hover:bg-white/15'
    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]';
  const ctrlActiveClass = isFullscreen
    ? 'bg-white/20 text-white'
    : 'text-[var(--accent-text)] bg-[var(--accent-soft)]';

  return (
    <div
      className={
        appMode
          ? 'h-full w-full flex flex-col overflow-hidden bg-[var(--bg-canvas)]'
          : 'mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-6 space-y-6'
      }
    >
      {/* Hidden file pickers */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="video/*,audio/*,.mkv,.avi,.mov,.flac,.opus,.srt,.vtt"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) ingestFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={subInputRef}
        type="file"
        accept=".srt,.vtt"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) ingestFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {appMode ? (
        /* Slim native-style desktop player titlebar (no landing page / marketing chrome) */
        <div className="h-12 px-3 sm:px-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <LiskoLogoMark className="w-3 h-4.5 shrink-0" />
            <span className="font-display text-sm font-bold tracking-tight text-[var(--text-primary)] shrink-0">
              Lisko
            </span>
            {currentItem && (
              <span className="hidden sm:inline text-xs font-mono text-[var(--text-muted)] truncate pl-2 border-l border-[var(--border-subtle)]">
                {currentItem.title}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              Open
            </button>
            <button
              type="button"
              onClick={() => setShowUrlModal(true)}
              title="Open URL"
              aria-label="Open media URL"
              className="inline-flex items-center justify-center h-8 px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded-md transition-colors cursor-pointer"
            >
              <Link2 className="w-3.5 h-3.5" />
            </button>
            {onThemeChange && <ThemeSwitcher theme={themeId} onChange={onThemeChange} compact />}
            <button
              type="button"
              onClick={() => setDrawerOpen((d) => !d)}
              title="Toggle panel"
              aria-label="Toggle Queue and EQ panel"
              className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                drawerOpen
                  ? 'text-[var(--text-primary)] bg-[var(--bg-hover)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => (onExitAppMode ? onExitAppMode() : onOpenRustSource())}
              title="Rust source & build guide"
              aria-label="Open Rust source and build guide"
              className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        /* Compact studio intro row (web view only) */
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="text-[clamp(1.65rem,2.6vw,2.35rem)] font-semibold tracking-tight text-[var(--text-primary)] leading-[1.12]">
              Zero-bloat playback built in Rust.
            </h1>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              Play local video, lossless audio, and SRT/VTT subtitles right here with a live 10-band EQ—or grab the complete Windows, macOS, and Linux Rust source crate for native MKV, HEVC, AV1, and HDR playback.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[var(--bg-canvas)] bg-[var(--text-primary)] hover:opacity-90 rounded-md transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              Open Media
            </button>
            <button
              onClick={() => setShowUrlModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Link2 className="w-3.5 h-3.5" />
              Open URL
            </button>
          </div>
        </div>
      )}

      {/* Main player + collapsible studio drawer */}
      <div
        className={
          appMode
            ? `flex-1 min-h-0 grid overflow-hidden ${
                drawerOpen ? 'lg:grid-cols-[minmax(0,1fr)_336px]' : 'grid-cols-1'
              }`
            : `grid gap-5 items-stretch ${
                drawerOpen ? 'lg:grid-cols-[minmax(0,1fr)_336px]' : 'grid-cols-1'
              }`
        }
      >
        {/* Left: Primary Stage & Transport */}
        <section
          ref={stageRef}
          onMouseMove={isFullscreen ? scheduleFsHide : undefined}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragOver(false);
            if (e.dataTransfer.files?.length) ingestFiles(e.dataTransfer.files);
          }}
          className={
            isFullscreen
              ? `relative w-screen h-screen bg-black border-0 rounded-none overflow-hidden ${
                  !fsControlsVisible && isPlaying ? 'cursor-none' : ''
                }`
              : appMode
                ? `flex flex-col min-h-0 h-full bg-[var(--bg-surface)] overflow-hidden ${
                    isDragOver ? 'ring-2 ring-inset ring-[var(--accent)]' : ''
                  }`
                : `flex flex-col bg-[var(--bg-surface)] border rounded-xl overflow-hidden ${
                    isDragOver ? 'border-[var(--accent)]' : 'border-[var(--border-subtle)]'
                  }`
          }
        >
          {/* Video / Visual viewport */}
          <div
            onDoubleClick={toggleFullscreen}
            onClick={(e) => {
              if ((e.target as HTMLElement).closest('button')) return;
              if (isFullscreen) scheduleFsHide();
              togglePlay();
            }}
            className={
              isFullscreen
                ? `absolute inset-0 bg-black flex items-center justify-center overflow-hidden select-none ${
                    !fsControlsVisible && isPlaying ? 'cursor-none' : 'cursor-pointer'
                  }`
                : appMode
                  ? 'relative flex-1 min-h-0 bg-black flex items-center justify-center overflow-hidden cursor-pointer select-none'
                  : 'relative flex-1 min-h-[340px] sm:min-h-[430px] lg:min-h-[480px] bg-[var(--bg-stage)] flex items-center justify-center overflow-hidden cursor-pointer select-none'
            }
          >
            {/* Video Element */}
            {currentItem?.kind === 'video' && currentItem.src && (
              <video
                ref={videoRef}
                key={currentItem.id}
                src={currentItem.src}
                playsInline
                preload="auto"
                crossOrigin="anonymous"
                style={videoStyle}
                className={`w-full h-full ${isFullscreen ? 'max-h-none' : 'max-h-[68vh]'} ${objectFitClass}`}
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  setDuration(v.duration || 0);
                  if (v.videoWidth > 0) {
                    setDetectedDims(`${v.videoWidth} × ${v.videoHeight}`);
                  }
                }}
                onTimeUpdate={(e) => {
                  const t = e.currentTarget.currentTime;
                  if (loopA !== null && loopB !== null && loopB > loopA && t >= loopB) {
                    e.currentTarget.currentTime = loopA;
                    lastTimeUpdateRef.current = loopA;
                    setCurrentTime(loopA);
                    return;
                  }
                  if (Math.abs(t - lastTimeUpdateRef.current) >= 0.12) {
                    lastTimeUpdateRef.current = t;
                    setCurrentTime(t);
                  }
                }}
                onEnded={() => {
                  if (repeatMode === 'one') {
                    seekTo(0);
                    videoRef.current?.play().catch(() => undefined);
                  } else if (repeatMode === 'all' || currentIndex < queue.length - 1) {
                    playNext();
                  } else {
                    setIsPlaying(false);
                  }
                }}
                onError={() => {
                  setMediaError(
                    'Browser decoder rejected this file format. Download the native Rust Lisko source to decode MKV, HEVC, AV1, DTS, AVI, and ProRes directly on GPU.'
                  );
                  setIsPlaying(false);
                }}
              />
            )}

            {/* Audio-only hidden <audio> element */}
            {currentItem?.kind === 'audio' && currentItem.src && (
              <audio
                ref={audioRef}
                key={currentItem.id}
                src={currentItem.src}
                crossOrigin="anonymous"
                onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
                onTimeUpdate={(e) => {
                  const t = e.currentTarget.currentTime;
                  if (loopA !== null && loopB !== null && loopB > loopA && t >= loopB) {
                    e.currentTarget.currentTime = loopA;
                    lastTimeUpdateRef.current = loopA;
                    setCurrentTime(loopA);
                    return;
                  }
                  if (Math.abs(t - lastTimeUpdateRef.current) >= 0.12) {
                    lastTimeUpdateRef.current = t;
                    setCurrentTime(t);
                  }
                }}
                onEnded={() => {
                  if (repeatMode === 'one') {
                    seekTo(0);
                    audioRef.current?.play().catch(() => undefined);
                  } else if (repeatMode === 'all' || currentIndex < queue.length - 1) {
                    playNext();
                  } else {
                    setIsPlaying(false);
                  }
                }}
                onError={() => {
                  setMediaError('Could not play this audio stream in the browser.');
                  setIsPlaying(false);
                }}
              />
            )}

            {/* Poster / Canvas backdrop for Reference Signals & Audio-only tracks */}
            {currentItem && currentItem.kind !== 'video' && (
              <div className="absolute inset-0 flex flex-col justify-between">
                {currentItem.posterUrl && !posterFailed ? (
                  <img
                    src={currentItem.posterUrl}
                    alt={currentItem.title}
                    referrerPolicy="no-referrer"
                    onError={() => setPosterFailed(true)}
                    style={posterStyle}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-[var(--bg-stage)]" />
                )}

                {/* Measured dark scrim for legibility */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/35 pointer-events-none" />

                {/* Track header inside frame */}
                <div className="relative z-10 p-5 sm:p-6 flex items-start justify-between gap-4">
                  <div className="space-y-1 max-w-xl">
                    <h2 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">
                      {currentItem.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/70 font-mono tabular-nums">
                      <span>{currentItem.container}</span>
                      <span aria-hidden="true">·</span>
                      <span>{currentItem.videoCodec}</span>
                      <span aria-hidden="true">·</span>
                      <span>{currentItem.audioCodec}</span>
                      {currentItem.resolution !== '—' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{currentItem.resolution}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Live 60fps FFT spectrum analyzer anchored at bottom of viewport */}
                <div className="relative z-10 px-5 sm:px-6 pb-5">
                  <canvas
                    ref={spectrumCanvasRef}
                    width={960}
                    height={110}
                    className="w-full h-20 sm:h-24 block"
                  />
                </div>
              </div>
            )}

            {/* Live Subtitle Overlay */}
            {activeCue && (
              <div
                className={`pointer-events-none absolute inset-x-6 z-20 flex justify-center text-center transition-[bottom] duration-200 ${
                  isFullscreen && fsControlsVisible ? 'bottom-28' : 'bottom-6 sm:bottom-8'
                }`}
                style={{ fontSize: `${Math.round(16 * subtitleScale)}px` }}
              >
                <span className="max-w-2xl px-3.5 py-1.5 rounded bg-black/78 text-white font-medium leading-snug whitespace-pre-line shadow-lg">
                  {activeCue.text}
                </span>
              </div>
            )}

            {/* Center Play Cue when paused */}
            {!isPlaying && !mediaError && (
              <button
                type="button"
                aria-label="Play media"
                onClick={togglePlay}
                className="relative z-20 w-16 h-16 rounded-full bg-black/60 hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] text-white border border-white/20 flex items-center justify-center transition-colors duration-150 cursor-pointer"
              >
                <Play className="w-7 h-7 ml-1 fill-current" />
              </button>
            )}

            {/* Drag overlay */}
            {isDragOver && (
              <div className="absolute inset-0 z-30 bg-black/85 flex flex-col items-center justify-center gap-3 text-center px-6">
                <Upload className="w-10 h-10 text-[var(--accent)]" />
                <p className="text-lg font-semibold text-white">Drop media or subtitle files</p>
                <p className="text-xs text-white/70">MP4, WebM, MOV, MP3, FLAC, WAV, OGG, SRT, VTT</p>
              </div>
            )}

            {/* Format fallback / error panel */}
            {mediaError && (
              <div className="absolute inset-0 z-30 bg-black/90 flex flex-col items-center justify-center gap-4 text-center px-6">
                <p className="text-base font-semibold text-white max-w-md">
                  Codec requires native decoding
                </p>
                <p className="text-sm text-white/75 max-w-md leading-relaxed">{mediaError}</p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    onClick={onDownloadZip}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-md transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Rust Source
                  </button>
                  <button
                    onClick={onOpenRustSource}
                    className="px-4 py-2 text-xs font-medium text-white bg-white/10 hover:bg-white/20 rounded-md transition-colors cursor-pointer"
                  >
                    Inspect Architecture
                  </button>
                </div>
              </div>
            )}

            {/* Toast feedback */}
            {toast && (
              <div className="pointer-events-none absolute top-4 right-4 z-30 px-3 py-1.5 rounded bg-black/82 border border-white/10 text-xs text-white font-medium">
                {toast}
              </div>
            )}
          </div>

          {/* Transport Bar (auto-hiding overlay in fullscreen) */}
          <div
            className={
              isFullscreen
                ? `absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/92 via-black/72 to-transparent px-5 sm:px-8 pt-10 pb-5 space-y-3 transition-opacity duration-200 ${
                    fsControlsVisible || !isPlaying
                      ? 'opacity-100'
                      : 'opacity-0 pointer-events-none'
                  }`
                : 'bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] px-4 sm:px-5 pt-3 pb-4 space-y-3'
            }
          >
            {/* Scrubber with A-B loop marker and hover time preview */}
            <div className="flex items-center gap-3">
              <span
                className={`font-mono text-xs tabular-nums w-12 shrink-0 ${
                  isFullscreen ? 'text-white' : 'text-[var(--text-primary)]'
                }`}
              >
                {formatTimecode(currentTime)}
              </span>

              <div
                ref={scrubRef}
                role="slider"
                tabIndex={0}
                aria-label="Seek timeline"
                aria-valuemin={0}
                aria-valuemax={Math.round(duration)}
                aria-valuenow={Math.round(currentTime)}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  seekTo(pct * duration);
                }}
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  setHoverSeek({ pct: pct * 100, secs: pct * duration });
                }}
                onMouseLeave={() => setHoverSeek(null)}
                className="relative flex-1 h-5 flex items-center cursor-pointer group"
              >
                <div
                  className={`w-full h-1.5 rounded-full overflow-hidden relative ${
                    isFullscreen ? 'bg-white/25' : 'bg-[var(--slider-track)]'
                  }`}
                >
                  {/* A-B loop highlight */}
                  {loopA !== null && duration > 0 && (
                    <div
                      className="absolute top-0 bottom-0 bg-[var(--accent-soft)]"
                      style={{
                        left: `${(loopA / duration) * 100}%`,
                        width:
                          loopB !== null
                            ? `${Math.max(1, ((loopB - loopA) / duration) * 100)}%`
                            : '2px',
                      }}
                    />
                  )}
                  <div
                    className="h-full bg-[var(--accent)] rounded-full"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[var(--slider-thumb-bg)] border-2 border-[var(--accent)] opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ left: `${progressPct}%` }}
                />
                {hoverSeek && (
                  <div
                    className="pointer-events-none absolute -top-7 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-strong)] font-mono text-[11px] text-[var(--text-primary)] tabular-nums"
                    style={{ left: `${hoverSeek.pct}%` }}
                  >
                    {formatTimecode(hoverSeek.secs)}
                  </div>
                )}
              </div>

              <span
                className={`font-mono text-xs tabular-nums w-12 text-right shrink-0 ${
                  isFullscreen ? 'text-white/75' : 'text-[var(--text-muted)]'
                }`}
              >
                {formatTimecode(duration)}
              </span>
            </div>

            {/* Controls Row */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Left: Playback controls */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={playPrev}
                  title="Previous track"
                  aria-label="Previous track"
                  className={`w-9 h-9 rounded-md flex items-center justify-center transition-colors cursor-pointer ${ctrlSecondaryClass}`}
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  onClick={() => stepFrame(-1)}
                  title="Step frame back (,)"
                  aria-label="Step frame back"
                  className={`w-8 h-9 rounded-md flex items-center justify-center transition-colors cursor-pointer ${ctrlMutedClass}`}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={togglePlay}
                  title="Play / Pause (Space)"
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="w-10 h-10 rounded-full flex items-center justify-center bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] transition-colors cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 ml-0.5 fill-current" />}
                </button>
                <button
                  onClick={() => stepFrame(1)}
                  title="Step frame forward (.)"
                  aria-label="Step frame forward"
                  className={`w-8 h-9 rounded-md flex items-center justify-center transition-colors cursor-pointer ${ctrlMutedClass}`}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  onClick={playNext}
                  title="Next track"
                  aria-label="Next track"
                  className={`w-9 h-9 rounded-md flex items-center justify-center transition-colors cursor-pointer ${ctrlSecondaryClass}`}
                >
                  <SkipForward className="w-4 h-4" />
                </button>

                {/* Volume */}
                <div
                  className={`flex items-center gap-2 ml-2 pl-2 border-l ${
                    isFullscreen ? 'border-white/20' : 'border-[var(--border-subtle)]'
                  }`}
                >
                  <button
                    onClick={() => setMuted((m) => !m)}
                    title="Mute (M)"
                    aria-label={muted ? 'Unmute' : 'Mute'}
                    className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer ${ctrlSecondaryClass}`}
                  >
                    {muted || volume === 0 ? (
                      <VolumeX className="w-4 h-4 text-[var(--accent)]" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>
                  <input
                    type="range"
                    aria-label="Volume"
                    min={0}
                    max={1}
                    step={0.01}
                    value={muted ? 0 : volume}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setVolume(next);
                      if (next > 0 && muted) setMuted(false);
                    }}
                    className="kestrel-slider w-20 sm:w-24"
                  />
                </div>
              </div>

              {/* Right: Speed, Loop, Tools, Fullscreen */}
              <div className="flex items-center gap-1">
                <select
                  aria-label="Playback speed"
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className={`h-8 px-2 rounded-md border text-xs font-mono tabular-nums cursor-pointer ${
                    isFullscreen
                      ? 'bg-black/60 border-white/25 text-white hover:border-white/50'
                      : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {SPEED_OPTIONS.map((opt) => (
                    <option key={opt} value={opt} className="bg-neutral-900 text-white">
                      {opt}x
                    </option>
                  ))}
                </select>

                <button
                  onClick={cycleABLoop}
                  title="Set A–B Loop"
                  className={`h-8 px-2.5 rounded-md text-xs font-mono whitespace-nowrap transition-colors cursor-pointer ${
                    loopA !== null ? `${ctrlActiveClass} font-semibold` : ctrlMutedClass
                  }`}
                >
                  {loopA !== null && loopB !== null ? 'A–B' : loopA !== null ? 'A…' : 'A–B'}
                </button>

                <button
                  onClick={() => setShuffle((s) => !s)}
                  title="Shuffle"
                  aria-label="Toggle shuffle"
                  className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                    shuffle ? ctrlActiveClass : ctrlMutedClass
                  }`}
                >
                  <Shuffle className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={() =>
                    setRepeatMode((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'))
                  }
                  title={`Repeat: ${repeatMode}`}
                  aria-label={`Repeat mode ${repeatMode}`}
                  className={`h-8 px-2 rounded-md inline-flex items-center gap-1 text-[11px] font-mono transition-colors cursor-pointer ${
                    repeatMode !== 'off' ? ctrlActiveClass : ctrlMutedClass
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                  {repeatMode === 'one' && <span>1</span>}
                </button>

                <button
                  onClick={() => setSubtitlesEnabled((s) => !s)}
                  title="Toggle subtitles (C)"
                  aria-label="Toggle subtitles"
                  className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                    subtitlesEnabled ? ctrlActiveClass : ctrlMutedClass
                  }`}
                >
                  <Subtitles className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={handleSnapshot}
                  title="Save frame PNG (S)"
                  aria-label="Save frame snapshot"
                  className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer ${ctrlMutedClass}`}
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={togglePiP}
                  title="Picture in Picture"
                  aria-label="Picture in Picture"
                  className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer ${ctrlMutedClass}`}
                >
                  <PictureInPicture2 className="w-3.5 h-3.5" />
                </button>

                {!isFullscreen && (
                  <button
                    onClick={() => setDrawerOpen((d) => !d)}
                    title="Toggle studio panel"
                    aria-label="Toggle studio panel"
                    className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                      drawerOpen
                        ? 'text-[var(--text-primary)] bg-[var(--bg-hover)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <Sliders className="w-3.5 h-3.5" />
                  </button>
                )}

                <button
                  onClick={toggleFullscreen}
                  title="Fullscreen (F)"
                  aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                  className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer ${ctrlMutedClass}`}
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Studio Panel (Queue / 10-band EQ / Picture / Subtitles) */}
        {drawerOpen && (
          <aside
            className={
              appMode
                ? 'bg-[var(--bg-surface)] border-t lg:border-t-0 lg:border-l border-[var(--border-subtle)] flex flex-col overflow-hidden min-h-0 h-full'
                : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl flex flex-col overflow-hidden max-h-[640px]'
            }
          >
            {/* Tab bar */}
            <div className="grid grid-cols-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]">
              {(
                [
                  { id: 'queue', label: 'Queue', icon: ListMusic },
                  { id: 'eq', label: 'EQ', icon: Sliders },
                  { id: 'picture', label: 'Color', icon: SunMedium },
                  { id: 'subtitles', label: 'Subs', icon: Subtitles },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setDrawerTab(id)}
                  className={`h-11 inline-flex items-center justify-center gap-1.5 text-xs font-medium whitespace-nowrap transition-colors border-b-2 cursor-pointer ${
                    drawerTab === id
                      ? 'text-[var(--text-primary)] border-[var(--accent)] bg-[var(--bg-surface)]'
                      : 'text-[var(--text-muted)] border-transparent hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div className="flex-1 overflow-y-auto p-4">
              {drawerTab === 'queue' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[var(--text-muted)] font-mono tabular-nums">
                      {queue.length} {queue.length === 1 ? 'item' : 'items'}
                    </span>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)] hover:opacity-80 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add files
                    </button>
                  </div>

                  <div className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
                    {queue.map((item, idx) => {
                      const active = idx === currentIndex;
                      return (
                        <div
                          key={item.id}
                          className={`group flex items-center gap-3 py-2.5 px-2 -mx-2 rounded-md transition-colors ${
                            active ? 'bg-[var(--bg-elevated)]' : 'hover:bg-[var(--bg-hover)]'
                          }`}
                        >
                          <button
                            onClick={() => selectTrack(idx, true)}
                            className="flex-1 min-w-0 text-left cursor-pointer"
                          >
                            <p
                              className={`text-sm truncate font-medium ${
                                active ? 'text-[var(--accent-text)] font-semibold' : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {item.title}
                            </p>
                            <p className="text-xs text-[var(--text-muted)] truncate font-mono tabular-nums mt-0.5">
                              {item.container}
                              {item.fileSizeBytes ? ` · ${formatBytes(item.fileSizeBytes)}` : ''}
                              {item.durationSecs > 0 ? ` · ${formatTimecode(item.durationSecs)}` : ''}
                            </p>
                          </button>
                          {queue.length > 1 && (
                            <button
                              onClick={() => {
                                setQueue((prev) => prev.filter((q) => q.id !== item.id));
                                if (idx < currentIndex) setCurrentIndex((i) => i - 1);
                                else if (idx === currentIndex) setCurrentIndex(0);
                              }}
                              aria-label={`Remove ${item.title}`}
                              className="w-7 h-7 rounded flex items-center justify-center text-[var(--text-subtle)] hover:text-[var(--text-primary)] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Active stream technical summary */}
                  {currentItem && (
                    <div className="pt-2 space-y-2 text-xs">
                      <p className="text-[var(--text-muted)] font-medium">Current Stream</p>
                      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 font-mono tabular-nums">
                        <dt className="text-[var(--text-subtle)]">Container</dt>
                        <dd className="text-[var(--text-primary)] text-right truncate">{currentItem.container}</dd>
                        <dt className="text-[var(--text-subtle)]">Video</dt>
                        <dd className="text-[var(--text-primary)] text-right truncate">{currentItem.videoCodec}</dd>
                        <dt className="text-[var(--text-subtle)]">Audio</dt>
                        <dd className="text-[var(--text-primary)] text-right truncate">{currentItem.audioCodec}</dd>
                        <dt className="text-[var(--text-subtle)]">Resolution</dt>
                        <dd className="text-[var(--text-primary)] text-right">
                          {detectedDims ?? currentItem.resolution}
                        </dd>
                      </dl>
                    </div>
                  )}
                </div>
              )}

              {drawerTab === 'eq' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--text-primary)]">10-Band Parametric EQ</span>
                    <button
                      onClick={() => {
                        setEqBands([...EQ_PRESETS.Flat]);
                        setActiveEqPreset('Flat');
                      }}
                      className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {Object.keys(EQ_PRESETS).map((preset) => (
                      <button
                        key={preset}
                        onClick={() => {
                          setEqBands([...EQ_PRESETS[preset]]);
                          setActiveEqPreset(preset);
                        }}
                        className={`py-1.5 px-2 text-xs rounded-md font-medium transition-colors cursor-pointer ${
                          activeEqPreset === preset
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                            : 'bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)]'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2.5 pt-1">
                    {EQ_BANDS.map((band, idx) => (
                      <div key={band.freq} className="grid grid-cols-[38px_1fr_42px] items-center gap-2.5">
                        <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                          {band.label}Hz
                        </span>
                        <input
                          type="range"
                          aria-label={`${band.label} hertz gain`}
                          min={-12}
                          max={12}
                          step={0.5}
                          value={eqBands[idx]}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setEqBands((prev) => prev.map((g, i) => (i === idx ? val : g)));
                            setActiveEqPreset('Custom');
                          }}
                          className="kestrel-slider w-full"
                        />
                        <span className="font-mono text-[11px] text-[var(--text-primary)] tabular-nums text-right">
                          {eqBands[idx] > 0 ? `+${eqBands[idx].toFixed(1)}` : eqBands[idx].toFixed(1)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {drawerTab === 'picture' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--text-primary)]">Color & Framing</span>
                    <button
                      onClick={() => setPicture(DEFAULT_PICTURE)}
                      className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset
                    </button>
                  </div>

                  <div className="space-y-3">
                    {(
                      [
                        { key: 'brightness', label: 'Brightness', min: 50, max: 160, unit: '%' },
                        { key: 'contrast', label: 'Contrast', min: 50, max: 160, unit: '%' },
                        { key: 'saturation', label: 'Saturation', min: 0, max: 200, unit: '%' },
                        { key: 'hue', label: 'Hue shift', min: -180, max: 180, unit: '°' },
                      ] as const
                    ).map((ctrl) => (
                      <div key={ctrl.key} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[var(--text-muted)]">{ctrl.label}</span>
                          <span className="font-mono tabular-nums text-[var(--text-primary)]">
                            {picture[ctrl.key]}
                            {ctrl.unit}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={ctrl.min}
                          max={ctrl.max}
                          value={picture[ctrl.key]}
                          onChange={(e) =>
                            setPicture((prev) => ({
                              ...prev,
                              [ctrl.key]: Number(e.target.value),
                            }))
                          }
                          className="kestrel-slider w-full"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 space-y-2 border-t border-[var(--border-subtle)]">
                    <span className="text-xs text-[var(--text-muted)] block">Aspect Ratio</span>
                    <div className="grid grid-cols-5 gap-1">
                      {(['fit', 'fill', '16/9', '4/3', '21/9'] as AspectMode[]).map((mode) => (
                        <button
                          key={mode}
                          onClick={() => setPicture((prev) => ({ ...prev, aspect: mode }))}
                          className={`py-1.5 text-[11px] font-mono rounded transition-colors cursor-pointer ${
                            picture.aspect === mode
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                              : 'bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)]'
                          }`}
                        >
                          {mode === 'fit' ? 'Fit' : mode === 'fill' ? 'Fill' : mode.replace('/', ':')}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between border-t border-[var(--border-subtle)]">
                    <span className="text-xs text-[var(--text-muted)]">Rotation</span>
                    <button
                      onClick={() =>
                        setPicture((prev) => ({
                          ...prev,
                          rotation: (prev.rotation + 90) % 360,
                        }))
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--bg-surface-alt)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-primary)] cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      {picture.rotation}°
                    </button>
                  </div>
                </div>
              )}

              {drawerTab === 'subtitles' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                      {subtitleName}
                    </span>
                    <button
                      onClick={() => setSubtitlesEnabled((s) => !s)}
                      className={`px-2.5 py-1 text-xs rounded-md font-medium shrink-0 cursor-pointer ${
                        subtitlesEnabled
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                          : 'bg-[var(--bg-surface-alt)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                      }`}
                    >
                      {subtitlesEnabled ? 'Shown' : 'Hidden'}
                    </button>
                  </div>

                  <button
                    onClick={() => subInputRef.current?.click()}
                    className="w-full py-2 px-3 rounded-md bg-[var(--bg-surface-alt)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Load .SRT or .VTT file
                  </button>

                  <div className="space-y-3 pt-1">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[var(--text-muted)]">Sync offset</span>
                        <span className="font-mono tabular-nums text-[var(--text-primary)]">
                          {subtitleDelayMs > 0 ? `+${subtitleDelayMs}` : subtitleDelayMs} ms
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-5000}
                        max={5000}
                        step={100}
                        value={subtitleDelayMs}
                        onChange={(e) => setSubtitleDelayMs(Number(e.target.value))}
                        className="kestrel-slider w-full"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[var(--text-muted)]">Text scale</span>
                        <span className="font-mono tabular-nums text-[var(--text-primary)]">
                          {Math.round(subtitleScale * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.75}
                        max={1.6}
                        step={0.05}
                        value={subtitleScale}
                        onChange={(e) => setSubtitleScale(Number(e.target.value))}
                        className="kestrel-slider w-full"
                      />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
                    <p className="text-xs text-[var(--text-muted)]">
                      Loaded cues ({subtitleCues.length})
                    </p>
                    <div className="max-h-52 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                      {subtitleCues.map((cue, i) => (
                        <button
                          key={`${cue.startSecs}-${i}`}
                          onClick={() => seekTo(cue.startSecs)}
                          className="w-full text-left py-2 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                        >
                          <span className="font-mono text-[11px] text-[var(--accent-text)] tabular-nums block">
                            {formatTimecode(cue.startSecs)} → {formatTimecode(cue.endSecs)}
                          </span>
                          <span className="text-xs text-[var(--text-secondary)] line-clamp-2">{cue.text}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Keyboard shortcut reference strip (web view only) */}
      {!appMode && (
        <div className="border-t border-[var(--border-subtle)] pt-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono">
            <span>
              <kbd className="text-[var(--text-primary)] font-semibold">Space</kbd> Play / Pause
            </span>
            <span>
              <kbd className="text-[var(--text-primary)] font-semibold">← →</kbd> Seek 5s
            </span>
            <span>
              <kbd className="text-[var(--text-primary)] font-semibold">, .</kbd> Frame Step
            </span>
            <span>
              <kbd className="text-[var(--text-primary)] font-semibold">[ ]</kbd> Speed
            </span>
            <span>
              <kbd className="text-[var(--text-primary)] font-semibold">C</kbd> Subtitles
            </span>
            <span>
              <kbd className="text-[var(--text-primary)] font-semibold">S</kbd> Snapshot
            </span>
            <span>
              <kbd className="text-[var(--text-primary)] font-semibold">F</kbd> Fullscreen
            </span>
          </div>
          <button
            onClick={onOpenRustSource}
            className="text-xs font-medium text-[var(--accent-text)] hover:opacity-80 whitespace-nowrap cursor-pointer"
          >
            View Rust engine source →
          </button>
        </div>
      )}

      {/* Open URL Modal */}
      {showUrlModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setShowUrlModal(false)}
        >
          <form
            onSubmit={handleOpenStreamUrl}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">Open Media URL</h3>
              <button
                type="button"
                onClick={() => setShowUrlModal(false)}
                aria-label="Close dialog"
                className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Paste a direct HTTP/HTTPS URL to an MP4, WebM, MP3, FLAC, WAV, or OGG stream. RTSP, RTMP, SMB, and encrypted HLS/DASH streams run in the native Rust binary.
            </p>
            <input
              type="url"
              required
              autoFocus
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.com/sample.mp4"
              className="w-full h-10 px-3 rounded-md bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none"
            />
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowUrlModal(false)}
                className="px-4 py-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-md transition-colors cursor-pointer"
              >
                Add & Play
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
