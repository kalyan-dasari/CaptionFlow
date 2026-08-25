import { Project } from '../types';
import { renderVideoFrame } from './canvasRenderer';
import { getPresetById } from './presets';

export interface ExportProgress {
  percentage: number;
  stage: 'preparing' | 'rendering' | 'encoding' | 'done' | 'error';
  statusText: string;
  error?: string;
}

export async function exportVideo(
  project: Project,
  audioBlob: Blob,
  onProgress: (progress: ExportProgress) => void
): Promise<Blob> {
  return new Promise(async (resolve, reject) => {
    try {
      onProgress({
        percentage: 5,
        stage: 'preparing',
        statusText: 'Decoding audio stream and preparing canvas...',
      });

      // 1. Determine Dimensions
      const isPortrait = project.videoRatio === '9:16';
      const width = isPortrait ? 1080 : 1920;
      const height = isPortrait ? 1920 : 1080;
      const fps = 30;

      // 2. Setup Offscreen Canvas
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) {
        throw new Error('Failed to create 2D canvas context for export');
      }

      // 3. Setup Audio Buffer & Web Audio Context
      const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const arrayBuffer = await audioBlob.arrayBuffer();
      const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
      const duration = Math.min(project.audioDuration || audioBuffer.duration, audioBuffer.duration);

      const totalFrames = Math.max(1, Math.ceil(duration * fps));
      const preset = getPresetById(project.selectedPresetId);

      onProgress({
        percentage: 15,
        stage: 'preparing',
        statusText: `Ready to render ${totalFrames} frames at 1080p...`,
      });

      // 4. Setup MediaStream from Canvas and Audio
      const canvasStream = canvas.captureStream(fps);
      const audioDestination = audioCtx.createMediaStreamDestination();
      const audioSource = audioCtx.createBufferSource();
      audioSource.buffer = audioBuffer;
      audioSource.connect(audioDestination);

      // Combine canvas video track and audio destination track
      const audioTrack = audioDestination.stream.getAudioTracks()[0];
      if (audioTrack) {
        canvasStream.addTrack(audioTrack);
      }

      // 5. Select Best Supported MediaRecorder MIME Type
      const mimeTypes = [
        'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
        'video/mp4',
        'video/webm;codecs=h264,opus',
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
      ];

      let selectedMimeType = '';
      for (const type of mimeTypes) {
        if (MediaRecorder.isTypeSupported(type)) {
          selectedMimeType = type;
          break;
        }
      }

      const recorderOptions: MediaRecorderOptions = {
        videoBitsPerSecond: 8000000, // 8 Mbps high quality
      };
      if (selectedMimeType) {
        recorderOptions.mimeType = selectedMimeType;
      }

      const mediaRecorder = new MediaRecorder(canvasStream, recorderOptions);
      const recordedChunks: Blob[] = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordedChunks.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const finalBlob = new Blob(recordedChunks, {
          type: selectedMimeType.includes('mp4') ? 'video/mp4' : 'video/webm',
        });
        audioCtx.close().catch(() => {});
        onProgress({
          percentage: 100,
          stage: 'done',
          statusText: 'Video rendered successfully!',
        });
        resolve(finalBlob);
      };

      mediaRecorder.onerror = (err) => {
        audioCtx.close().catch(() => {});
        reject(err);
      };

      // 6. Start Recording & Playback Rendering Loop
      mediaRecorder.start(100);
      audioSource.start(0);

      const startTime = performance.now();
      let currentFrame = 0;

      const renderNextInterval = () => {
        if (currentFrame >= totalFrames) {
          onProgress({
            percentage: 95,
            stage: 'encoding',
            statusText: 'Finalizing MP4 container and audio tracks...',
          });
          try {
            audioSource.stop();
          } catch {}
          mediaRecorder.stop();
          return;
        }

        const currentTime = (currentFrame / fps);
        
        // Render exact frame with shared renderer
        renderVideoFrame(ctx, {
          width,
          height,
          currentTime,
          captions: project.captions,
          preset,
          background: project.background,
          videoRatio: project.videoRatio,
          fontSizeModifier: project.customFontSizeModifier || 0,
          verticalOffsetModifier: project.customVerticalPositionModifier || 0,
        });

        currentFrame++;
        const percent = Math.min(92, 15 + Math.floor((currentFrame / totalFrames) * 78));

        if (currentFrame % 5 === 0) {
          onProgress({
            percentage: percent,
            stage: 'rendering',
            statusText: `Rendering frame ${currentFrame} of ${totalFrames} (${Math.round(currentTime)}s)...`,
          });
        }

        // Schedule next frame to match playback timing
        const targetNextTime = (currentFrame / fps) * 1000;
        const actualElapsed = performance.now() - startTime;
        const delay = Math.max(0, targetNextTime - actualElapsed);

        setTimeout(renderNextInterval, delay);
      };

      renderNextInterval();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown rendering failure';
      onProgress({
        percentage: 0,
        stage: 'error',
        statusText: 'Failed to render video',
        error: message,
      });
      reject(err);
    }
  });
}
