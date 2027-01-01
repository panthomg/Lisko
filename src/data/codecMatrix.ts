export type FormatCategory = 'Container' | 'Video Codec' | 'Audio Codec' | 'Subtitle' | 'Streaming';

export interface FormatEntry {
  name: string;
  extensions: string;
  category: FormatCategory;
  backend: string;
  hwAccel: string;
  notes: string;
  browserPlayable: 'Native' | 'Partial' | 'Rust Native';
}

export const FORMAT_MATRIX: FormatEntry[] = [
  // Containers
  {
    name: 'Matroska',
    extensions: '.mkv · .mka · .mks',
    category: 'Container',
    backend: 'libavformat',
    hwAccel: 'Per-codec',
    notes: 'Multi-track audio, embedded ASS/SRT/PGS subtitles, chapters, and attachments.',
    browserPlayable: 'Partial',
  },
  {
    name: 'MP4 / QuickTime',
    extensions: '.mp4 · .m4v · .mov · .3gp',
    category: 'Container',
    backend: 'libavformat / symphonia',
    hwAccel: 'Per-codec',
    notes: 'Supports Dolby Vision profiles, ProRes MOV, fragmented MP4, and spatial audio.',
    browserPlayable: 'Native',
  },
  {
    name: 'WebM',
    extensions: '.webm',
    category: 'Container',
    backend: 'libavformat',
    hwAccel: 'Per-codec',
    notes: 'Optimized for VP9/AV1 with Opus or Vorbis audio.',
    browserPlayable: 'Native',
  },
  {
    name: 'MPEG Transport & Program',
    extensions: '.ts · .m2ts · .mts · .vob · .mpg',
    category: 'Container',
    backend: 'libavformat',
    hwAccel: 'Per-codec',
    notes: 'Broadcast TV captures, Blu-ray M2TS streams, and DVD VOB titles.',
    browserPlayable: 'Rust Native',
  },
  {
    name: 'AVI / ASF / FLV / RMVB',
    extensions: '.avi · .wmv · .asf · .flv · .rmvb',
    category: 'Container',
    backend: 'libavformat',
    hwAccel: 'Software / Legacy HW',
    notes: 'Complete compatibility with archived desktop video libraries.',
    browserPlayable: 'Rust Native',
  },
  // Video Codecs
  {
    name: 'AV1 (8/10/12-bit)',
    extensions: 'av01',
    category: 'Video Codec',
    backend: 'HW / dav1d SIMD',
    hwAccel: 'VideoToolbox · D3D11VA · VA-API · NVDEC',
    notes: 'Zero-copy GPU decode on Apple M3+, RTX 30/40+, Intel Arc, and RDNA 3; fast dav1d fallback.',
    browserPlayable: 'Native',
  },
  {
    name: 'HEVC / H.265 (10-bit HDR)',
    extensions: 'hev1 · hvc1',
    category: 'Video Codec',
    backend: 'HW / libavcodec',
    hwAccel: 'VideoToolbox · D3D11VA · VA-API · NVDEC',
    notes: 'HDR10, HLG, and BT.2020 tone mapping via WGSL ACES shader.',
    browserPlayable: 'Partial',
  },
  {
    name: 'H.264 / AVC',
    extensions: 'avc1',
    category: 'Video Codec',
    backend: 'HW / libavcodec',
    hwAccel: 'All GPUs (since ~2012)',
    notes: 'Supports High 10 profile, interlaced MBAFF, and low-latency seeking.',
    browserPlayable: 'Native',
  },
  {
    name: 'VP9 / VP8',
    extensions: 'vp09 · vp8',
    category: 'Video Codec',
    backend: 'HW / libvpx',
    hwAccel: 'VideoToolbox · D3D11VA · VA-API',
    notes: 'Profile 0 & Profile 2 (10-bit HDR) hardware decoding where supported.',
    browserPlayable: 'Native',
  },
  {
    name: 'Apple ProRes & Avid DNxHD',
    extensions: 'apch · apcn · avdn',
    category: 'Video Codec',
    backend: 'VideoToolbox / libavcodec',
    hwAccel: 'Apple Silicon Media Engine',
    notes: 'Color-accurate mastering review with frame-by-frame stepping.',
    browserPlayable: 'Rust Native',
  },
  {
    name: 'MPEG-2 / VC-1 / MPEG-4 ASP',
    extensions: 'mp2v · vc1 · xvid · divx',
    category: 'Video Codec',
    backend: 'libavcodec',
    hwAccel: 'Legacy HW / CPU SIMD',
    notes: 'Smooth playback of DVD, HD-DVD, and classic Xvid/DivX rips.',
    browserPlayable: 'Rust Native',
  },
  // Audio Codecs
  {
    name: 'FLAC / ALAC / WAV / AIFF',
    extensions: '.flac · .alac · .wav · .aiff',
    category: 'Audio Codec',
    backend: 'symphonia (Pure Rust)',
    hwAccel: 'N/A (Bit-exact)',
    notes: 'Bypasses C FFI completely; supports up to 384 kHz / 32-bit float PCM.',
    browserPlayable: 'Native',
  },
  {
    name: 'Opus / Vorbis / MP3 / AAC',
    extensions: '.opus · .ogg · .mp3 · .aac · .m4a',
    category: 'Audio Codec',
    backend: 'symphonia (Pure Rust)',
    hwAccel: 'N/A',
    notes: 'Gapless playback, sample-accurate seeking, and replay-gain normalization.',
    browserPlayable: 'Native',
  },
  {
    name: 'TrueHD / DTS-HD MA / E-AC-3',
    extensions: 'mlp · dtshd · ec-3',
    category: 'Audio Codec',
    backend: 'libavcodec / passthrough',
    hwAccel: 'HDMI / Optical Bitstream',
    notes: '7.1/5.1 high-resolution downmix or direct receiver passthrough.',
    browserPlayable: 'Rust Native',
  },
  {
    name: 'DSD / WavPack / APE / WMA',
    extensions: '.dsf · .dff · .wv · .ape · .wma',
    category: 'Audio Codec',
    backend: 'libavcodec / symphonia',
    hwAccel: 'N/A',
    notes: 'Audiophile archive playback through the lock-free 10-band EQ stage.',
    browserPlayable: 'Rust Native',
  },
  // Subtitles
  {
    name: 'SubRip & WebVTT',
    extensions: '.srt · .vtt',
    category: 'Subtitle',
    backend: 'Lisko native parser',
    hwAccel: 'GPU Glyph Atlas',
    notes: 'Binary-search cue lookup, live ±ms sync offset, and instant sizing.',
    browserPlayable: 'Native',
  },
  {
    name: 'ASS / SSA Styled Subtitles',
    extensions: '.ass · .ssa',
    category: 'Subtitle',
    backend: 'libass / cosmic-text',
    hwAccel: 'GPU composited',
    notes: 'Complex typesetting, anime karaoke effects, and custom embedded fonts.',
    browserPlayable: 'Rust Native',
  },
  {
    name: 'PGS / VobSub Bitmap',
    extensions: '.sup · .idx/.sub',
    category: 'Subtitle',
    backend: 'libavcodec',
    hwAccel: 'GPU alpha blend',
    notes: 'Crisp scaling of Blu-ray and DVD image-based subtitle tracks.',
    browserPlayable: 'Rust Native',
  },
  // Streaming
  {
    name: 'HLS & DASH Adaptive Streams',
    extensions: '.m3u8 · .mpd',
    category: 'Streaming',
    backend: 'libavformat',
    hwAccel: 'Per-codec',
    notes: 'Adaptive bitrate switching with low-latency live edge buffering.',
    browserPlayable: 'Partial',
  },
  {
    name: 'RTSP / RTMP / HTTP(S) / SMB',
    extensions: 'rtsp:// · rtmp:// · http://',
    category: 'Streaming',
    backend: 'libavformat',
    hwAccel: 'Per-codec',
    notes: 'Direct camera feeds, network shares, and progressive web streams.',
    browserPlayable: 'Rust Native',
  },
];

export interface ComparisonRow {
  dimension: string;
  kestrel: string;
  vlc: string;
  mpv: string;
  iina: string;
}

export const PLAYER_COMPARISON: ComparisonRow[] = [
  {
    dimension: 'Core Language',
    kestrel: 'Rust (memory-safe, zero GC)',
    vlc: 'C / C++',
    mpv: 'C',
    iina: 'Swift + libmpv (C)',
  },
  {
    dimension: 'GPU Rendering Pipeline',
    kestrel: 'wgpu (Metal · D3D11/12 · Vulkan)',
    vlc: 'Platform-specific plugins',
    mpv: 'libplacebo (Vulkan · OpenGL)',
    iina: 'libmpv + OpenGL',
  },
  {
    dimension: 'Audio Architecture',
    kestrel: 'cpal + lock-free SPSC ring buffer',
    vlc: 'Callback module chain',
    mpv: 'ao drivers (PipeWire/CoreAudio)',
    iina: 'libmpv audio pipeline',
  },
  {
    dimension: 'OS Targets',
    kestrel: 'Windows · macOS · Linux',
    vlc: 'Windows · macOS · Linux · Mobile',
    mpv: 'Windows · macOS · Linux',
    iina: 'macOS only',
  },
  {
    dimension: 'Pure-Rust Audio Fast Path',
    kestrel: 'Symphonia (no C FFI needed)',
    vlc: 'Uses libav / plugin codecs',
    mpv: 'Uses FFmpeg',
    iina: 'Uses FFmpeg',
  },
  {
    dimension: 'HDR Tone Mapping',
    kestrel: 'WGSL ACES BT.2020 -> BT.709',
    vlc: 'Basic OpenGL/D3D11 tone map',
    mpv: 'libplacebo (reference grade)',
    iina: 'Via libmpv',
  },
  {
    dimension: 'Built-In GUI Philosophy',
    kestrel: 'Minimal HUD + zero bloat',
    vlc: 'Dense Qt dialog suite',
    mpv: 'Minimal OSC (CLI-first)',
    iina: 'Native macOS chrome',
  },
  {
    dimension: 'Target Cold Start',
    kestrel: 'Sub-50 ms (design target)',
    vlc: '~300–600 ms typical',
    mpv: '~80–150 ms typical',
    iina: '~250–450 ms typical',
  },
];

export interface BuildTarget {
  os: 'Windows' | 'macOS' | 'Linux';
  triple: string;
  arch: string;
  videoBackend: string;
  audioBackend: string;
  hwDecode: string;
  depsCommand: string;
  buildCommand: string;
}

export const BUILD_TARGETS: BuildTarget[] = [
  {
    os: 'Windows',
    triple: 'x86_64-pc-windows-msvc',
    arch: 'x64 (AMD / Intel)',
    videoBackend: 'Direct3D 11 / 12 & Vulkan',
    audioBackend: 'WASAPI (Shared / Exclusive)',
    hwDecode: 'D3D11VA · NVDEC · Intel QSV',
    depsCommand: 'vcpkg install ffmpeg:x64-windows && $env:VCPKG_ROOT="C:\\vcpkg"',
    buildCommand: 'cargo build --release --target x86_64-pc-windows-msvc',
  },
  {
    os: 'macOS',
    triple: 'aarch64-apple-darwin',
    arch: 'Apple Silicon (M1–M4)',
    videoBackend: 'Metal (native)',
    audioBackend: 'CoreAudio',
    hwDecode: 'VideoToolbox (HEVC, AV1 on M3+, ProRes)',
    depsCommand: 'brew install ffmpeg pkg-config',
    buildCommand: 'cargo build --release --target aarch64-apple-darwin',
  },
  {
    os: 'macOS',
    triple: 'x86_64-apple-darwin',
    arch: 'Intel (x86_64)',
    videoBackend: 'Metal',
    audioBackend: 'CoreAudio',
    hwDecode: 'VideoToolbox (H.264, HEVC)',
    depsCommand: 'brew install ffmpeg pkg-config',
    buildCommand: 'cargo build --release --target x86_64-apple-darwin',
  },
  {
    os: 'Linux',
    triple: 'x86_64-unknown-linux-gnu',
    arch: 'x86_64 (Wayland & X11)',
    videoBackend: 'Vulkan',
    audioBackend: 'PipeWire / ALSA',
    hwDecode: 'VA-API · NVDEC · Vulkan Video',
    depsCommand:
      'sudo apt-get install -y pkg-config clang libavcodec-dev libavformat-dev libavutil-dev libswscale-dev libswresample-dev libasound2-dev libxkbcommon-dev libwayland-dev',
    buildCommand: 'cargo build --release --target x86_64-unknown-linux-gnu',
  },
];
