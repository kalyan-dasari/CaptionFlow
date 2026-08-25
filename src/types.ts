export type VideoRatio = '9:16' | '16:9';

export interface CaptionSegment {
  id: string;
  startTime: number; // in seconds, e.g. 1.250
  endTime: number;   // in seconds, e.g. 3.750
  text: string;
}

export type CaptionAnimationType = 
  | 'none' 
  | 'fade' 
  | 'pop' 
  | 'slide-up' 
  | 'slide-down' 
  | 'word-pop' 
  | 'karaoke' 
  | 'typewriter'
  | 'bounce';

export type WordAnimationType = 
  | 'none' 
  | 'highlight' 
  | 'pop' 
  | 'box' 
  | 'scale';

export interface CaptionPreset {
  id: string;
  name: string;
  category: 'Trending' | 'Punchy' | 'Creator' | 'Clean' | 'Podcast' | 'Story' | 'Indian Pop';
  description: string;
  fontFamily: string;
  fontSize: number; // base font size in canvas units (scaled to video resolution)
  fontWeight: number | string;
  textColor: string;
  highlightColor: string;
  secondaryHighlightColor?: string;
  strokeWidth: number;
  strokeColor: string;
  shadow: boolean;
  shadowBlur: number;
  shadowColor?: string;
  shadowOffsetY?: number;
  backgroundBox: boolean;
  backgroundColor?: string;
  backgroundPadding?: number;
  borderRadius?: number;
  position: 'top' | 'center' | 'bottom';
  alignment: 'left' | 'center' | 'right';
  animation: CaptionAnimationType;
  wordAnimation?: WordAnimationType;
  maxWordsPerLine?: number;
  lineHeight?: number;
  textTransform?: 'uppercase' | 'none' | 'capitalize';
  letterSpacing?: number;
  boxPerWord?: boolean;
}

export interface BackgroundConfig {
  type: 'color';
  value: 'black' | 'white' | 'custom';
  customColor?: string;
}

export interface Project {
  id: string;
  name: string;
  audioFileName: string;
  audioData?: string; // base64 or blob URL for persistence
  audioDuration: number;
  background: BackgroundConfig;
  videoRatio: VideoRatio;
  captions: CaptionSegment[];
  selectedPresetId: string;
  customFontSizeModifier?: number; // percentage +/- e.g. 0 = default, 20 = +20%
  customVerticalPositionModifier?: number; // -50 to +50
  createdAt: string;
  updatedAt: string;
  renderStatus: 'draft' | 'rendering' | 'ready';
  renderedVideoUrl?: string;
}
