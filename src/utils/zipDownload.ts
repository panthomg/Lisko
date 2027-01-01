import { strToU8, zipSync } from 'fflate';
import { RUST_PROJECT_FILES, type ProjectFile } from '../data/rustProject';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadRustProjectZip(): { fileCount: number; bytes: number } {
  const archiveMap: Record<string, Uint8Array> = {};
  for (const file of RUST_PROJECT_FILES) {
    archiveMap[`lisko-player/${file.path}`] = strToU8(file.content);
  }
  const zipped = zipSync(archiveMap, { level: 6 });
  const copy = new Uint8Array(zipped.length);
  copy.set(zipped);
  const blob = new Blob([copy.buffer], { type: 'application/zip' });
  triggerDownload(blob, 'lisko-player-rust.zip');
  return { fileCount: RUST_PROJECT_FILES.length, bytes: zipped.length };
}

export function downloadSingleFile(file: ProjectFile) {
  const basename = file.path.split('/').pop() ?? file.path;
  const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, basename);
}
