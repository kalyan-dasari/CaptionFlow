import React, { useEffect, useRef } from 'react';
import { CaptionPreset } from '../types';
import { renderVideoFrame } from '../utils/canvasRenderer';
import { Check } from 'lucide-react';

interface PresetCardProps {
  preset: CaptionPreset;
  isSelected: boolean;
  onSelect: (presetId: string) => void;
}

export const PresetCard: React.FC<PresetCardProps> = ({ preset, isSelected, onSelect }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Render miniature sample frame for this preset
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frameId: number;
    let startTime = performance.now();

    // Sample Tanglish / English caption for preview
    const sampleCaptions = [
      {
        id: 'sample-1',
        startTime: 0,
        endTime: 3,
        text: 'BTech join avtham\nCHADAVAMU! 🔥',
      },
    ];

    const animate = (time: number) => {
      const elapsed = ((time - startTime) / 1000) % 3;

      renderVideoFrame(ctx, {
        width: 320,
        height: 180,
        currentTime: elapsed,
        captions: sampleCaptions,
        preset,
        background: { type: 'color', value: 'black' },
        videoRatio: '16:9',
        fontSizeModifier: -10, // scale down slightly for mini-card
      });

      frameId = requestAnimationFrame(animate);
    };

    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [preset]);

  return (
    <div
      id={`preset-card-${preset.id}`}
      onClick={() => onSelect(preset.id)}
      className={`group relative flex flex-col bg-zinc-900/50 border rounded-2xl p-3 cursor-pointer transition-all duration-200 hover:border-indigo-500/70 hover:shadow-lg hover:shadow-indigo-500/10 ${
        isSelected
          ? 'border-indigo-500 ring-2 ring-indigo-500/30 bg-zinc-800/60'
          : 'border-zinc-800'
      }`}
    >
      <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-zinc-950 border border-zinc-800/80 mb-2.5">
        <canvas
          ref={canvasRef}
          width={320}
          height={180}
          className="w-full h-full object-cover"
        />
        {isSelected && (
          <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-indigo-500 text-white flex items-center justify-center shadow-md">
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </div>
        )}
        <span className="absolute bottom-2 left-2 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded-md bg-zinc-900/90 text-zinc-300 border border-zinc-700/50 backdrop-blur-sm">
          {preset.category}
        </span>
      </div>

      <div className="flex flex-col">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-white group-hover:text-indigo-400 transition-colors">
            {preset.name}
          </h4>
        </div>
        <p className="text-[11px] text-zinc-400 mt-0.5 line-clamp-1 leading-snug">
          {preset.description}
        </p>
      </div>
    </div>
  );
};
