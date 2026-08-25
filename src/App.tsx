/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { BackgroundConfig, CaptionSegment, Project, VideoRatio } from './types';
import { getAllProjects, saveProject, getProjectAudioBlob, deleteProject } from './utils/storage';
import { SAMPLE_TANGLISH_SRT, createSampleAudioBlob, parseSrt } from './utils/srtParser';
import { exportVideo, ExportProgress } from './utils/videoExporter';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { CreateVideoWizard } from './components/CreateVideoWizard';
import { VideoPlayerPreview } from './components/VideoPlayerPreview';
import { CaptionEditorList } from './components/CaptionEditorList';
import { InspectorPanel } from './components/InspectorPanel';
import { ExportModal } from './components/ExportModal';
import { FileText, Sparkles } from 'lucide-react';

export default function App() {
  // Views: 'dashboard' | 'create' | 'editor'
  const [currentView, setCurrentView] = useState<'dashboard' | 'create' | 'editor'>('dashboard');
  const [editorSidebarTab, setEditorSidebarTab] = useState<'captions' | 'styles'>('captions');

  // Projects store
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [currentAudioBlob, setCurrentAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string>('');

  // Audio Playback Sync
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Auto-Save Status
  const [autoSaveStatus, setAutoSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Export Modal & Progress
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress>({
    percentage: 0,
    stage: 'preparing',
    statusText: 'Preparing video export...',
  });
  const [exportedBlob, setExportedBlob] = useState<Blob | null>(null);

  // Initial Load from Storage & Global Drag-and-Drop safety
  useEffect(() => {
    async function loadData() {
      const stored = await getAllProjects();
      setProjects(stored);
    }
    loadData();

    // Prevent browser from reloading/navigating away if a user drops a file anywhere in the window
    const preventWindowFileDrop = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('dragover', preventWindowFileDrop);
    window.addEventListener('drop', preventWindowFileDrop);

    return () => {
      window.removeEventListener('dragover', preventWindowFileDrop);
      window.removeEventListener('drop', preventWindowFileDrop);
    };
  }, []);

  // Sync audio element time to state via high-frequency requestAnimationFrame
  const syncPlaybackLoop = useCallback(() => {
    if (audioRef.current && !audioRef.current.paused) {
      setCurrentTime(audioRef.current.currentTime);
      animationFrameRef.current = requestAnimationFrame(syncPlaybackLoop);
    }
  }, []);

  useEffect(() => {
    if (isPlaying) {
      animationFrameRef.current = requestAnimationFrame(syncPlaybackLoop);
    } else if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [isPlaying, syncPlaybackLoop]);

  // Audio Event Handlers
  const handlePlayPause = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  const handleSeek = (time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
    }
  };

  // Debounced Auto-Save
  const triggerAutoSave = (updatedProject: Project) => {
    setAutoSaveStatus('saving');
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(async () => {
      try {
        await saveProject(updatedProject, currentAudioBlob || undefined);
        setAutoSaveStatus('saved');
        // Update in project list
        setProjects((prev) =>
          prev.map((p) => (p.id === updatedProject.id ? updatedProject : p))
        );
      } catch {
        setAutoSaveStatus('error');
      }
    }, 700);
  };

  // Project Modifiers
  const handleCaptionsChange = (newCaptions: CaptionSegment[]) => {
    if (!currentProject) return;
    const updated = { ...currentProject, captions: newCaptions };
    setCurrentProject(updated);
    triggerAutoSave(updated);
  };

  const handlePresetChange = (presetId: string) => {
    if (!currentProject) return;
    const updated = { ...currentProject, selectedPresetId: presetId };
    setCurrentProject(updated);
    triggerAutoSave(updated);
  };

  const handleBackgroundChange = (bg: BackgroundConfig) => {
    if (!currentProject) return;
    const updated = { ...currentProject, background: bg };
    setCurrentProject(updated);
    triggerAutoSave(updated);
  };

  const handleRatioChange = (ratio: VideoRatio) => {
    if (!currentProject) return;
    const updated = { ...currentProject, videoRatio: ratio };
    setCurrentProject(updated);
    triggerAutoSave(updated);
  };

  const handleFontSizeChange = (mod: number) => {
    if (!currentProject) return;
    const updated = { ...currentProject, customFontSizeModifier: mod };
    setCurrentProject(updated);
    triggerAutoSave(updated);
  };

  const handleVerticalPositionChange = (mod: number) => {
    if (!currentProject) return;
    const updated = { ...currentProject, customVerticalPositionModifier: mod };
    setCurrentProject(updated);
    triggerAutoSave(updated);
  };

  // Open / Create Project
  const handleOpenProject = async (projectId: string) => {
    const proj = projects.find((p) => p.id === projectId);
    if (!proj) return;

    let blob = await getProjectAudioBlob(projectId);
    if (!blob) {
      // Create sample fallback audio if missing
      const sample = await createSampleAudioBlob();
      blob = sample.blob;
    }

    setCurrentProject(proj);
    setCurrentAudioBlob(blob);
    const url = URL.createObjectURL(blob);
    setAudioUrl(url);
    setCurrentTime(0);
    setIsPlaying(false);
    setCurrentView('editor');
  };

  const handleCreateProject = async (project: Project, audioBlob: Blob) => {
    await saveProject(project, audioBlob);
    setProjects((prev) => [project, ...prev]);
    setCurrentProject(project);
    setCurrentAudioBlob(audioBlob);
    const url = URL.createObjectURL(audioBlob);
    setAudioUrl(url);
    setCurrentTime(0);
    setIsPlaying(false);
    setCurrentView('editor');
  };

  const handleDeleteProject = async (projectId: string) => {
    await deleteProject(projectId);
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    if (currentProject?.id === projectId) {
      setCurrentProject(null);
      setCurrentView('dashboard');
    }
  };

  const handleRenameProject = async (projectId: string, newName: string) => {
    const proj = projects.find((p) => p.id === projectId);
    if (!proj) return;
    const updated = { ...proj, name: newName };
    await saveProject(updated);
    setProjects((prev) => prev.map((p) => (p.id === projectId ? updated : p)));
    if (currentProject?.id === projectId) {
      setCurrentProject(updated);
    }
  };

  // 1-Click Tanglish Demo Reel
  const handleLoadTanglishDemo = async () => {
    const sample = await createSampleAudioBlob();
    const parsedCaptions = parseSrt(SAMPLE_TANGLISH_SRT);

    const demoProject: Project = {
      id: `proj-tanglish-${Date.now()}`,
      name: 'BTech Reality • Tanglish Reel',
      audioFileName: 'btech-reality.wav',
      audioDuration: sample.duration,
      background: { type: 'color', value: 'black' },
      videoRatio: '9:16',
      captions: parsedCaptions,
      selectedPresetId: 'bold-pop',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      renderStatus: 'draft',
    };

    await handleCreateProject(demoProject, sample.blob);
  };

  // Video Export Execution
  const handleStartExport = async () => {
    if (!currentProject || !currentAudioBlob) return;
    setIsExportOpen(true);
    setExportedBlob(null);

    try {
      const blob = await exportVideo(currentProject, currentAudioBlob, (prog) => {
        setExportProgress(prog);
      });
      setExportedBlob(blob);
    } catch (err: unknown) {
      console.error('Export failed:', err);
    }
  };

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Do not trigger if typing in an input or textarea
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        handlePlayPause();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleSeek(Math.max(0, currentTime - 1));
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleSeek(Math.min(currentProject?.audioDuration || 100, currentTime + 1));
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (currentProject) {
          saveProject(currentProject, currentAudioBlob || undefined);
          setAutoSaveStatus('saved');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentTime, currentProject, currentAudioBlob, isPlaying]);

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col font-sans selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* Hidden Audio Element for Playback Sync */}
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          onEnded={handleAudioEnded}
          preload="auto"
        />
      )}

      {/* Main Header */}
      <Header
        currentView={currentView}
        onNavigate={(view) => {
          if (view === 'dashboard') {
            if (audioRef.current) audioRef.current.pause();
            setIsPlaying(false);
          }
          setCurrentView(view);
        }}
        onTryDemo={handleLoadTanglishDemo}
        projectName={currentProject?.name}
        autoSaveStatus={autoSaveStatus}
        onOpenExport={handleStartExport}
      />

      {/* View Router */}
      <main className="flex-1 flex flex-col min-h-0">
        {/* 1. Dashboard View */}
        {currentView === 'dashboard' && (
          <Dashboard
            projects={projects}
            onOpenProject={handleOpenProject}
            onCreateNew={() => setCurrentView('create')}
            onTryDemo={handleLoadTanglishDemo}
            onDeleteProject={handleDeleteProject}
            onRenameProject={handleRenameProject}
          />
        )}

        {/* 2. Create Video Wizard View */}
        {currentView === 'create' && (
          <CreateVideoWizard
            onCreateProject={handleCreateProject}
            onCancel={() => setCurrentView('dashboard')}
          />
        )}

        {/* 3. Main Editor View */}
        {currentView === 'editor' && currentProject && (
          <div className="flex-1 flex flex-col md:flex-row min-h-0 h-[calc(100vh-4rem)] overflow-hidden">
            {/* Left Column: Side Panel (Captions / Inspector Switcher) */}
              <div className="w-full md:w-[380px] lg:w-[420px] xl:w-[460px] h-[45vh] md:h-full flex-shrink-0 flex flex-col border-b md:border-b-0 md:border-r border-zinc-800 bg-zinc-900/30 overflow-hidden">
                {/* Left Panel Tabs */}
                <div className="flex items-center p-1.5 bg-zinc-950/80 border-b border-zinc-800 gap-1 shrink-0">
                  <button
                    id="sidebar-tab-captions"
                    type="button"
                    onClick={() => setEditorSidebarTab('captions')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      editorSidebarTab === 'captions'
                        ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/20'
                        : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Captions ({currentProject.captions.length})</span>
                  </button>

                  <button
                    id="sidebar-tab-styles"
                    type="button"
                    onClick={() => setEditorSidebarTab('styles')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      editorSidebarTab === 'styles'
                        ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/20'
                        : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Styles & Canvas</span>
                  </button>
                </div>

                {/* Left Panel Content */}
                <div className="flex-1 min-h-0 overflow-hidden">
                  {editorSidebarTab === 'captions' ? (
                    <CaptionEditorList
                      captions={currentProject.captions}
                      currentTime={currentTime}
                      isPlaying={isPlaying}
                      onCaptionsChange={handleCaptionsChange}
                      onSeek={handleSeek}
                      audioDuration={currentProject.audioDuration}
                    />
                  ) : (
                    <InspectorPanel
                      selectedPresetId={currentProject.selectedPresetId}
                      onPresetChange={handlePresetChange}
                      background={currentProject.background}
                      onBackgroundChange={handleBackgroundChange}
                      videoRatio={currentProject.videoRatio}
                      onRatioChange={handleRatioChange}
                      fontSizeModifier={currentProject.customFontSizeModifier || 0}
                      onFontSizeChange={handleFontSizeChange}
                      verticalPositionModifier={currentProject.customVerticalPositionModifier || 0}
                      onVerticalPositionChange={handleVerticalPositionChange}
                    />
                  )}
                </div>
              </div>

              {/* Right Column: Video Player Preview (Side-by-side, prominent and visible) */}
              <div className="flex-1 h-[55vh] md:h-full flex flex-col items-center justify-center bg-[#09090B] overflow-y-auto min-w-0">
                <VideoPlayerPreview
                  project={currentProject}
                  audioBlob={currentAudioBlob}
                  currentTime={currentTime}
                  isPlaying={isPlaying}
                  onTimeUpdate={setCurrentTime}
                  onPlayPause={handlePlayPause}
                  onSeek={handleSeek}
                  audioRef={audioRef}
                />
              </div>
            </div>
        )}
      </main>

      {/* Video Export Modal */}
      {currentProject && (
        <ExportModal
          isOpen={isExportOpen}
          onClose={() => setIsExportOpen(false)}
          progress={exportProgress}
          exportedBlob={exportedBlob}
          project={currentProject}
          onRetry={handleStartExport}
        />
      )}
    </div>
  );
}
