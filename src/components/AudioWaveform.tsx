import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, Volume2 } from 'lucide-react';
import { formatDisplayTime } from '../utils/srtParser';

interface AudioWaveformProps {
  audioBlob?: Blob;
  audioUrl?: string;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  onPlayPause: () => void;
  onSeek: (time: number) => void;
  height?: number;
}

export const AudioWaveform: React.FC<AudioWaveformProps> = ({
  audioBlob,
  audioUrl,
  currentTime,
  duration,
  isPlaying,
  onPlayPause,
  onSeek,
  height = 54,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [waveformData, setWaveformData] = useState<number[]>([]);
  const isDraggingRef = useRef(false);

  // Decode audio peaks for realistic waveform display
  useEffect(() => {
    let isCancelled = false;
    async function extractPeaks() {
      try {
        let blobToUse = audioBlob;
        if (!blobToUse && audioUrl) {
          const res = await fetch(audioUrl);
          blobToUse = await res.blob();
        }
        if (!blobToUse) return;

        const arrayBuffer = await blobToUse.arrayBuffer();
        const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
        const decoded = await audioCtx.decodeAudioData(arrayBuffer);
        const channelData = decoded.getChannelData(0);

        const samples = 120;
        const blockSize = Math.floor(channelData.length / samples);
        const peaks: number[] = [];

        for (let i = 0; i < samples; i++) {
          let sum = 0;
          for (let j = 0; j < blockSize; j++) {
            sum += Math.abs(channelData[i * blockSize + j] || 0);
          }
          peaks.push(Math.min(1, (sum / blockSize) * 2.8));
        }

        audioCtx.close().catch(() => {});
        if (!isCancelled) {
          setWaveformData(peaks);
        }
      } catch {
        // Generate pseudo-waveform if decoding fails
        const fakePeaks = Array.from({ length: 100 }, () => 0.15 + Math.random() * 0.7);
        if (!isCancelled) {
          setWaveformData(fakePeaks);
        }
      }
    }

    extractPeaks();
    return () => {
      isCancelled = true;
    };
  }, [audioBlob, audioUrl]);

  // Draw Waveform on Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const canvasHeight = canvas.height;
    ctx.clearRect(0, 0, width, canvasHeight);

    const peaks = waveformData.length > 0 ? waveformData : Array.from({ length: 80 }, () => 0.3);
    const barWidth = width / peaks.length;
    const progress = duration > 0 ? currentTime / duration : 0;

    peaks.forEach((peak, i) => {
      const barHeight = Math.max(4, peak * (canvasHeight - 10));
      const x = i * barWidth;
      const y = (canvasHeight - barHeight) / 2;
      const isPast = (i / peaks.length) <= progress;

      ctx.fillStyle = isPast ? '#6366F1' : '#3F3F46'; // indigo-500 : zinc-700
      ctx.beginPath();
      ctx.roundRect(x + 1, y, Math.max(1.5, barWidth - 1.5), barHeight, 2);
      ctx.fill();
    });

    // Draw Playhead line
    const playheadX = progress * width;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(playheadX - 1.5, 0, 3, canvasHeight);
  }, [waveformData, currentTime, duration]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = true;
    handleSeek(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isDraggingRef.current) {
      handleSeek(e);
    }
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  const handleSeek = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || duration <= 0) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const ratio = clickX / rect.width;
    onSeek(ratio * duration);
  };

  return (
    <div className="flex items-center gap-3 bg-zinc-950/70 border border-zinc-800 rounded-2xl px-4 py-2.5 shadow-inner">
      <button
        id="waveform-play-pause-btn"
        type="button"
        onClick={onPlayPause}
        className="w-9 h-9 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white flex items-center justify-center transition-all shadow-md active:scale-95 shrink-0 cursor-pointer"
        title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
      >
        {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
      </button>

      <div className="flex-1 flex flex-col justify-center min-w-0">
        <canvas
          ref={canvasRef}
          width={480}
          height={height}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="w-full h-9 cursor-pointer touch-none"
        />
        <div className="flex justify-between items-center text-xs font-mono text-zinc-400 mt-1">
          <span>{formatDisplayTime(currentTime)}</span>
          <div className="flex items-center gap-1 text-zinc-500">
            <Volume2 className="w-3.5 h-3.5" />
            <span>Audio Waveform</span>
          </div>
          <span>{formatDisplayTime(duration)}</span>
        </div>
      </div>
    </div>
  );
};
