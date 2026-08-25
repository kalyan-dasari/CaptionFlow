import React, { useState } from 'react';
import { BackgroundConfig, CaptionPreset, VideoRatio } from '../types';
import { CAPTION_PRESETS } from '../utils/presets';
import { PresetCard } from './PresetCard';
import {
  Palette,
  Sparkles,
  Smartphone,
  Tv,
  Sliders,
  Check,
} from 'lucide-react';

interface InspectorPanelProps {
  selectedPresetId: string;
  onPresetChange: (presetId: string) => void;
  background: BackgroundConfig;
  onBackgroundChange: (bg: BackgroundConfig) => void;
  videoRatio: VideoRatio;
  onRatioChange: (ratio: VideoRatio) => void;
  fontSizeModifier: number;
  onFontSizeChange: (mod: number) => void;
  verticalPositionModifier: number;
  onVerticalPositionChange: (mod: number) => void;
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  selectedPresetId,
  onPresetChange,
  background,
  onBackgroundChange,
  videoRatio,
  onRatioChange,
  fontSizeModifier,
  onFontSizeChange,
  verticalPositionModifier,
  onVerticalPositionChange,
}) => {
  const [activeTab, setActiveTab] = useState<'style' | 'background' | 'format' | 'adjust'>('style');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = ['All', 'Trending', 'Indian Pop', 'Punchy', 'Creator', 'Clean', 'Story'];

  const filteredPresets = selectedCategory === 'All'
    ? CAPTION_PRESETS
    : CAPTION_PRESETS.filter((p) => p.category === selectedCategory);

  const colorPresets = [
    '#000000',
    '#09090B',
    '#18181B',
    '#1E1B4B', // Deep indigo
    '#022C22', // Deep emerald
    '#450A0A', // Deep burgundy
    '#FFFFFF',
  ];

  return (
    <div className="flex flex-col h-full bg-zinc-900/40 border-l border-zinc-800">
      {/* Top Tabs */}
      <div className="grid grid-cols-4 p-1.5 bg-zinc-950/70 border-b border-zinc-800 text-xs font-semibold text-zinc-400">
        <button
          id="tab-style"
          type="button"
          onClick={() => setActiveTab('style')}
          className={`flex flex-col items-center gap-1 py-2 rounded-xl transition-all cursor-pointer ${
            activeTab === 'style'
              ? 'bg-zinc-800 text-indigo-400 shadow-sm'
              : 'hover:text-zinc-200'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Styles</span>
        </button>

        <button
          id="tab-background"
          type="button"
          onClick={() => setActiveTab('background')}
          className={`flex flex-col items-center gap-1 py-2 rounded-xl transition-all cursor-pointer ${
            activeTab === 'background'
              ? 'bg-zinc-800 text-indigo-400 shadow-sm'
              : 'hover:text-zinc-200'
          }`}
        >
          <Palette className="w-4 h-4" />
          <span>Canvas</span>
        </button>

        <button
          id="tab-format"
          type="button"
          onClick={() => setActiveTab('format')}
          className={`flex flex-col items-center gap-1 py-2 rounded-xl transition-all cursor-pointer ${
            activeTab === 'format'
              ? 'bg-zinc-800 text-indigo-400 shadow-sm'
              : 'hover:text-zinc-200'
          }`}
        >
          <Smartphone className="w-4 h-4" />
          <span>Ratio</span>
        </button>

        <button
          id="tab-adjust"
          type="button"
          onClick={() => setActiveTab('adjust')}
          className={`flex flex-col items-center gap-1 py-2 rounded-xl transition-all cursor-pointer ${
            activeTab === 'adjust'
              ? 'bg-zinc-800 text-indigo-400 shadow-sm'
              : 'hover:text-zinc-200'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Adjust</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* 1. STYLES TAB */}
        {activeTab === 'style' && (
          <div className="space-y-4">
            <div>
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-2">
                Filter Category
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-indigo-500 text-white font-bold'
                        : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                Preset Collection ({filteredPresets.length})
              </h4>
              <div className="grid grid-cols-1 gap-3">
                {filteredPresets.map((preset) => (
                  <PresetCard
                    key={preset.id}
                    preset={preset}
                    isSelected={selectedPresetId === preset.id}
                    onSelect={onPresetChange}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 2. BACKGROUND TAB */}
        {activeTab === 'background' && (
          <div className="space-y-5">
            <div>
              <h4 className="text-sm font-bold text-white mb-1">Background Solid Colors</h4>
              <p className="text-xs text-zinc-400 mb-3">
                Select solid backdrop or custom creator palette
              </p>

              {/* Main 3 Options */}
              <div className="grid grid-cols-3 gap-2.5 mb-4">
                <button
                  type="button"
                  id="bg-black-btn"
                  onClick={() => onBackgroundChange({ type: 'color', value: 'black' })}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border bg-black transition-all cursor-pointer ${
                    background.value === 'black'
                      ? 'border-indigo-500 ring-2 ring-indigo-500/40 text-indigo-400'
                      : 'border-zinc-800 text-zinc-400 hover:border-zinc-700'
                  }`}
                >
                  <div className="w-6 h-6 rounded-full bg-zinc-950 border border-zinc-700 mb-2 flex items-center justify-center">
                    {background.value === 'black' && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                  </div>
                  <span className="text-xs font-bold text-zinc-100">Black</span>
                </button>

                <button
                  type="button"
                  id="bg-white-btn"
                  onClick={() => onBackgroundChange({ type: 'color', value: 'white' })}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border bg-white transition-all cursor-pointer ${
                    background.value === 'white'
                      ? 'border-indigo-500 ring-2 ring-indigo-500/40 text-indigo-600'
                      : 'border-zinc-300 text-zinc-600 hover:border-zinc-400'
                  }`}
                >
                  <div className="w-6 h-6 rounded-full bg-white border border-zinc-300 mb-2 flex items-center justify-center shadow-inner">
                    {background.value === 'white' && <Check className="w-3.5 h-3.5 text-zinc-950" />}
                  </div>
                  <span className="text-xs font-bold text-zinc-900">White</span>
                </button>

                <button
                  type="button"
                  id="bg-custom-btn"
                  onClick={() => onBackgroundChange({ type: 'color', value: 'custom', customColor: background.customColor || '#18181B' })}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border bg-zinc-850 transition-all cursor-pointer ${
                    background.value === 'custom'
                      ? 'border-indigo-500 ring-2 ring-indigo-500/40 text-indigo-400'
                      : 'border-zinc-700 text-zinc-400 hover:border-zinc-600'
                  }`}
                >
                  <div
                    className="w-6 h-6 rounded-full border border-zinc-500 mb-2 flex items-center justify-center"
                    style={{ backgroundColor: background.customColor || '#18181B' }}
                  >
                    {background.value === 'custom' && <Check className="w-3.5 h-3.5 text-white" />}
                  </div>
                  <span className="text-xs font-bold text-zinc-100">Custom</span>
                </button>
              </div>

              {/* Color Swatches & Picker */}
              <div className="bg-zinc-950/70 border border-zinc-800 rounded-2xl p-4 space-y-3">
                <h5 className="text-xs font-semibold text-zinc-300">Quick Palette</h5>
                <div className="flex flex-wrap gap-2">
                  {colorPresets.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => onBackgroundChange({ type: 'color', value: 'custom', customColor: hex })}
                      className={`w-8 h-8 rounded-full border transition-transform hover:scale-110 cursor-pointer ${
                        background.customColor === hex
                          ? 'border-indigo-500 ring-2 ring-indigo-500/50 scale-105'
                          : 'border-zinc-700'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>

                <div className="pt-2 border-t border-zinc-800 flex items-center gap-3">
                  <input
                    type="color"
                    id="custom-color-picker"
                    value={background.customColor || '#09090B'}
                    onChange={(e) =>
                      onBackgroundChange({
                        type: 'color',
                        value: 'custom',
                        customColor: e.target.value,
                      })
                    }
                    className="w-10 h-10 rounded-xl cursor-pointer bg-transparent border-0"
                  />
                  <div className="flex-1">
                    <label className="text-[11px] text-zinc-400 block mb-0.5">Hex Code</label>
                    <input
                      type="text"
                      value={background.customColor || '#09090B'}
                      onChange={(e) =>
                        onBackgroundChange({
                          type: 'color',
                          value: 'custom',
                          customColor: e.target.value,
                        })
                      }
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-2.5 py-1 text-xs font-mono text-zinc-200"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 3. FORMAT TAB */}
        {activeTab === 'format' && (
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-bold text-white mb-1">Aspect Ratio</h4>
              <p className="text-xs text-zinc-400 mb-4">
                Choose output resolution and platform target
              </p>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  id="ratio-portrait-btn"
                  onClick={() => onRatioChange('9:16')}
                  className={`flex flex-col items-center justify-center p-4 rounded-2xl border transition-all cursor-pointer ${
                    videoRatio === '9:16'
                      ? 'border-indigo-500 bg-indigo-500/10 ring-2 ring-indigo-500/30'
                      : 'border-zinc-800 bg-zinc-900 hover:border-zinc-700'
                  }`}
                >
                  <div className="w-10 h-16 rounded-md border-2 border-indigo-500/80 bg-zinc-950 flex items-center justify-center mb-2 shadow-sm">
                    <Smartphone className="w-5 h-5 text-indigo-400" />
                  </div>
                  <span className="text-sm font-bold text-white">9:16 Portrait</span>
                  <span className="text-[11px] text-zinc-400 mt-0.5">1080 × 1920</span>
                  <span className="text-[10px] text-indigo-400 font-semibold mt-1">
                    Instagram Reels & Shorts
                  </span>
                </button>

                <button
                  type="button"
                  id="ratio-landscape-btn"
                  onClick={() => onRatioChange('16:9')}
                  className={`flex flex-col items-center justify-center p-4 rounded-2xl border transition-all cursor-pointer ${
                    videoRatio === '16:9'
                      ? 'border-indigo-500 bg-indigo-500/10 ring-2 ring-indigo-500/30'
                      : 'border-zinc-800 bg-zinc-900 hover:border-zinc-700'
                  }`}
                >
                  <div className="w-16 h-10 rounded-md border-2 border-zinc-600 bg-zinc-950 flex items-center justify-center mb-2 shadow-sm">
                    <Tv className="w-5 h-5 text-zinc-300" />
                  </div>
                  <span className="text-sm font-bold text-white">16:9 Landscape</span>
                  <span className="text-[11px] text-zinc-400 mt-0.5">1920 × 1080</span>
                  <span className="text-[10px] text-zinc-400 font-semibold mt-1">
                    YouTube Desktop
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 4. ADJUST / FINE-TUNE TAB */}
        {activeTab === 'adjust' && (
          <div className="space-y-5">
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-white">Font Size Scale</label>
                <span className="text-xs font-mono text-indigo-400">
                  {fontSizeModifier > 0 ? `+${fontSizeModifier}%` : `${fontSizeModifier}%`}
                </span>
              </div>
              <input
                type="range"
                min="-30"
                max="50"
                step="5"
                value={fontSizeModifier}
                onChange={(e) => onFontSizeChange(parseInt(e.target.value) || 0)}
                className="w-full accent-indigo-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-zinc-500 mt-1">
                <span>Smaller (-30%)</span>
                <span>Default</span>
                <span>Larger (+50%)</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-white">Vertical Position</label>
                <span className="text-xs font-mono text-indigo-400">
                  {verticalPositionModifier > 0 ? `+${verticalPositionModifier}px` : `${verticalPositionModifier}px`}
                </span>
              </div>
              <input
                type="range"
                min="-150"
                max="150"
                step="10"
                value={verticalPositionModifier}
                onChange={(e) => onVerticalPositionChange(parseInt(e.target.value) || 0)}
                className="w-full accent-indigo-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-zinc-500 mt-1">
                <span>Higher Up</span>
                <span>Center</span>
                <span>Lower Down</span>
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => {
                  onFontSizeChange(0);
                  onVerticalPositionChange(0);
                }}
                className="w-full py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                Reset Position & Size
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
