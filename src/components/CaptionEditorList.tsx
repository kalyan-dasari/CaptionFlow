import React, { useState, useRef, useEffect } from 'react';
import { CaptionSegment } from '../types';
import { formatDisplayTime, formatSecondsToSrtTimestamp, parseSrt } from '../utils/srtParser';
import {
  Plus,
  Trash2,
  Copy,
  Clock,
  Search,
  Check,
  AlertCircle,
  FileText,
  ChevronRight,
  Upload,
} from 'lucide-react';

interface CaptionEditorListProps {
  captions: CaptionSegment[];
  currentTime: number;
  isPlaying?: boolean;
  onCaptionsChange: (newCaptions: CaptionSegment[]) => void;
  onSeek: (time: number) => void;
  audioDuration: number;
}

export const CaptionEditorList: React.FC<CaptionEditorListProps> = ({
  captions,
  currentTime,
  isPlaying = false,
  onCaptionsChange,
  onSeek,
  audioDuration,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editStart, setEditStart] = useState(0);
  const [editEnd, setEditEnd] = useState(0);
  const [editError, setEditError] = useState<string | null>(null);
  const [isDraggingSrt, setIsDraggingSrt] = useState(false);

  // New Caption Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newText, setNewText] = useState('');
  const [newStart, setNewStart] = useState(0);
  const [newEnd, setNewEnd] = useState(2);
  const [addError, setAddError] = useState<string | null>(null);

  const activeItemRef = useRef<HTMLDivElement | null>(null);
  const listContainerRef = useRef<HTMLDivElement | null>(null);

  const handleImportSrt = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = parseSrt(text);
      if (parsed.length > 0) {
        onCaptionsChange(parsed);
      }
    } catch (e) {
      console.error('Failed to import SRT file:', e);
    }
  };

  // Find active caption index
  const activeCaption = captions.find(
    (cap) => currentTime >= cap.startTime && currentTime <= cap.endTime
  );

  // Smooth internal scroll ONLY when actively playing and not editing
  useEffect(() => {
    if (isPlaying && !editingId && activeItemRef.current && listContainerRef.current) {
      const container = listContainerRef.current;
      const element = activeItemRef.current;
      const elementTop = element.offsetTop;
      const elementHeight = element.offsetHeight;
      const containerTop = container.scrollTop;
      const containerHeight = container.clientHeight;

      if (elementTop < containerTop || elementTop + elementHeight > containerTop + containerHeight) {
        container.scrollTo({
          top: Math.max(0, elementTop - containerHeight / 2 + elementHeight / 2),
          behavior: 'smooth',
        });
      }
    }
  }, [activeCaption?.id, editingId, isPlaying]);

  const handleStartEdit = (cap: CaptionSegment) => {
    setEditingId(cap.id);
    setEditText(cap.text);
    setEditStart(cap.startTime);
    setEditEnd(cap.endTime);
    setEditError(null);
  };

  const handleSaveEdit = () => {
    if (!editingId) return;
    if (editStart < 0) {
      setEditError('Start time cannot be negative');
      return;
    }
    if (editEnd <= editStart) {
      setEditError('End time must be greater than start time');
      return;
    }
    if (!editText.trim()) {
      setEditError('Caption text cannot be empty');
      return;
    }

    const updated = captions.map((cap) =>
      cap.id === editingId
        ? { ...cap, text: editText.trim(), startTime: editStart, endTime: editEnd }
        : cap
    );

    // Re-sort by start time
    updated.sort((a, b) => a.startTime - b.startTime);
    onCaptionsChange(updated);
    setEditingId(null);
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = captions.filter((c) => c.id !== id);
    onCaptionsChange(updated);
    if (editingId === id) setEditingId(null);
  };

  const handleDuplicate = (cap: CaptionSegment, e: React.MouseEvent) => {
    e.stopPropagation();
    const duration = cap.endTime - cap.startTime;
    const newCap: CaptionSegment = {
      id: `cap-dup-${Date.now()}`,
      startTime: cap.endTime + 0.1,
      endTime: cap.endTime + 0.1 + duration,
      text: cap.text,
    };
    const updated = [...captions, newCap];
    updated.sort((a, b) => a.startTime - b.startTime);
    onCaptionsChange(updated);
  };

  const handleOpenAddModal = () => {
    // Default new caption around current playback time
    const start = Math.max(0, Math.round(currentTime * 10) / 10);
    const end = Math.min(audioDuration, start + 2.5);
    setNewStart(start);
    setNewEnd(end);
    setNewText('');
    setAddError(null);
    setIsAddModalOpen(true);
  };

  const handleAddCaption = () => {
    if (!newText.trim()) {
      setAddError('Please enter caption text');
      return;
    }
    if (newStart < 0) {
      setAddError('Start time cannot be negative');
      return;
    }
    if (newEnd <= newStart) {
      setAddError('End time must be greater than start time');
      return;
    }

    const newCap: CaptionSegment = {
      id: `cap-new-${Date.now()}`,
      startTime: newStart,
      endTime: newEnd,
      text: newText.trim(),
    };

    const updated = [...captions, newCap];
    updated.sort((a, b) => a.startTime - b.startTime);
    onCaptionsChange(updated);
    setIsAddModalOpen(false);
    onSeek(newStart);
  };

  const filteredCaptions = captions.filter((c) =>
    c.text.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-zinc-900/40 border-r border-zinc-800">
      {/* Panel Header */}
      <div className="p-3.5 border-b border-zinc-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-4 h-4 text-indigo-400 shrink-0" />
          <h3 className="text-sm font-bold text-white truncate">Captions</h3>
          <span className="px-2 py-0.5 text-xs font-mono rounded-full bg-zinc-800 text-zinc-300 shrink-0">
            {captions.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <label
            title="Import SRT File"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white font-semibold text-xs transition-all border border-zinc-700 cursor-pointer active:scale-95"
          >
            <Upload className="w-3 h-3 text-indigo-400" />
            <span className="hidden sm:inline">SRT</span>
            <input
              type="file"
              accept=".srt,text/plain"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleImportSrt(e.target.files[0]);
                }
              }}
              className="hidden"
            />
          </label>

          <button
            id="add-caption-btn"
            type="button"
            onClick={handleOpenAddModal}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xs transition-all shadow-md shadow-indigo-500/20 active:scale-95 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Search Filter */}
      <div className="px-3.5 py-2.5 border-b border-zinc-800/80 bg-zinc-950/40">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-zinc-500" />
          <input
            id="caption-search-input"
            type="text"
            placeholder="Search Telugu / Tanglish / English..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Captions Scroll List */}
      <div ref={listContainerRef} className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {filteredCaptions.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-center p-4">
            <AlertCircle className="w-8 h-8 text-zinc-600 mb-2" />
            <p className="text-sm text-zinc-400 font-medium">No captions found</p>
            <p className="text-xs text-zinc-500 mt-1">Upload an SRT file or click "+ Add Caption"</p>
          </div>
        ) : (
          filteredCaptions.map((cap, index) => {
            const isActive = activeCaption?.id === cap.id;
            const isEditing = editingId === cap.id;

            return (
              <div
                key={cap.id}
                ref={isActive ? activeItemRef : null}
                id={`caption-item-${cap.id}`}
                onClick={() => {
                  onSeek(cap.startTime);
                  if (!isEditing) handleStartEdit(cap);
                }}
                className={`group relative rounded-2xl border p-3.5 cursor-pointer transition-all duration-150 ${
                  isActive
                    ? 'border-indigo-500 bg-indigo-500/10 ring-1 ring-indigo-500/30'
                    : 'border-zinc-800/80 hover:border-zinc-700 bg-zinc-900/60 hover:bg-zinc-850'
                }`}
              >
                {isEditing ? (
                  /* Inline Editing Mode */
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="space-y-3 pt-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-indigo-400">
                        Caption #{index + 1}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold text-xs rounded-lg transition-colors cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveEdit}
                          className="px-2.5 py-1 bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xs rounded-lg flex items-center gap-1 transition-all shadow-sm cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Save
                        </button>
                      </div>
                    </div>

                    <textarea
                      id={`edit-caption-textarea-${cap.id}`}
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                          e.preventDefault();
                          handleSaveEdit();
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          setEditingId(null);
                        }
                      }}
                      rows={2}
                      className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2.5 text-sm text-zinc-100 font-sans focus:outline-none focus:border-indigo-500 resize-none"
                      placeholder="Caption text (supports Telugu, Hindi, Tanglish)..."
                    />

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <label className="text-zinc-400 block mb-1">Start Time (sec)</label>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            step="0.1"
                            value={editStart}
                            onChange={(e) => setEditStart(parseFloat(e.target.value) || 0)}
                            className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-1.5 text-xs text-zinc-200 font-mono"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-zinc-400 block mb-1">End Time (sec)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={editEnd}
                          onChange={(e) => setEditEnd(parseFloat(e.target.value) || 0)}
                          className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-1.5 text-xs text-zinc-200 font-mono"
                        />
                      </div>
                    </div>

                    {editError && (
                      <p className="text-xs text-red-400 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" /> {editError}
                      </p>
                    )}
                  </div>
                ) : (
                  /* Display Mode */
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono font-bold text-zinc-400">
                          #{index + 1}
                        </span>
                        <div className="flex items-center gap-1 text-[11px] font-mono text-zinc-300 bg-zinc-950/80 px-2 py-0.5 rounded-md border border-zinc-800">
                          <Clock className="w-3 h-3 text-indigo-400" />
                          <span>{formatDisplayTime(cap.startTime)}</span>
                          <span className="text-zinc-600">→</span>
                          <span>{formatDisplayTime(cap.endTime)}</span>
                        </div>
                      </div>

                      {/* Action buttons (Duplicate / Delete) */}
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={(e) => handleDuplicate(cap, e)}
                          className="p-1 text-zinc-400 hover:text-indigo-400 rounded-lg hover:bg-zinc-800 cursor-pointer"
                          title="Duplicate caption"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDelete(cap.id, e)}
                          className="p-1 text-zinc-400 hover:text-red-400 rounded-lg hover:bg-zinc-800 cursor-pointer"
                          title="Delete caption"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm font-medium text-zinc-200 leading-snug whitespace-pre-line break-words font-sans">
                      {cap.text}
                    </p>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Add Caption Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-[28px] p-5 w-full max-w-md shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Add New Caption</h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-200 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1.5">
                Caption Text (Telugu / Tanglish / English)
              </label>
              <textarea
                id="new-caption-text"
                rows={3}
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                placeholder="Type caption text here..."
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-3 text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-zinc-400 block mb-1">
                  Start (Seconds)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={newStart}
                  onChange={(e) => setNewStart(parseFloat(e.target.value) || 0)}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2 text-xs font-mono text-zinc-200"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-400 block mb-1">
                  End (Seconds)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={newEnd}
                  onChange={(e) => setNewEnd(parseFloat(e.target.value) || 0)}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2 text-xs font-mono text-zinc-200"
                />
              </div>
            </div>

            {addError && (
              <p className="text-xs text-red-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> {addError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                id="confirm-add-caption-btn"
                type="button"
                onClick={handleAddCaption}
                className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold shadow-md cursor-pointer"
              >
                Add Caption
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
