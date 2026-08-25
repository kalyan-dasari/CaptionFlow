import React, { useEffect, useRef, useState } from 'react';
import { Project } from '../types';
import { renderVideoFrame } from '../utils/canvasRenderer';
import { getPresetById } from '../utils/presets';
import {
  Play,
  Pause,
  RotateCcw,
  Maximize2,
  Minimize2,
  Eye,
  EyeOff,
  FastForward,
} from 'lucide-react';
import { formatDisplayTime } from '../utils/srtParser';

interface VideoPlayerPreviewProps {
  project: Project;
  audioBlob: Blob | null;
  currentTime: number;
  isPlaying: boolean;
  onTimeUpdate: (time: number) => void;
  onPlayPause: () => void;
  onSeek: (time: number) => void;
  audioRef: React.RefObject<HTMLAudioElement | null>;
}

export const VideoPlayerPreview: React.FC<VideoPlayerPreviewProps> = ({
  project,
  currentTime,
  isPlaying,
  onTimeUpdate,
  onPlayPause,
  onSeek,
  audioRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [showSafeZones, setShowSafeZones] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);

  const preset = getPresetById(project.selectedPresetId);
  const isPortrait = project.videoRatio === '9:16';
  const width = isPortrait ? 1080 : 1920;
  const height = isPortrait ? 1920 : 1080;

  // Render video frame on canvas whenever currentTime, captions, preset, background, or options change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderVideoFrame(ctx, {
      width,
      height,
      currentTime,
      captions: project.captions,
      preset,
      background: project.background,
      videoRatio: project.videoRatio,
      fontSizeModifier: project.customFontSizeModifier || 0,
      verticalOffsetModifier: project.customVerticalPositionModifier || 0,
    });
  }, [
    width,
    height,
    currentTime,
    project.captions,
    preset,
    project.background,
    project.videoRatio,
    project.customFontSizeModifier,
    project.customVerticalPositionModifier,
  ]);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const changeSpeed = () => {
    const speeds = [1, 1.25, 1.5, 0.75];
    const nextIdx = (speeds.indexOf(playbackRate) + 1) % speeds.length;
    const nextSpeed = speeds[nextIdx];
    setPlaybackRate(nextSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
  };

  const handleProgressBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const ratio = clickX / rect.width;
    onSeek(ratio * (project.audioDuration || 1));
  };

  const duration = project.audioDuration || 1;
  const progressPercent = Math.min(100, (currentTime / duration) * 100);

  return (
    <div
      ref={containerRef}
      id="video-player-preview-container"
      className="flex flex-col items-center justify-center w-full h-full p-2 sm:p-4 select-none"
    >
      {/* Top Toolbar Overlay Controls */}
      <div className="flex items-center justify-between w-full max-w-sm sm:max-w-md mb-2 px-2 text-xs text-zinc-400">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 font-semibold border border-zinc-700/60">
            {project.videoRatio} • {isPortrait ? '1080×1920' : '1920×1080'}
          </span>
          <span className="text-zinc-500 font-medium">
            {preset.name}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="toggle-safezones-btn"
            type="button"
            onClick={() => setShowSafeZones(!showSafeZones)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-medium transition-all cursor-pointer ${
              showSafeZones
                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400 border border-zinc-800'
            }`}
            title="Toggle Instagram Reels safe zone overlay"
          >
            {showSafeZones ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>Reels Overlay</span>
          </button>

          <button
            id="toggle-fullscreen-btn"
            type="button"
            onClick={toggleFullscreen}
            className="p-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-800 transition-colors cursor-pointer"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Canvas Frame */}
      <div
        className={`relative flex items-center justify-center rounded-[28px] overflow-hidden bg-black shadow-2xl border border-zinc-800 ${
          isPortrait ? 'aspect-[9/16] max-h-[52vh] sm:max-h-[60vh] md:max-h-[66vh] lg:max-h-[72vh]' : 'aspect-[16/9] w-full max-w-2xl'
        }`}
      >
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className="w-full h-full object-contain cursor-pointer"
          onClick={onPlayPause}
        />

        {/* Instagram Reels Safe Zone Overlay Guides */}
        {showSafeZones && isPortrait && (
          <div className="absolute inset-0 pointer-events-none border border-dashed border-indigo-500/40 z-10 flex flex-col justify-between p-4">
            {/* Top header safe area */}
            <div className="w-full h-12 border-b border-dashed border-indigo-500/30 bg-indigo-500/5 flex items-center justify-center">
              <span className="text-[10px] text-indigo-300 font-mono">Stories / Header Area</span>
            </div>

            {/* Right side Instagram action buttons */}
            <div className="self-end flex flex-col items-center gap-2 pr-1 pb-16 opacity-60">
              <div className="w-7 h-7 rounded-full border border-dashed border-indigo-400/60 flex items-center justify-center text-[8px] text-indigo-300">♥</div>
              <div className="w-7 h-7 rounded-full border border-dashed border-indigo-400/60 flex items-center justify-center text-[8px] text-indigo-300">💬</div>
              <div className="w-7 h-7 rounded-full border border-dashed border-indigo-400/60 flex items-center justify-center text-[8px] text-indigo-300">↗</div>
            </div>

            {/* Bottom Caption & Audio Bar safe area */}
            <div className="w-full h-20 border-t border-dashed border-indigo-500/30 bg-indigo-500/5 flex items-center justify-center">
              <span className="text-[10px] text-indigo-300 font-mono">Instagram Bottom Captions / Audio Bar</span>
            </div>
          </div>
        )}

        {/* Center Play Button Overlay on Pause */}
        {!isPlaying && (
          <button
            type="button"
            onClick={onPlayPause}
            className="absolute w-16 h-16 rounded-full bg-indigo-500/90 text-white flex items-center justify-center shadow-2xl backdrop-blur-sm transition-transform hover:scale-110 active:scale-95 z-20 cursor-pointer"
          >
            <Play className="w-8 h-8 fill-current ml-1" />
          </button>
        )}
      </div>

      {/* Playback Controls Bar */}
      <div className="w-full max-w-sm sm:max-w-md mt-3 bg-zinc-900/95 border border-zinc-800/90 rounded-2xl p-3 shadow-lg backdrop-blur-md">
        {/* Scrubber Progress Bar */}
        <div
          id="preview-scrubber"
          onClick={handleProgressBarClick}
          className="relative w-full h-2 bg-zinc-800 rounded-full cursor-pointer overflow-hidden mb-2.5 group"
        >
          <div
            className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 transition-all duration-75 rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Playback action buttons */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              id="player-play-btn"
              type="button"
              onClick={onPlayPause}
              className="w-9 h-9 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white flex items-center justify-center transition-all shadow-md active:scale-95 cursor-pointer"
              title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
            </button>

            <button
              id="player-restart-btn"
              type="button"
              onClick={() => onSeek(0)}
              className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors cursor-pointer"
              title="Restart from beginning"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              id="player-speed-btn"
              type="button"
              onClick={changeSpeed}
              className="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-mono font-bold text-indigo-400 transition-colors cursor-pointer"
              title="Playback speed"
            >
              {playbackRate}x
            </button>
          </div>

          <div className="font-mono text-xs font-semibold text-zinc-300">
            <span className="text-indigo-400">{formatDisplayTime(currentTime)}</span>
            <span className="text-zinc-600 mx-1">/</span>
            <span>{formatDisplayTime(duration)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
