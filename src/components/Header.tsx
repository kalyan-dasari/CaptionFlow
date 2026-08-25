import React, { useState } from 'react';
import {
  Film,
  Plus,
  HelpCircle,
  FolderKanban,
  Sparkles,
  Command,
  Check,
} from 'lucide-react';

interface HeaderProps {
  currentView: 'dashboard' | 'create' | 'editor';
  onNavigate: (view: 'dashboard' | 'create') => void;
  onTryDemo: () => void;
  projectName?: string;
  autoSaveStatus?: 'saved' | 'saving' | 'error';
  onOpenExport?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onNavigate,
  onTryDemo,
  projectName,
  autoSaveStatus,
  onOpenExport,
}) => {
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  return (
    <>
      <header className="h-16 bg-[#09090B]/90 border-b border-zinc-800/80 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-40 backdrop-blur-xl">
        {/* Brand Logo */}
        <div className="flex items-center gap-6">
          <div
            id="brand-logo-btn"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-xl bg-indigo-500 flex items-center justify-center text-white font-bold shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform">
              <Film className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-base tracking-tight text-white">
                CaptionFlow
              </span>
              <span className="px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                Bento Studio
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-1.5">
            <button
              id="nav-projects-btn"
              type="button"
              onClick={() => onNavigate('dashboard')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                currentView === 'dashboard'
                  ? 'bg-zinc-900 text-white border border-zinc-700/80 shadow-sm'
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-900/60'
              }`}
            >
              <div
                className={`w-1.5 h-1.5 rounded-full ${
                  currentView === 'dashboard' ? 'bg-indigo-400' : 'bg-transparent border border-zinc-600'
                }`}
              />
              <FolderKanban className="w-3.5 h-3.5" />
              <span>Workspace</span>
            </button>

            <button
              id="nav-try-sample-btn"
              type="button"
              onClick={onTryDemo}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium text-zinc-400 hover:text-indigo-300 hover:bg-zinc-900/60 transition-all cursor-pointer"
            >
              <div className="w-1.5 h-1.5 rounded-full bg-transparent border border-zinc-600" />
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>Tanglish Demo</span>
            </button>
          </nav>
        </div>

        {/* Center: Project Context in Editor View */}
        {currentView === 'editor' && projectName && (
          <div className="hidden lg:flex items-center gap-3 bg-zinc-900/50 border border-zinc-800 px-3.5 py-1 rounded-full">
            <span className="text-xs font-semibold text-white max-w-xs truncate">
              {projectName}
            </span>
            {autoSaveStatus && (
              <span
                className={`text-[10px] font-medium flex items-center gap-1 px-2 py-0.5 rounded-full border ${
                  autoSaveStatus === 'saving'
                    ? 'text-indigo-300 border-indigo-500/30 bg-indigo-500/10 animate-pulse'
                    : 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
                }`}
              >
                <Check className="w-3 h-3" />
                {autoSaveStatus === 'saving' ? 'Saving...' : 'Synced'}
              </span>
            )}
          </div>
        )}

        {/* Right Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            id="header-help-btn"
            type="button"
            onClick={() => setIsHelpOpen(true)}
            className="p-2 rounded-xl bg-zinc-900/60 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 transition-colors"
            title="Shortcuts & Tips"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {currentView === 'editor' && onOpenExport ? (
            <button
              id="header-export-video-btn"
              type="button"
              onClick={onOpenExport}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-semibold text-xs shadow-lg shadow-indigo-500/25 active:scale-95 transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Export MP4</span>
            </button>
          ) : (
            <button
              id="header-create-video-btn"
              type="button"
              onClick={() => onNavigate('create')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-semibold text-xs shadow-lg shadow-indigo-500/25 active:scale-95 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>New Video</span>
            </button>
          )}
        </div>
      </header>

      {/* Help & Shortcuts Modal */}
      {isHelpOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] p-8 w-full max-w-lg shadow-2xl space-y-6 relative overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
                  <Command className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white tracking-tight">CaptionFlow Studio</h3>
                  <p className="text-[11px] text-zinc-500">Fast shortcuts & creator capabilities</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsHelpOpen(false)}
                className="w-8 h-8 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs text-zinc-300">
              <div>
                <h4 className="font-bold text-indigo-400 mb-2 uppercase tracking-widest text-[10px]">
                  Keyboard Shortcuts
                </h4>
                <div className="grid grid-cols-2 gap-2 font-mono">
                  <div className="flex items-center justify-between bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-800">
                    <span className="text-zinc-400">Play / Pause</span>
                    <kbd className="px-2 py-0.5 bg-zinc-800 rounded-md text-white text-[11px] font-bold">Space</kbd>
                  </div>
                  <div className="flex items-center justify-between bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-800">
                    <span className="text-zinc-400">Seek ±1 sec</span>
                    <kbd className="px-2 py-0.5 bg-zinc-800 rounded-md text-white text-[11px] font-bold">← / →</kbd>
                  </div>
                  <div className="flex items-center justify-between bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-800">
                    <span className="text-zinc-400">Save Project</span>
                    <kbd className="px-2 py-0.5 bg-zinc-800 rounded-md text-white text-[11px] font-bold">⌘ / Ctrl + S</kbd>
                  </div>
                  <div className="flex items-center justify-between bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-800">
                    <span className="text-zinc-400">Delete Caption</span>
                    <kbd className="px-2 py-0.5 bg-zinc-800 rounded-md text-white text-[11px] font-bold">Delete</kbd>
                  </div>
                </div>
              </div>

              <div className="bg-zinc-950/50 rounded-2xl p-3.5 border border-zinc-800">
                <h4 className="font-bold text-indigo-400 mb-1 uppercase tracking-widest text-[10px]">
                  Indian Language & Tanglish Support
                </h4>
                <p className="leading-relaxed text-zinc-400 text-[11px]">
                  CaptionFlow natively renders Telugu (<span className="text-zinc-200">తెలుగు</span>), Tanglish, Hindi (<span className="text-zinc-200">हिन्दी</span>), and Hinglish SRT captions with zero character corruption.
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setIsHelpOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold shadow-lg shadow-indigo-500/20"
              >
                Got It
              </button>
            </div>

            {/* Ambient subtle glow */}
            <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-indigo-500/10 blur-[60px] rounded-full pointer-events-none" />
          </div>
        </div>
      )}
    </>
  );
};

