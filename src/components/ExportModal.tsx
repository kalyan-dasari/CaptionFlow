import React from 'react';
import { Project } from '../types';
import { ExportProgress } from '../utils/videoExporter';
import {
  Download,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  Play,
  RotateCcw,
} from 'lucide-react';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  progress: ExportProgress;
  exportedBlob: Blob | null;
  project: Project;
  onRetry: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  progress,
  exportedBlob,
  project,
  onRetry,
}) => {
  if (!isOpen) return null;

  const handleDownload = () => {
    if (!exportedBlob) return;
    const url = URL.createObjectURL(exportedBlob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = project.name.toLowerCase().replace(/[^a-z0-9_-]/g, '_') || 'caption_video';
    a.download = `${safeName}.mp4`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const isRendering = progress.stage === 'preparing' || progress.stage === 'rendering' || progress.stage === 'encoding';
  const isDone = progress.stage === 'done' && exportedBlob;
  const isError = progress.stage === 'error';

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] p-6 w-full max-w-lg shadow-2xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            <h3 className="text-lg font-bold text-white">
              {isDone ? 'Your Video is Ready 🎉' : isError ? 'Render Failed' : 'Rendering Reel...'}
            </h3>
          </div>
          {!isRendering && (
            <button
              type="button"
              onClick={onClose}
              className="text-zinc-400 hover:text-zinc-200 text-sm font-semibold p-1 cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>

        {/* 1. Rendering State */}
        {isRendering && (
          <div className="space-y-5 py-4">
            <div className="flex items-center justify-center py-4">
              <div className="relative">
                <Loader2 className="w-16 h-16 text-indigo-500 animate-spin stroke-[2.5]" />
                <div className="absolute inset-0 flex items-center justify-center font-mono text-xs font-bold text-indigo-400">
                  {progress.percentage}%
                </div>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold text-zinc-300">
                <span>{progress.statusText}</span>
                <span className="font-mono text-indigo-400">{progress.percentage}%</span>
              </div>
              <div className="w-full h-3 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800 p-0.5">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 rounded-full transition-all duration-200"
                  style={{ width: `${progress.percentage}%` }}
                />
              </div>
            </div>

            <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-2xl p-3.5 text-xs text-zinc-400 space-y-1">
              <p className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-ping" />
                <span>Generating {project.videoRatio} 1080p full resolution video with audio</span>
              </p>
              <p className="text-[11px] text-zinc-500 pl-3.5">
                Applying font kerning, word animations & Instagram export formatting...
              </p>
            </div>
          </div>
        )}

        {/* 2. Success State */}
        {isDone && exportedBlob && (
          <div className="space-y-5">
            <div className="flex items-center gap-3 bg-indigo-500/10 border border-indigo-500/30 rounded-2xl p-4">
              <CheckCircle2 className="w-6 h-6 text-indigo-400 shrink-0" />
              <div>
                <h4 className="text-sm font-bold text-white">Render Completed!</h4>
                <p className="text-xs text-zinc-300 mt-0.5">
                  {(exportedBlob.size / (1024 * 1024)).toFixed(2)} MB • {project.videoRatio} Reel format
                </p>
              </div>
            </div>

            {/* Video Preview */}
            <div className="relative rounded-2xl overflow-hidden bg-black aspect-video max-h-56 border border-zinc-800 flex items-center justify-center shadow-inner">
              <video
                src={URL.createObjectURL(exportedBlob)}
                controls
                className="w-full h-full object-contain"
                autoPlay
                loop
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm font-semibold transition-colors cursor-pointer"
              >
                Back to Editor
              </button>

              <button
                id="download-final-mp4-btn"
                type="button"
                onClick={handleDownload}
                className="flex-[2] py-3 px-4 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20 active:scale-95 transition-all cursor-pointer"
              >
                <Download className="w-5 h-5 stroke-[2.5]" />
                <span>Download MP4</span>
              </button>
            </div>
          </div>
        )}

        {/* 3. Error State */}
        {isError && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 bg-red-500/10 border border-red-500/30 rounded-2xl p-4">
              <AlertCircle className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-bold text-red-300">Export Error</h4>
                <p className="text-xs text-red-200/80 mt-1">
                  {progress.error || 'An unexpected error occurred while rendering the video.'}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={onRetry}
                className="px-5 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Try Again</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
