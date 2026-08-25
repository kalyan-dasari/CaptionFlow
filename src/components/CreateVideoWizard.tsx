import React, { useState, useRef, useEffect } from 'react';
import { BackgroundConfig, CaptionSegment, Project, VideoRatio } from '../types';
import { CAPTION_PRESETS } from '../utils/presets';
import { PresetCard } from './PresetCard';
import { AudioWaveform } from './AudioWaveform';
import {
  parseSrt,
  SAMPLE_TANGLISH_SRT,
  createSampleAudioBlob,
  formatDisplayTime,
  getAudioDuration,
} from '../utils/srtParser';
import {
  Music,
  FileText,
  Palette,
  Smartphone,
  Tv,
  ArrowRight,
  Upload,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Check,
  Play,
  RotateCcw,
} from 'lucide-react';

interface CreateVideoWizardProps {
  onCreateProject: (project: Project, audioBlob: Blob) => void;
  onCancel: () => void;
}

export const CreateVideoWizard: React.FC<CreateVideoWizardProps> = ({
  onCreateProject,
  onCancel,
}) => {
  // Step form state
  const [projectName, setProjectName] = useState('My Reel');
  
  // Audio state
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioDuration, setAudioDuration] = useState<number>(0);
  const [audioUrl, setAudioUrl] = useState<string>('');
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [isDraggingAudio, setIsDraggingAudio] = useState(false);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // SRT state
  const [srtFile, setSrtFile] = useState<File | null>(null);
  const [srtText, setSrtText] = useState<string>('');
  const [captions, setCaptions] = useState<CaptionSegment[]>([]);
  const [srtError, setSrtError] = useState<string | null>(null);
  const [isDraggingSrt, setIsDraggingSrt] = useState(false);

  // Options
  const [background, setBackground] = useState<BackgroundConfig>({ type: 'color', value: 'black' });
  const [videoRatio, setVideoRatio] = useState<VideoRatio>('9:16');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('bold-pop');

  // Prevent browser from reloading if user drops file anywhere in window
  useEffect(() => {
    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };
    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('drop', handleDrop);
    return () => {
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('drop', handleDrop);
    };
  }, []);

  // Audio Upload Handling
  const handleAudioUpload = async (file: File) => {
    setAudioError(null);
    const validTypes = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/m4a', 'audio/aac', 'audio/x-m4a', 'audio/mp4', 'audio/ogg', 'audio/webm'];
    const ext = file.name.split('.').pop()?.toLowerCase();

    if (!validTypes.includes(file.type) && !['mp3', 'wav', 'm4a', 'aac', 'ogg', 'm4p'].includes(ext || '')) {
      // If user dropped an SRT into audio dropzone, handle it smartly!
      if (ext === 'srt') {
        handleSrtUpload(file);
        return;
      }
      setAudioError('Please upload a valid audio file (MP3, WAV, M4A, AAC)');
      return;
    }

    try {
      const url = URL.createObjectURL(file);
      setAudioUrl(url);
      setAudioFile(file);
      setAudioBlob(file);

      // Auto-suggest project name from filename if default
      if (projectName === 'My Reel' || !projectName.trim()) {
        const cleanName = file.name
          .replace(/\.[^/.]+$/, '')
          .replace(/[-_]/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase());
        setProjectName(cleanName || 'My Reel');
      }

      // Extract accurate duration using robust AudioContext + metadata fallback
      const duration = await getAudioDuration(file);
      setAudioDuration(duration);
    } catch {
      setAudioError('Failed to process audio file');
    }
  };

  // SRT Upload Handling
  const handleSrtUpload = async (file: File) => {
    setSrtError(null);
    const ext = file.name.split('.').pop()?.toLowerCase();
    
    // If user dropped an audio file into SRT dropzone, handle it smartly!
    if (['mp3', 'wav', 'm4a', 'aac', 'ogg'].includes(ext || '')) {
      handleAudioUpload(file);
      return;
    }

    if (ext !== 'srt' && !file.type.includes('text') && !file.name.toLowerCase().endsWith('.srt')) {
      setSrtError('Please upload a .srt subtitle file');
      return;
    }

    try {
      const text = await file.text();
      const parsed = parseSrt(text);
      if (parsed.length === 0) {
        setSrtError('No valid caption timestamps found in this SRT file.');
        return;
      }
      setSrtFile(file);
      setSrtText(text);
      setCaptions(parsed);

      // If audio duration is not set yet, estimate from last caption
      if (audioDuration === 0) {
        const lastCap = parsed[parsed.length - 1];
        if (lastCap) {
          setAudioDuration(lastCap.endTime + 1);
        }
      }
    } catch {
      setSrtError('Failed to read SRT file. Please check encoding (UTF-8 recommended).');
    }
  };

  // 1-Click Load Tanglish Sample
  const handleLoadSample = async () => {
    try {
      const sample = await createSampleAudioBlob();
      setAudioBlob(sample.blob);
      setAudioDuration(sample.duration);
      const url = URL.createObjectURL(sample.blob);
      setAudioUrl(url);
      setAudioFile(new File([sample.blob], 'btech-reality.wav', { type: 'audio/wav' }));
      setProjectName('BTech Reality');

      const parsed = parseSrt(SAMPLE_TANGLISH_SRT);
      setCaptions(parsed);
      setSrtText(SAMPLE_TANGLISH_SRT);
      setSrtFile(new File([SAMPLE_TANGLISH_SRT], 'btech_captions.srt', { type: 'text/plain' }));
      setSelectedPresetId('bold-pop');
    } catch (e) {
      console.error(e);
    }
  };

  const handleTogglePlayAudio = () => {
    if (!audioPlayerRef.current) return;
    if (isPlayingAudio) {
      audioPlayerRef.current.pause();
      setIsPlayingAudio(false);
    } else {
      audioPlayerRef.current.play();
      setIsPlayingAudio(true);
    }
  };

  const handleAudioTimeUpdate = () => {
    if (audioPlayerRef.current) {
      setAudioCurrentTime(audioPlayerRef.current.currentTime);
    }
  };

  const handleAudioEnded = () => {
    setIsPlayingAudio(false);
    setAudioCurrentTime(0);
  };

  const handleSeekAudio = (time: number) => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.currentTime = time;
      setAudioCurrentTime(time);
    }
  };

  const isReadyToCreate = audioBlob && captions.length > 0;

  const handleCreate = () => {
    if (!audioBlob) {
      setAudioError('Please upload an audio file');
      return;
    }
    if (captions.length === 0) {
      setSrtError('Please upload an SRT file');
      return;
    }

    const newProject: Project = {
      id: `proj-${Date.now()}`,
      name: projectName.trim() || 'My Reel',
      audioFileName: audioFile?.name || 'audio.mp3',
      audioDuration: audioDuration > 0 ? audioDuration : (captions[captions.length - 1]?.endTime || 15),
      background,
      videoRatio,
      captions,
      selectedPresetId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      renderStatus: 'draft',
    };

    onCreateProject(newProject, audioBlob);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      {/* Hidden audio player for preview */}
      {audioUrl && (
        <audio
          ref={audioPlayerRef}
          src={audioUrl}
          onTimeUpdate={handleAudioTimeUpdate}
          onEnded={handleAudioEnded}
        />
      )}

      {/* Header & Quick Sample Trigger */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-zinc-800">
        <div>
          <span className="text-[10px] uppercase tracking-widest text-indigo-400 font-bold">
            Creator Studio
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            Create your next Reel
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Upload your voiceover & SRT captions, select a trending style, and generate your video.
          </p>
        </div>

        <button
          id="wizard-try-sample-btn"
          type="button"
          onClick={handleLoadSample}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 text-xs font-semibold transition-all shadow-sm self-start md:self-auto cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Load Tanglish Demo (1-Click)</span>
        </button>
      </div>

      {/* Creation Step Flow Bento Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Step 1: Upload Audio */}
        <div className="bg-zinc-900/40 border border-zinc-800 rounded-[32px] p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xs">
                1
              </div>
              <h3 className="font-bold text-white text-base">Upload Audio</h3>
            </div>
            {audioBlob && (
              <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                <CheckCircle2 className="w-3.5 h-3.5" /> Audio Ready
              </span>
            )}
          </div>

          {!audioBlob ? (
            <div
              id="audio-dropzone"
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDraggingAudio(true);
              }}
              onDragEnter={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDraggingAudio(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDraggingAudio(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDraggingAudio(false);
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                  handleAudioUpload(e.dataTransfer.files[0]);
                }
              }}
              className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-6 transition-all group ${
                isDraggingAudio
                  ? 'border-indigo-500 bg-indigo-500/15 ring-4 ring-indigo-500/20 scale-[1.01]'
                  : 'border-zinc-800 hover:border-indigo-500/60 bg-zinc-950/40 hover:bg-zinc-950'
              }`}
            >
              <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 transition-colors ${
                isDraggingAudio ? 'bg-indigo-500/30 text-indigo-300' : 'bg-zinc-900 group-hover:bg-indigo-500/10 text-zinc-400 group-hover:text-indigo-400'
              }`}>
                <Music className="w-6 h-6" />
              </div>
              <span className="text-sm font-bold text-zinc-200">
                {isDraggingAudio ? 'Drop audio file here now' : 'Drop your audio file here'}
              </span>
              <span className="text-xs text-zinc-500 mt-1">MP3, WAV, M4A, AAC, OGG</span>
              <label className="mt-3 px-3.5 py-1.5 bg-zinc-800 group-hover:bg-indigo-500 text-zinc-300 group-hover:text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer active:scale-95">
                Browse Files
                <input
                  type="file"
                  accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg"
                  onChange={(e) => e.target.files?.[0] && handleAudioUpload(e.target.files[0])}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between bg-zinc-950/70 p-3 rounded-2xl border border-zinc-800">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                    <Music className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">
                      {audioFile?.name || 'audio.mp3'}
                    </p>
                    <p className="text-[11px] font-mono text-zinc-400">
                      Duration: {formatDisplayTime(audioDuration)}
                    </p>
                  </div>
                </div>

                <label className="text-xs font-bold text-indigo-400 hover:text-indigo-300 cursor-pointer px-2.5 py-1 rounded-xl bg-zinc-900 border border-zinc-700 active:scale-95 transition-transform">
                  Replace
                  <input
                    type="file"
                    accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg"
                    onChange={(e) => e.target.files?.[0] && handleAudioUpload(e.target.files[0])}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Audio Waveform Player */}
              <AudioWaveform
                audioBlob={audioBlob}
                audioUrl={audioUrl}
                currentTime={audioCurrentTime}
                duration={audioDuration}
                isPlaying={isPlayingAudio}
                onPlayPause={handleTogglePlayAudio}
                onSeek={handleSeekAudio}
              />
            </div>
          )}

          {audioError && (
            <p className="text-xs text-red-400 flex items-center gap-1.5 bg-red-500/10 p-2.5 rounded-xl border border-red-500/20">
              <AlertCircle className="w-4 h-4 shrink-0" /> {audioError}
            </p>
          )}
        </div>

        {/* Step 2: Upload SRT */}
        <div className="bg-zinc-900/40 border border-zinc-800 rounded-[32px] p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xs">
                2
              </div>
              <h3 className="font-bold text-white text-base">Upload SRT Captions</h3>
            </div>
            {captions.length > 0 && (
              <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                <CheckCircle2 className="w-3.5 h-3.5" /> {captions.length} Captions
              </span>
            )}
          </div>

          {captions.length === 0 ? (
            <div
              id="srt-dropzone"
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDraggingSrt(true);
              }}
              onDragEnter={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDraggingSrt(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDraggingSrt(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDraggingSrt(false);
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                  handleSrtUpload(e.dataTransfer.files[0]);
                }
              }}
              className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-6 transition-all group ${
                isDraggingSrt
                  ? 'border-indigo-500 bg-indigo-500/15 ring-4 ring-indigo-500/20 scale-[1.01]'
                  : 'border-zinc-800 hover:border-indigo-500/60 bg-zinc-950/40 hover:bg-zinc-950'
              }`}
            >
              <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 transition-colors ${
                isDraggingSrt ? 'bg-indigo-500/30 text-indigo-300' : 'bg-zinc-900 group-hover:bg-indigo-500/10 text-zinc-400 group-hover:text-indigo-400'
              }`}>
                <FileText className="w-6 h-6" />
              </div>
              <span className="text-sm font-bold text-zinc-200">
                {isDraggingSrt ? 'Drop SRT file here now' : 'Drop your .SRT file here'}
              </span>
              <span className="text-xs text-zinc-500 mt-1">Supports Telugu, Hindi, Tanglish Unicode</span>
              <label className="mt-3 px-3.5 py-1.5 bg-zinc-800 group-hover:bg-indigo-500 text-zinc-300 group-hover:text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer active:scale-95">
                Upload SRT
                <input
                  type="file"
                  accept=".srt,text/plain"
                  onChange={(e) => e.target.files?.[0] && handleSrtUpload(e.target.files[0])}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between bg-zinc-950/70 p-3 rounded-2xl border border-zinc-800">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">
                      {srtFile?.name || 'captions.srt'}
                    </p>
                    <p className="text-[11px] font-mono text-zinc-400">
                      {captions.length} segments • {formatDisplayTime(captions[captions.length - 1]?.endTime || 0)} duration
                    </p>
                  </div>
                </div>

                <label className="text-xs font-bold text-indigo-400 hover:text-indigo-300 cursor-pointer px-2.5 py-1 rounded-xl bg-zinc-900 border border-zinc-700 active:scale-95 transition-transform">
                  Replace
                  <input
                    type="file"
                    accept=".srt,text/plain"
                    onChange={(e) => e.target.files?.[0] && handleSrtUpload(e.target.files[0])}
                    className="hidden"
                  />
                </label>
              </div>

              {/* First 3 captions preview */}
              <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-3 text-xs space-y-1.5 max-h-28 overflow-y-auto">
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block mb-1">
                  Preview Imported Captions
                </span>
                {captions.slice(0, 3).map((c, i) => (
                  <div key={c.id} className="flex gap-2 text-zinc-300 font-sans">
                    <span className="font-mono text-zinc-500">#{i + 1}</span>
                    <span className="truncate">{c.text}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {srtError && (
            <p className="text-xs text-red-400 flex items-center gap-1.5 bg-red-500/10 p-2.5 rounded-xl border border-red-500/20">
              <AlertCircle className="w-4 h-4 shrink-0" /> {srtError}
            </p>
          )}
        </div>
      </div>

      {/* Step 3: Video Ratio & Background Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Video Ratio */}
        <div className="bg-zinc-900/40 border border-zinc-800 rounded-[32px] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xs">
              3
            </div>
            <h3 className="font-bold text-white text-base">Video Format</h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              id="wizard-ratio-916"
              onClick={() => setVideoRatio('9:16')}
              className={`flex flex-col items-center justify-center p-4 rounded-2xl border transition-all cursor-pointer ${
                videoRatio === '9:16'
                  ? 'border-indigo-500 bg-indigo-500/10 ring-2 ring-indigo-500/30'
                  : 'border-zinc-800 bg-zinc-950/60 hover:border-zinc-700'
              }`}
            >
              <div className="w-8 h-12 rounded-md border-2 border-indigo-500/80 bg-zinc-950 flex items-center justify-center mb-2 shadow-sm">
                <Smartphone className="w-4 h-4 text-indigo-400" />
              </div>
              <span className="text-xs font-bold text-white">9:16 Portrait</span>
              <span className="text-[10px] text-indigo-400 font-semibold mt-0.5">
                Reels & Shorts
              </span>
            </button>

            <button
              type="button"
              id="wizard-ratio-169"
              onClick={() => setVideoRatio('16:9')}
              className={`flex flex-col items-center justify-center p-4 rounded-2xl border transition-all cursor-pointer ${
                videoRatio === '16:9'
                  ? 'border-indigo-500 bg-indigo-500/10 ring-2 ring-indigo-500/30'
                  : 'border-zinc-800 bg-zinc-950/60 hover:border-zinc-700'
              }`}
            >
              <div className="w-12 h-8 rounded-md border-2 border-zinc-600 bg-zinc-950 flex items-center justify-center mb-2 shadow-sm">
                <Tv className="w-4 h-4 text-zinc-300" />
              </div>
              <span className="text-xs font-bold text-white">16:9 Landscape</span>
              <span className="text-[10px] text-zinc-400 font-semibold mt-0.5">
                YouTube Desktop
              </span>
            </button>
          </div>
        </div>

        {/* Background Color */}
        <div className="bg-zinc-900/40 border border-zinc-800 rounded-[32px] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xs">
              4
            </div>
            <h3 className="font-bold text-white text-base">Background</h3>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => setBackground({ type: 'color', value: 'black' })}
              className={`flex flex-col items-center justify-center p-3 rounded-2xl border bg-black transition-all cursor-pointer ${
                background.value === 'black'
                  ? 'border-indigo-500 ring-2 ring-indigo-500/40 text-indigo-400'
                  : 'border-zinc-800 text-zinc-400 hover:border-zinc-700'
              }`}
            >
              <div className="w-5 h-5 rounded-full bg-zinc-950 border border-zinc-700 mb-1.5 flex items-center justify-center">
                {background.value === 'black' && <Check className="w-3 h-3 text-indigo-400" />}
              </div>
              <span className="text-xs font-bold text-zinc-100">Black</span>
            </button>

            <button
              type="button"
              onClick={() => setBackground({ type: 'color', value: 'white' })}
              className={`flex flex-col items-center justify-center p-3 rounded-2xl border bg-white transition-all cursor-pointer ${
                background.value === 'white'
                  ? 'border-indigo-500 ring-2 ring-indigo-500/40 text-indigo-600'
                  : 'border-zinc-300 text-zinc-600 hover:border-zinc-400'
              }`}
            >
              <div className="w-5 h-5 rounded-full bg-white border border-zinc-300 mb-1.5 flex items-center justify-center shadow-inner">
                {background.value === 'white' && <Check className="w-3 h-3 text-zinc-950" />}
              </div>
              <span className="text-xs font-bold text-zinc-900">White</span>
            </button>

            <button
              type="button"
              onClick={() => setBackground({ type: 'color', value: 'custom', customColor: background.customColor || '#18181B' })}
              className={`flex flex-col items-center justify-center p-3 rounded-2xl border bg-zinc-850 transition-all cursor-pointer ${
                background.value === 'custom'
                  ? 'border-indigo-500 ring-2 ring-indigo-500/40 text-indigo-400'
                  : 'border-zinc-700 text-zinc-400 hover:border-zinc-600'
              }`}
            >
              <div
                className="w-5 h-5 rounded-full border border-zinc-500 mb-1.5 flex items-center justify-center"
                style={{ backgroundColor: background.customColor || '#18181B' }}
              >
                {background.value === 'custom' && <Check className="w-3 h-3 text-white" />}
              </div>
              <span className="text-xs font-bold text-zinc-100">Custom</span>
            </button>
          </div>
        </div>
      </div>

      {/* Step 4: Caption Preset Selection Grid */}
      <div className="bg-zinc-900/40 border border-zinc-800 rounded-[32px] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xs">
              5
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Choose Trending Caption Style</h3>
              <p className="text-xs text-zinc-400">
                Interactive real-time animated previews for Reels and Tanglish punchlines
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
          {CAPTION_PRESETS.map((preset) => (
            <PresetCard
              key={preset.id}
              preset={preset}
              isSelected={selectedPresetId === preset.id}
              onSelect={setSelectedPresetId}
            />
          ))}
        </div>
      </div>

      {/* Bottom Sticky Action Bar */}
      <div className="sticky bottom-4 z-30 bg-zinc-900/95 border border-zinc-800 rounded-2xl p-4 shadow-2xl backdrop-blur-md flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <div>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Project Name..."
              className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-1.5 text-xs text-zinc-200 font-semibold focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <button
          id="wizard-continue-btn"
          type="button"
          disabled={!isReadyToCreate}
          onClick={handleCreate}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all shadow-lg ${
            isReadyToCreate
              ? 'bg-indigo-500 hover:bg-indigo-600 text-white shadow-indigo-500/25 active:scale-95 cursor-pointer'
              : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
          }`}
        >
          <span>Open in Video Editor</span>
          <ArrowRight className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
};
