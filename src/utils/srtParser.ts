import { CaptionSegment } from '../types';

/**
 * Robust SRT Parser with full Unicode, Telugu, Hindi, and Tanglish support.
 * Handles both comma (00:00:01,500) and period (00:00:01.500) millisecond formats,
 * strips BOM marks, and cleans inline HTML tags.
 */
export function parseSrt(srtContent: string): CaptionSegment[] {
  if (!srtContent || typeof srtContent !== 'string') {
    return [];
  }

  // Strip Byte Order Mark (BOM) if present and normalize line endings to \n
  const cleanContent = srtContent.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!cleanContent) return [];

  // Split by double newline (or multiple newlines) to separate subtitle blocks
  const blocks = cleanContent.split(/\n\s*\n+/);
  const captions: CaptionSegment[] = [];

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i].trim();
    if (!block) continue;

    const lines = block.split('\n');
    if (lines.length < 2) continue;

    // Check if line 0 is the index number or timestamp directly
    let timeLineIndex = 0;
    if (/^\d+$/.test(lines[0].trim())) {
      timeLineIndex = 1;
    }

    if (timeLineIndex >= lines.length) continue;

    const timeLine = lines[timeLineIndex].trim();
    const timeMatch = timeLine.match(
      /((?:\d{1,2}:)?\d{1,2}:\d{2}[,.]\d{1,3})\s*-->\s*((?:\d{1,2}:)?\d{1,2}:\d{2}[,.]\d{1,3})/
    );

    if (!timeMatch) continue;

    const startStr = timeMatch[1];
    const endStr = timeMatch[2];

    const startTime = parseTimestampToSeconds(startStr);
    const endTime = parseTimestampToSeconds(endStr);

    if (isNaN(startTime) || isNaN(endTime) || endTime <= startTime) {
      continue;
    }

    // Extract remaining lines as caption text (preserving intentional newlines and Indian unicode characters)
    // Strip HTML formatting tags like <i>, <b>, <font color="...">, etc.
    const textLines = lines.slice(timeLineIndex + 1);
    const rawText = textLines.join('\n').trim();
    const text = rawText
      .replace(/<[^>]*>/g, '') // remove HTML tags
      .replace(/&nbsp;/g, ' ')
      .trim();

    if (text) {
      captions.push({
        id: `cap-${i + 1}-${Date.now().toString(36).substring(4)}`,
        startTime,
        endTime,
        text,
      });
    }
  }

  return captions;
}

/**
 * Accurately extracts duration from any Audio File or Blob using AudioContext & AudioElement fallback
 */
export async function getAudioDuration(fileOrBlob: Blob): Promise<number> {
  // Method 1: Web AudioContext decode (fast, exact and handles all codecs)
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      const audioCtx = new AudioContextClass();
      const arrayBuffer = await fileOrBlob.arrayBuffer();
      const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
      const duration = audioBuffer.duration;
      await audioCtx.close();
      if (duration && isFinite(duration) && duration > 0) {
        return duration;
      }
    }
  } catch (e) {
    console.warn('AudioContext decode failed, falling back to HTMLAudioElement:', e);
  }

  // Method 2: HTMLAudioElement with event promise
  return new Promise<number>((resolve) => {
    try {
      const url = URL.createObjectURL(fileOrBlob);
      const audio = new Audio();
      audio.preload = 'metadata';

      const cleanup = () => {
        audio.removeEventListener('loadedmetadata', onLoaded);
        audio.removeEventListener('error', onError);
        URL.revokeObjectURL(url);
      };

      const onLoaded = () => {
        const dur = audio.duration;
        cleanup();
        if (dur && isFinite(dur) && dur > 0) {
          resolve(dur);
        } else {
          resolve(15); // Safe fallback
        }
      };

      const onError = () => {
        cleanup();
        resolve(15);
      };

      audio.addEventListener('loadedmetadata', onLoaded);
      audio.addEventListener('error', onError);
      audio.src = url;

      // Timeout fallback after 3s
      setTimeout(() => {
        cleanup();
        resolve(15);
      }, 3000);
    } catch {
      resolve(15);
    }
  });
}

/**
 * Converts timestamp string "00:01:23,450" or "00:01:23.450" into seconds (83.45)
 */
export function parseTimestampToSeconds(timestamp: string): number {
  if (!timestamp) return 0;
  const cleaned = timestamp.trim().replace(',', '.');
  const parts = cleaned.split(':');

  if (parts.length === 3) {
    const hours = parseFloat(parts[0]) || 0;
    const minutes = parseFloat(parts[1]) || 0;
    const seconds = parseFloat(parts[2]) || 0;
    return hours * 3600 + minutes * 60 + seconds;
  } else if (parts.length === 2) {
    const minutes = parseFloat(parts[0]) || 0;
    const seconds = parseFloat(parts[1]) || 0;
    return minutes * 60 + seconds;
  } else if (parts.length === 1) {
    return parseFloat(parts[0]) || 0;
  }

  return 0;
}

/**
 * Formats seconds into SRT timestamp format "00:00:01,500"
 */
export function formatSecondsToSrtTimestamp(totalSeconds: number): string {
  if (isNaN(totalSeconds) || totalSeconds < 0) totalSeconds = 0;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);
  const milliseconds = Math.floor((totalSeconds % 1) * 1000);

  const pad = (n: number, z = 2) => String(n).padStart(z, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)},${pad(milliseconds, 3)}`;
}

/**
 * Formats seconds into friendly editor time "00:04.32" or "01:23.45"
 */
export function formatDisplayTime(totalSeconds: number): string {
  if (isNaN(totalSeconds) || totalSeconds < 0) totalSeconds = 0;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  const centiseconds = Math.floor((totalSeconds % 1) * 100);

  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(minutes)}:${pad(seconds)}.${pad(centiseconds)}`;
}

/**
 * Generates valid SRT file content from CaptionSegment array
 */
export function captionsToSrt(captions: CaptionSegment[]): string {
  return captions
    .map((cap, index) => {
      const start = formatSecondsToSrtTimestamp(cap.startTime);
      const end = formatSecondsToSrtTimestamp(cap.endTime);
      return `${index + 1}\n${start} --> ${end}\n${cap.text.trim()}\n`;
    })
    .join('\n');
}

/**
 * Sample Tanglish & Telugu Social Media Reel Captions for instant 1-click testing
 */
export const SAMPLE_TANGLISH_SRT = `1
00:00:00,400 --> 00:00:02,800
BTech join avtham kani

2
00:00:02,800 --> 00:00:05,200
chadavamu brother! ⚡

3
00:00:05,200 --> 00:00:07,800
Ante adhi andhariki unde
common nature eh...

4
00:00:07,800 --> 00:00:10,600
Semester mottam chill
full fun & masti! 🔥

5
00:00:10,600 --> 00:13,800
Kani exam night mathram
Albert Einstein digosthadu! 🚀

6
00:00:13,800 --> 00:00:17,200
One night preparation tho
all clear chestham! 💯

7
00:00:17,200 --> 00:00:20,500
Tag your BTech gang right now! 👇
`;

/**
 * Generates an audio tone/beeps speech audio buffer for sample preview when user doesn't have an audio file
 */
export async function createSampleAudioBlob(): Promise<{ blob: Blob; duration: number }> {
  const sampleRate = 44100;
  const duration = 21; // 21 seconds matching sample SRT
  const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  const buffer = audioCtx.createBuffer(1, sampleRate * duration, sampleRate);
  const data = buffer.getChannelData(0);

  // Generate an energetic ambient chord + rhythmic speech-like pulsing beat
  const bpm = 120;
  const beatInterval = 60 / bpm;

  for (let i = 0; i < data.length; i++) {
    const t = i / sampleRate;
    
    // Ambient lo-fi synth chord pad (C minor / upbeat vibe)
    const pad = 
      0.15 * Math.sin(2 * Math.PI * 261.63 * t) +
      0.12 * Math.sin(2 * Math.PI * 311.13 * t) +
      0.10 * Math.sin(2 * Math.PI * 392.00 * t) +
      0.08 * Math.sin(2 * Math.PI * 523.25 * t);

    // Rhythmic pulse
    const beatTime = t % beatInterval;
    const kickEnvelope = Math.exp(-beatTime * 14);
    const kick = 0.25 * Math.sin(2 * Math.PI * (120 - beatTime * 150) * beatTime) * kickEnvelope;

    // Hi-hat groove
    const hatTime = t % (beatInterval / 2);
    const hatEnvelope = Math.exp(-hatTime * 40);
    const noise = (Math.random() * 2 - 1) * 0.05 * hatEnvelope;

    data[i] = (pad * 0.4 + kick + noise) * 0.8;
  }

  // Convert AudioBuffer to WAV blob
  const wavBlob = audioBufferToWavBlob(buffer);
  return { blob: wavBlob, duration };
}

function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numOfChan = buffer.numberOfChannels;
  const length = buffer.length * numOfChan * 2 + 44;
  const out = new DataView(new ArrayBuffer(length));
  const channels: Float32Array[] = [];
  let sampleRate = buffer.sampleRate;
  let offset = 0;
  let pos = 0;

  function setUint16(data: number) {
    out.setUint16(pos, data, true);
    pos += 2;
  }

  function setUint32(data: number) {
    out.setUint32(pos, data, true);
    pos += 4;
  }

  // write WAVE header
  setUint32(0x46464952); // "RIFF"
  setUint32(length - 8); // file length - 8
  setUint32(0x45564157); // "WAVE"

  setUint32(0x20746d66); // "fmt " chunk
  setUint32(16); // length = 16
  setUint16(1); // PCM (uncompressed)
  setUint16(numOfChan);
  setUint32(sampleRate);
  setUint32(sampleRate * 2 * numOfChan); // avg. bytes/sec
  setUint16(numOfChan * 2); // block-align
  setUint16(16); // 16-bit precision

  setUint32(0x61746164); // "data" - chunk
  setUint32(length - pos - 4); // chunk length

  for (let i = 0; i < buffer.numberOfChannels; i++) {
    channels.push(buffer.getChannelData(i));
  }

  while (pos < length) {
    for (let i = 0; i < numOfChan; i++) {
      let sample = Math.max(-1, Math.min(1, channels[i][offset]));
      sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767) | 0;
      out.setInt16(pos, sample, true);
      pos += 2;
    }
    offset++;
  }

  return new Blob([out.buffer], { type: 'audio/wav' });
}
