import { BackgroundConfig, CaptionPreset, CaptionSegment, VideoRatio } from '../types';

export interface RenderOptions {
  width: number;
  height: number;
  currentTime: number;
  captions: CaptionSegment[];
  preset: CaptionPreset;
  background: BackgroundConfig;
  videoRatio: VideoRatio;
  fontSizeModifier?: number; // e.g. 0 default, +10 = 10% larger
  verticalOffsetModifier?: number; // -100 to +100 px offset
}

/**
 * Shared Canvas Renderer for Live Preview, Preset Cards, and Video Export.
 * Ensures 100% visual fidelity across all parts of CaptionFlow.
 */
export function renderVideoFrame(ctx: CanvasRenderingContext2D, options: RenderOptions): void {
  const {
    width,
    height,
    currentTime,
    captions,
    preset,
    background,
    fontSizeModifier = 0,
    verticalOffsetModifier = 0,
  } = options;

  // 1. Draw Background
  ctx.save();
  if (background.value === 'white') {
    ctx.fillStyle = '#FFFFFF';
  } else if (background.value === 'custom' && background.customColor) {
    ctx.fillStyle = background.customColor;
  } else {
    // Default black
    ctx.fillStyle = '#09090B';
  }
  ctx.fillRect(0, 0, width, height);

  // Subtle subtle radial background glow for creator luxury feel
  if (background.value === 'black' || !background.value) {
    const radial = ctx.createRadialGradient(
      width / 2, height / 2, 50,
      width / 2, height / 2, Math.max(width, height) / 1.4
    );
    radial.addColorStop(0, 'rgba(24, 24, 27, 0.4)');
    radial.addColorStop(1, 'rgba(9, 9, 11, 0.95)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();

  // 2. Find Current Active Caption
  const activeCaption = captions.find(
    (cap) => currentTime >= cap.startTime && currentTime <= cap.endTime
  );

  if (!activeCaption || !activeCaption.text.trim()) {
    return;
  }

  // Calculate segment progress (0.0 to 1.0)
  const segmentDuration = Math.max(0.01, activeCaption.endTime - activeCaption.startTime);
  const segmentElapsed = Math.max(0, Math.min(segmentDuration, currentTime - activeCaption.startTime));
  const segmentProgress = segmentElapsed / segmentDuration;

  // 3. Setup Scaled Typography
  const baseScale = width / 1080; // normalized to 1080p standard width
  const scaleMod = 1 + (fontSizeModifier / 100);
  const computedFontSize = Math.round(preset.fontSize * baseScale * scaleMod);
  const strokeWidth = Math.round(preset.strokeWidth * baseScale * scaleMod);
  const lineHeight = computedFontSize * (preset.lineHeight || 1.3);

  ctx.save();
  ctx.font = `${preset.fontWeight} ${computedFontSize}px ${preset.fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 4. Calculate Position Y
  let targetY = height * 0.5; // center
  if (preset.position === 'top') {
    targetY = height * 0.22;
  } else if (preset.position === 'bottom') {
    targetY = height * 0.76;
  }
  targetY += (verticalOffsetModifier * baseScale);

  // 5. Break Text into Display Lines and Word Tokens
  let rawText = activeCaption.text;
  if (preset.textTransform === 'uppercase') {
    rawText = rawText.toUpperCase();
  }

  // Check if typewriter animation is active
  if (preset.animation === 'typewriter') {
    const charsToShow = Math.floor(rawText.length * segmentProgress);
    rawText = rawText.substring(0, charsToShow) + (segmentProgress < 0.98 ? '❚' : '');
  }

  // Parse lines: either explicit \n or wrapped by maxWordsPerLine
  const explicitLines = rawText.split('\n');
  const finalLines: { text: string; words: string[] }[] = [];

  for (const expLine of explicitLines) {
    const wordsInLine = expLine.trim().split(/\s+/).filter(Boolean);
    const maxWords = preset.maxWordsPerLine || 4;
    
    if (wordsInLine.length <= maxWords) {
      finalLines.push({ text: expLine.trim(), words: wordsInLine });
    } else {
      // Chunk into smaller lines
      for (let i = 0; i < wordsInLine.length; i += maxWords) {
        const chunk = wordsInLine.slice(i, i + maxWords);
        finalLines.push({ text: chunk.join(' '), words: chunk });
      }
    }
  }

  if (finalLines.length === 0) {
    ctx.restore();
    return;
  }

  // Count total words across all lines for timing
  let allWords: string[] = [];
  finalLines.forEach((l) => (allWords = allWords.concat(l.words)));
  const totalWordCount = Math.max(1, allWords.length);
  const activeWordGlobalIndex = Math.min(
    totalWordCount - 1,
    Math.floor(segmentProgress * totalWordCount)
  );

  // Animation general transform for whole caption block (pop, slide-up, etc.)
  let blockAlpha = 1;
  let blockOffsetY = 0;
  let blockScale = 1;

  if (preset.animation === 'fade') {
    const fadeInDur = 0.15; // 15% of start
    const fadeOutDur = 0.15; // 15% of end
    if (segmentProgress < fadeInDur) {
      blockAlpha = segmentProgress / fadeInDur;
    } else if (segmentProgress > 1 - fadeOutDur) {
      blockAlpha = (1 - segmentProgress) / fadeOutDur;
    }
  } else if (preset.animation === 'pop' || preset.animation === 'bounce') {
    if (segmentProgress < 0.12) {
      const popT = segmentProgress / 0.12;
      blockScale = 0.8 + 0.25 * Math.sin(popT * Math.PI);
    }
  } else if (preset.animation === 'slide-up') {
    if (segmentProgress < 0.15) {
      const slideT = segmentProgress / 0.15;
      blockOffsetY = (1 - slideT) * 30 * baseScale;
      blockAlpha = slideT;
    }
  }

  ctx.globalAlpha = Math.max(0, Math.min(1, blockAlpha));

  // Compute total height of lines
  const totalBlockHeight = finalLines.length * lineHeight;
  const startY = targetY - totalBlockHeight / 2 + lineHeight / 2 + blockOffsetY;

  // Render Full Caption Background Box if enabled (non-per-word)
  if (preset.backgroundBox && !preset.boxPerWord && preset.backgroundColor) {
    let maxWidth = 0;
    finalLines.forEach((l) => {
      const w = ctx.measureText(l.text).width;
      if (w > maxWidth) maxWidth = w;
    });

    const pad = (preset.backgroundPadding || 16) * baseScale;
    const boxW = maxWidth + pad * 2.5;
    const boxH = totalBlockHeight + pad * 1.5;
    const boxX = width / 2 - boxW / 2;
    const boxY = targetY - boxH / 2 + blockOffsetY;
    const radius = (preset.borderRadius || 12) * baseScale;

    ctx.save();
    if (preset.shadow) {
      ctx.shadowColor = preset.shadowColor || 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = (preset.shadowBlur || 12) * baseScale;
      ctx.shadowOffsetY = (preset.shadowOffsetY || 4) * baseScale;
    }
    ctx.fillStyle = preset.backgroundColor;
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, radius);
    ctx.fill();
    ctx.restore();
  }

  // 6. Render Lines and Words
  let wordCounter = 0;

  finalLines.forEach((lineObj, lineIndex) => {
    const lineY = startY + lineIndex * lineHeight;
    const spaceWidth = ctx.measureText(' ').width;

    // Calculate width of all words in this line
    const wordMeasures = lineObj.words.map((word) => ({
      word,
      width: ctx.measureText(word).width,
    }));

    const totalLineWidth =
      wordMeasures.reduce((sum, w) => sum + w.width, 0) +
      (wordMeasures.length - 1) * spaceWidth;

    let currentX = width / 2 - totalLineWidth / 2;

    wordMeasures.forEach(({ word, width: wordWidth }) => {
      const isWordActive = wordCounter === activeWordGlobalIndex;
      const hasWordPassed = wordCounter < activeWordGlobalIndex;
      const wordCenterX = currentX + wordWidth / 2;

      ctx.save();

      // Word level animations
      let wordScale = blockScale;
      let textColor = preset.textColor;

      if (preset.animation === 'karaoke') {
        if (isWordActive) {
          textColor = preset.highlightColor;
          wordScale = 1.08;
        } else if (hasWordPassed) {
          textColor = preset.secondaryHighlightColor || '#CBD5E1';
        } else {
          textColor = preset.textColor; // muted
        }
      } else if (isWordActive) {
        textColor = preset.highlightColor;
        if (preset.wordAnimation === 'scale' || preset.animation === 'word-pop') {
          wordScale = 1.15;
        }
      }

      // Word Box backing (e.g. Punchline Box or Marker Highlight)
      if (isWordActive && preset.boxPerWord && preset.backgroundColor) {
        const boxPadX = (preset.backgroundPadding || 12) * baseScale;
        const boxPadY = (preset.backgroundPadding ? preset.backgroundPadding * 0.6 : 8) * baseScale;
        const boxW = wordWidth * wordScale + boxPadX * 2;
        const boxH = computedFontSize * 1.2 + boxPadY * 2;
        const boxX = wordCenterX - boxW / 2;
        const boxY = lineY - boxH / 2;
        const radius = (preset.borderRadius || 8) * baseScale;

        ctx.save();
        ctx.fillStyle = preset.backgroundColor;
        if (preset.shadow) {
          ctx.shadowColor = preset.shadowColor || 'rgba(0,0,0,0.6)';
          ctx.shadowBlur = (preset.shadowBlur || 8) * baseScale;
          ctx.shadowOffsetY = (preset.shadowOffsetY || 4) * baseScale;
        }
        drawRoundedRect(ctx, boxX, boxY, boxW, boxH, radius);
        ctx.fill();
        ctx.restore();
      }

      // Apply Word Scale Transform around word center
      ctx.translate(wordCenterX, lineY);
      if (wordScale !== 1) {
        ctx.scale(wordScale, wordScale);
      }

      // Drop Shadow
      if (preset.shadow) {
        ctx.shadowColor = preset.shadowColor || 'rgba(0,0,0,0.85)';
        ctx.shadowBlur = (preset.shadowBlur || 12) * baseScale;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = (preset.shadowOffsetY || 4) * baseScale;
      }

      // Stroke Text
      if (strokeWidth > 0 && preset.strokeColor !== 'transparent') {
        ctx.strokeStyle = preset.strokeColor;
        ctx.lineWidth = strokeWidth;
        ctx.lineJoin = 'round';
        ctx.miterLimit = 2;
        ctx.strokeText(word, 0, 0);
      }

      // Fill Text
      ctx.fillStyle = textColor;
      ctx.fillText(word, 0, 0);

      ctx.restore();

      currentX += wordWidth + spaceWidth;
      wordCounter++;
    });
  });

  ctx.restore();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
