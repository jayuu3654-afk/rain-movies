import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  ArrowLeft,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  RotateCw,
  Subtitles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SubtitleItem } from '../types/media';

interface VideoPlayerProps {
  src: string;
  title: string;
  subtitle?: string;
  poster?: string;
  initialTime?: number;
  subtitles: SubtitleItem[];
  onBack: () => void;
  onProgress?: (seconds: number, duration: number) => void;
}

function formatTime(secs: number): string {
  if (!Number.isFinite(secs) || secs < 0) return '0:00';
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = Math.floor(secs % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  src,
  title,
  subtitle,
  poster,
  initialTime = 0,
  subtitles,
  onBack,
  onProgress,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hideTimer = useRef<number | null>(null);

  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [showHud, setShowHud] = useState(true);
  const [showSubs, setShowSubs] = useState(false);
  const [activeSubId, setActiveSubId] = useState<string | null>(null);
  const [subBlobUrl, setSubBlobUrl] = useState<string | null>(null);
  const [subLangFilter, setSubLangFilter] = useState('');

  // Attach video source (HLS or native MP4/MKV/WebM)
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;
    setError(null);
    setBuffering(true);

    let hls: Hls | null = null;
    if (src.includes('.m3u8') && Hls.isSupported()) {
      hls = new Hls({ enableWorker: true });
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (initialTime > 0) video.currentTime = initialTime;
        video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data.fatal) {
          setError('Stream failed to load. Try a different stream or open in VLC / Stremio.');
          setBuffering(false);
        }
      });
    } else {
      video.src = src;
      video.load();
      video.play().catch(() => {});
    }

    return () => {
      if (hls) hls.destroy();
    };
  }, [src, initialTime]);

  // Load selected subtitle (convert SRT -> WebVTT if needed)
  useEffect(() => {
    let revokedUrl: string | null = null;
    if (!activeSubId) {
      setSubBlobUrl(null);
      return;
    }
    const item = subtitles.find((s) => s.id === activeSubId);
    if (!item) return;

    fetch(item.url)
      .then((r) => r.text())
      .then((text) => {
        let vtt = text;
        if (!vtt.trimStart().startsWith('WEBVTT')) {
          vtt =
            'WEBVTT\n\n' +
            text
              .replace(/\r+/g, '')
              .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
        }
        const blob = new Blob([vtt], { type: 'text/vtt' });
        revokedUrl = URL.createObjectURL(blob);
        setSubBlobUrl(revokedUrl);
      })
      .catch(() => {
        setSubBlobUrl(null);
      });

    return () => {
      if (revokedUrl) URL.revokeObjectURL(revokedUrl);
    };
  }, [activeSubId, subtitles]);

  // Report progress periodically
  useEffect(() => {
    if (!onProgress) return;
    const interval = window.setInterval(() => {
      const video = videoRef.current;
      if (video && video.currentTime > 5 && video.duration > 0) {
        onProgress(video.currentTime, video.duration);
      }
    }, 10000);
    return () => window.clearInterval(interval);
  }, [onProgress]);

  // Auto-hide controls on idle
  const pingHud = () => {
    setShowHud(true);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      if (playing && !showSubs) setShowHud(false);
    }, 3200);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const video = videoRef.current;
      if (!video || e.target instanceof HTMLInputElement) return;
      if (e.key === ' ') {
        e.preventDefault();
        video.paused ? video.play() : video.pause();
      } else if (e.key === 'ArrowRight') {
        video.currentTime = Math.min(video.duration || 0, video.currentTime + 10);
      } else if (e.key === 'ArrowLeft') {
        video.currentTime = Math.max(0, video.currentTime - 10);
      } else if (e.key.toLowerCase() === 'm') {
        video.muted = !video.muted;
        setMuted(video.muted);
      } else if (e.key.toLowerCase() === 'f') {
        toggleFullscreen();
      }
      pingHud();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    v.paused ? v.play().catch(() => {}) : v.pause();
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch(() => {});
      setFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setFullscreen(false);
    }
  };

  const filteredSubs = subtitles.filter(
    (s) =>
      !subLangFilter.trim() ||
      s.langLabel.toLowerCase().includes(subLangFilter.toLowerCase()) ||
      s.lang.toLowerCase().includes(subLangFilter.toLowerCase())
  );

  return (
    <div
      ref={containerRef}
      onMouseMove={pingHud}
      onClick={pingHud}
      className="relative h-screen w-screen overflow-hidden bg-black select-none"
    >
      <video
        ref={videoRef}
        poster={poster}
        playsInline
        crossOrigin="anonymous"
        className="h-full w-full object-contain"
        onClick={togglePlay}
        onPlay={() => setPlaying(true)}
        onPause={() => {
          setPlaying(false);
          if (videoRef.current && onProgress) {
            onProgress(videoRef.current.currentTime, videoRef.current.duration || 0);
          }
        }}
        onWaiting={() => setBuffering(true)}
        onCanPlay={() => setBuffering(false)}
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          setDuration(v.duration || 0);
          if (initialTime > 0 && initialTime < v.duration - 10) {
            v.currentTime = initialTime;
          }
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onError={() => {
          setBuffering(false);
          setError('Browser could not decode this stream URL. Try a different MP4/HLS/Debrid link or open in VLC.');
        }}
      >
        {subBlobUrl && (
          <track kind="subtitles" src={subBlobUrl} label="Subtitle" default />
        )}
      </video>

      {/* Buffering spinner */}
      {buffering && !error && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full glass-strong">
            <Loader2 className="h-7 w-7 animate-spin text-white" />
          </div>
        </div>
      )}

      {/* Error overlay */}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 p-6">
          <div className="max-w-md rounded-3xl glass-strong p-6 text-center">
            <p className="text-[16px] font-semibold text-white mb-2">Playback Error</p>
            <p className="text-[13.5px] text-white/65 mb-5">{error}</p>
            <button
              onClick={onBack}
              className="rounded-full bg-white px-6 py-2.5 text-[13px] font-semibold text-black hover:bg-white/90"
            >
              Back to Streams
            </button>
          </div>
        </div>
      )}

      {/* Top HUD */}
      <div
        className={`absolute inset-x-0 top-0 z-20 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent px-6 py-5 transition-opacity duration-300 ${
          showHud ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="flex h-10 w-10 items-center justify-center rounded-full glass text-white hover:bg-white/20 transition"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-[17px] font-semibold text-white leading-tight">{title}</h1>
            {subtitle && <p className="text-[12.5px] text-white/60">{subtitle}</p>}
          </div>
        </div>
      </div>

      {/* Subtitle picker popover */}
      {showSubs && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-24 right-6 z-30 w-72 overflow-hidden rounded-3xl glass-strong shadow-2xl"
        >
          <div className="border-b border-white/10 p-3">
            <p className="text-[13px] font-semibold text-white mb-2">Subtitles (All Languages)</p>
            <input
              value={subLangFilter}
              onChange={(e) => setSubLangFilter(e.target.value)}
              placeholder="Filter language (e.g. Hindi, English)..."
              className="w-full rounded-xl bg-white/[0.08] px-3 py-1.5 text-[12px] text-white placeholder:text-white/35 outline-none"
            />
          </div>
          <div className="max-h-60 overflow-y-auto p-2 space-y-1">
            <button
              onClick={() => {
                setActiveSubId(null);
                setShowSubs(false);
              }}
              className={`w-full rounded-xl px-3 py-2 text-left text-[12.5px] transition ${
                activeSubId === null ? 'bg-white text-black font-medium' : 'text-white/75 hover:bg-white/10'
              }`}
            >
              Off
            </button>
            {filteredSubs.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setActiveSubId(s.id);
                  setShowSubs(false);
                }}
                className={`w-full rounded-xl px-3 py-2 text-left text-[12.5px] transition ${
                  activeSubId === s.id ? 'bg-white text-black font-medium' : 'text-white/75 hover:bg-white/10'
                }`}
              >
                {s.langLabel}
              </button>
            ))}
            {filteredSubs.length === 0 && (
              <p className="px-3 py-4 text-center text-[12px] text-white/45">No matching subtitles</p>
            )}
          </div>
        </div>
      )}

      {/* Bottom Apple frosted HUD */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/40 to-transparent px-6 pb-6 pt-12 transition-opacity duration-300 ${
          showHud ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Scrub bar */}
        <div className="mb-3 flex items-center gap-3">
          <span className="w-12 text-right text-[12px] tabular-nums text-white/75">
            {formatTime(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.5}
            value={currentTime}
            onChange={(e) => {
              const t = parseFloat(e.target.value);
              setCurrentTime(t);
              if (videoRef.current) videoRef.current.currentTime = t;
            }}
            className="apple-slider flex-1"
          />
          <span className="w-12 text-[12px] tabular-nums text-white/55">
            {formatTime(duration)}
          </span>
        </div>

        {/* Controls row */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={togglePlay}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black hover:bg-white/90 transition"
            >
              {playing ? <Pause className="h-4 w-4 fill-black" /> : <Play className="h-4 w-4 fill-black ml-0.5" />}
            </button>

            <button
              onClick={() => {
                if (videoRef.current) videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10);
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full glass text-white/85 hover:bg-white/20"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              onClick={() => {
                if (videoRef.current) videoRef.current.currentTime = Math.min(duration, videoRef.current.currentTime + 10);
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full glass text-white/85 hover:bg-white/20"
            >
              <RotateCw className="h-4 w-4" />
            </button>

            <div className="hidden sm:flex items-center gap-2 ml-2">
              <button
                onClick={() => {
                  const next = !muted;
                  setMuted(next);
                  if (videoRef.current) videoRef.current.muted = next;
                }}
                className="text-white/80 hover:text-white"
              >
                {muted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  setVolume(v);
                  setMuted(v === 0);
                  if (videoRef.current) {
                    videoRef.current.volume = v;
                    videoRef.current.muted = v === 0;
                  }
                }}
                className="apple-slider w-20"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={speed}
              onChange={(e) => {
                const s = parseFloat(e.target.value);
                setSpeed(s);
                if (videoRef.current) videoRef.current.playbackRate = s;
              }}
              className="rounded-full glass px-3 py-1.5 text-[12px] font-medium text-white/85 outline-none cursor-pointer"
            >
              {[0.75, 1, 1.25, 1.5, 2].map((s) => (
                <option key={s} value={s} className="bg-[#111]">
                  {s}x
                </option>
              ))}
            </select>

            <button
              onClick={() => setShowSubs((prev) => !prev)}
              className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium transition ${
                activeSubId ? 'bg-white text-black' : 'glass text-white/85 hover:bg-white/20'
              }`}
            >
              <Subtitles className="h-4 w-4" />
              <span className="hidden sm:inline">Subs</span>
            </button>

            <button
              onClick={() => {
                const v = videoRef.current;
                if (v && document.pictureInPictureEnabled) {
                  document.pictureInPictureElement
                    ? document.exitPictureInPicture().catch(() => {})
                    : v.requestPictureInPicture().catch(() => {});
                }
              }}
              className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full glass text-white/85 hover:bg-white/20"
              aria-label="Picture in Picture"
            >
              <PictureInPicture2 className="h-4 w-4" />
            </button>

            <button
              onClick={toggleFullscreen}
              className="flex h-9 w-9 items-center justify-center rounded-full glass text-white/85 hover:bg-white/20"
              aria-label="Fullscreen"
            >
              {fullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
