import React, { useState } from 'react';
import { Project } from '../types';
import { getPresetById } from '../utils/presets';
import { formatDisplayTime } from '../utils/srtParser';
import {
  Plus,
  Sparkles,
  Film,
  Clock,
  Smartphone,
  Tv,
  Trash2,
  Edit2,
  Check,
  FolderOpen,
  ArrowRight,
  Zap,
  Layers,
  Languages,
} from 'lucide-react';

interface DashboardProps {
  projects: Project[];
  onOpenProject: (projectId: string) => void;
  onCreateNew: () => void;
  onTryDemo: () => void;
  onDeleteProject: (projectId: string) => void;
  onRenameProject: (projectId: string, newName: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  projects,
  onOpenProject,
  onCreateNew,
  onTryDemo,
  onDeleteProject,
  onRenameProject,
}) => {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');

  const handleStartRename = (p: Project, e: React.MouseEvent) => {
    e.stopPropagation();
    setRenamingId(p.id);
    setRenameText(p.name);
  };

  const handleSaveRename = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (renameText.trim()) {
      onRenameProject(id, renameText.trim());
    }
    setRenamingId(null);
  };

  const formatRelativeTime = (isoString: string) => {
    try {
      const diff = Date.now() - new Date(isoString).getTime();
      const mins = Math.floor(diff / 60000);
      if (mins < 1) return 'just now';
      if (mins < 60) return `${mins} min ago`;
      const hours = Math.floor(mins / 60);
      if (hours < 24) return `${hours} hr ago`;
      const days = Math.floor(hours / 24);
      return `${days}d ago`;
    } catch {
      return 'recently';
    }
  };

  const latestProject = projects[0];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Bento Grid Header / Stats Overview */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] uppercase tracking-widest text-indigo-400 font-bold">
            Creator Dashboard
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight mt-1">
            Short-Form Studio
          </h1>
          <p className="text-zinc-500 text-sm mt-1">
            Turn your voiceovers & SRT captions into viral Instagram Reels & YouTube Shorts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTryDemo}
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold rounded-xl border border-zinc-700 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Tanglish Demo</span>
          </button>
          <button
            id="hero-create-btn"
            type="button"
            onClick={onCreateNew}
            className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold rounded-xl shadow-lg shadow-indigo-500/25 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>New Video</span>
          </button>
        </div>
      </div>

      {/* Bento Grid Showcase */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Bento Tile 1: Primary Hero / Featured Project (col-span-2) */}
        <div className="col-span-1 md:col-span-2 bg-zinc-900/40 border border-zinc-800 rounded-[32px] p-8 flex flex-col justify-between relative overflow-hidden group hover:border-zinc-700 transition-all">
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-widest text-indigo-400 font-bold">
                {latestProject ? 'Current Project' : 'Quick Start'}
              </span>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[10px] text-zinc-400 font-mono">1080p Engine</span>
              </div>
            </div>

            <h2 className="text-3xl font-bold text-white mt-4 leading-tight tracking-tight">
              {latestProject ? latestProject.name : 'Viral Caption Generator'}
            </h2>

            <p className="text-xs text-zinc-400 mt-2 max-w-md leading-relaxed">
              {latestProject
                ? `Last modified ${formatRelativeTime(latestProject.updatedAt)} with ${latestProject.captions.length} synced captions.`
                : 'Upload your MP3/WAV voiceover and SRT captions file. Pick trending animated presets with zero Telugu or Tanglish text lag.'}
            </p>

            <div className="flex flex-wrap gap-2 mt-5">
              <span className="px-3 py-1 bg-zinc-800 text-zinc-300 text-[10px] rounded-full border border-zinc-700">
                9:16 Portrait Reel
              </span>
              <span className="px-3 py-1 bg-zinc-800 text-zinc-300 text-[10px] rounded-full border border-zinc-700">
                Telugu & Hindi Unicode
              </span>
              <span className="px-3 py-1 bg-zinc-800 text-zinc-300 text-[10px] rounded-full border border-zinc-700">
                11 Motion Presets
              </span>
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between mt-8 pt-4 border-t border-zinc-800/80">
            {latestProject ? (
              <button
                type="button"
                onClick={() => onOpenProject(latestProject.id)}
                className="flex items-center gap-2 text-xs font-bold text-indigo-400 hover:text-indigo-300 cursor-pointer"
              >
                <span>Resume in Editor</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onCreateNew}
                className="flex items-center gap-2 text-xs font-bold text-indigo-400 hover:text-indigo-300 cursor-pointer"
              >
                <span>Get Started Now</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </button>
            )}

            <div className="text-right">
              <p className="text-[10px] uppercase text-zinc-500 font-bold">Presets Ready</p>
              <p className="text-xl font-mono text-white font-bold">100%</p>
            </div>
          </div>

          {/* Ambient Glow */}
          <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-indigo-500/10 blur-[80px] rounded-full pointer-events-none" />
        </div>

        {/* Bento Tile 2: Quick Upload / New Video Action Tile */}
        <div
          id="bento-quick-upload"
          onClick={onCreateNew}
          className="col-span-1 bg-indigo-500 hover:bg-indigo-600 rounded-[32px] p-6 flex flex-col justify-center items-center text-center cursor-pointer transition-all shadow-xl shadow-indigo-500/20 group active:scale-[0.98]"
        >
          <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
            <Plus className="w-6 h-6 text-white stroke-[2.5]" />
          </div>
          <p className="text-white font-bold text-base">New Video</p>
          <p className="text-indigo-100 text-xs mt-1">Audio + SRT to Reel</p>
          <div className="mt-4 px-3 py-1 bg-white/10 rounded-full text-[10px] text-white font-medium">
            Fast 1-Click Export
          </div>
        </div>

        {/* Bento Tile 3: Total Projects Stat */}
        <div className="col-span-1 bg-zinc-900/40 border border-zinc-800 rounded-[32px] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Saved Projects</p>
              <FolderOpen className="w-4 h-4 text-zinc-500" />
            </div>
            <div className="flex items-end justify-between mt-2">
              <span className="text-4xl font-mono text-white font-bold">{projects.length}</span>
              <span className="text-emerald-400 text-xs font-bold mb-1">Local Store</span>
            </div>
          </div>

          <div className="mt-4">
            <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-500 rounded-full"
                style={{ width: `${Math.min(100, Math.max(20, projects.length * 20))}%` }}
              />
            </div>
            <p className="text-[10px] text-zinc-500 mt-2">Auto-synced in IndexedDB</p>
          </div>
        </div>

        {/* Bento Tile 4: Tanglish & Indian Languages Support Tile */}
        <div className="col-span-1 md:col-span-2 bg-zinc-900/40 border border-zinc-800 rounded-[32px] p-6 flex flex-col justify-between">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Languages className="w-4 h-4 text-indigo-400" />
              <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">
                Language & Font Engine
              </p>
            </div>
            <span
              onClick={onTryDemo}
              className="text-indigo-400 text-[11px] font-bold cursor-pointer hover:underline"
            >
              Try Tanglish Reel →
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 my-3">
            <div className="bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-800/80 text-center">
              <p className="text-xs font-bold text-white">తెలుగు</p>
              <p className="text-[9px] text-zinc-500">Telugu Script</p>
            </div>
            <div className="bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-800/80 text-center">
              <p className="text-xs font-bold text-white">Tanglish</p>
              <p className="text-[9px] text-zinc-500">Latin Translit</p>
            </div>
            <div className="bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-800/80 text-center">
              <p className="text-xs font-bold text-white">हिन्दी</p>
              <p className="text-[9px] text-zinc-500">Devanagari</p>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>High-DPI Canvas Rendering</span>
            <span className="text-emerald-400 font-mono text-[11px]">30 FPS Active</span>
          </div>
        </div>

        {/* Bento Tile 5: Motion Preset Features */}
        <div className="col-span-1 md:col-span-2 bg-zinc-900/40 border border-zinc-800 rounded-[32px] p-6 flex flex-col justify-between">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-400" />
              <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">
                Trending Motion Presets
              </p>
            </div>
            <span className="text-[10px] text-zinc-400 font-mono">11 Styles</span>
          </div>

          <div className="space-y-2 mt-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-white font-medium flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" /> Bold Pop & Punchline Box
              </span>
              <span className="text-zinc-500 text-[11px]">High Contrast</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-white font-medium flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Karaoke Flow & Marker Highlight
              </span>
              <span className="text-zinc-500 text-[11px]">Word-Level Glow</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Projects Bento Section */}
      <div className="space-y-4 pt-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-2 h-2 rounded-full bg-indigo-400" />
            <h2 className="text-lg font-bold text-white tracking-tight">Recent Projects</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-zinc-800 text-[11px] font-mono text-zinc-400 border border-zinc-700">
              {projects.length}
            </span>
          </div>

          {projects.length > 0 && (
            <button
              type="button"
              onClick={onCreateNew}
              className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> New Video
            </button>
          )}
        </div>

        {projects.length === 0 ? (
          /* Empty State Bento Tile */
          <div className="bg-zinc-900/40 border border-zinc-800 rounded-[32px] p-12 text-center flex flex-col items-center justify-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-zinc-800/80 flex items-center justify-center text-zinc-500">
              <Film className="w-8 h-8" />
            </div>
            <div className="max-w-md">
              <h3 className="text-base font-bold text-white">No projects yet</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Start by uploading your voiceover and captions, or test with our Tanglish sample reel in 1 click!
              </p>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onTryDemo}
                className="px-4 py-2.5 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 text-xs font-semibold transition-all cursor-pointer"
              >
                Load Tanglish Demo Reel
              </button>
              <button
                type="button"
                onClick={onCreateNew}
                className="px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold transition-all cursor-pointer"
              >
                + Create Video
              </button>
            </div>
          </div>
        ) : (
          /* Projects Bento Grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((project) => {
              const preset = getPresetById(project.selectedPresetId);
              const isRenaming = renamingId === project.id;

              return (
                <div
                  key={project.id}
                  id={`project-card-${project.id}`}
                  onClick={() => !isRenaming && onOpenProject(project.id)}
                  className="group relative bg-zinc-900/40 border border-zinc-800 hover:border-zinc-700 rounded-[28px] p-5 cursor-pointer transition-all duration-200 hover:shadow-xl hover:shadow-indigo-500/5 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    {/* Top Info Bar */}
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-zinc-800 text-zinc-300 border border-zinc-700">
                        {project.videoRatio === '9:16' ? (
                          <>
                            <Smartphone className="w-3 h-3 text-indigo-400" />
                            <span>9:16 Reel</span>
                          </>
                        ) : (
                          <>
                            <Tv className="w-3 h-3 text-zinc-400" />
                            <span>16:9 Landscape</span>
                          </>
                        )}
                      </span>

                      <div className="flex items-center gap-1 text-[11px] text-zinc-500 font-mono">
                        <Clock className="w-3 h-3" />
                        <span>{formatRelativeTime(project.updatedAt)}</span>
                      </div>
                    </div>

                    {/* Project Title */}
                    <div>
                      {isRenaming ? (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-2"
                        >
                          <input
                            type="text"
                            value={renameText}
                            onChange={(e) => setRenameText(e.target.value)}
                            className="bg-zinc-950 border border-indigo-500 rounded-lg px-2.5 py-1 text-sm text-white font-bold focus:outline-none w-full"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={(e) => handleSaveRename(project.id, e)}
                            className="p-1.5 bg-indigo-500 text-white rounded-lg cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between group/title">
                          <h3 className="text-base font-bold text-white group-hover:text-indigo-400 transition-colors truncate">
                            {project.name}
                          </h3>
                          <button
                            type="button"
                            onClick={(e) => handleStartRename(project, e)}
                            className="opacity-0 group-hover/title:opacity-100 p-1 text-zinc-400 hover:text-indigo-400 transition-opacity"
                            title="Rename"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}

                      <p className="text-xs text-zinc-400 mt-1 flex items-center gap-2 font-mono">
                        <span>{formatDisplayTime(project.audioDuration)}</span>
                        <span>•</span>
                        <span className="text-indigo-400 font-semibold">{preset.name}</span>
                        <span>•</span>
                        <span>{project.captions.length} captions</span>
                      </p>
                    </div>

                    {/* Sample Caption Snippet */}
                    <div className="bg-zinc-950/60 border border-zinc-800/80 rounded-2xl p-3 text-xs text-zinc-300 line-clamp-2 italic font-sans">
                      "{project.captions[0]?.text || 'No captions'}"
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="pt-4 mt-4 border-t border-zinc-800/80 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteProject(project.id);
                      }}
                      className="p-2 text-zinc-500 hover:text-red-400 hover:bg-zinc-800 rounded-xl transition-colors cursor-pointer"
                      title="Delete project"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <div className="flex items-center gap-1 text-xs font-semibold text-indigo-400 group-hover:translate-x-0.5 transition-transform">
                      <span>Open Project</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
