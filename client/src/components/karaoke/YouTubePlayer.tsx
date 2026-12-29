
import { useEffect, useRef, useState } from "react";
import YouTube from "react-youtube";
import { Maximize, Minimize } from "lucide-react";

import KaraokeLyrics from "./KaraokeLyrics";
import KaraokeControls from "./KaraokeControls";
import SyncSettings from "./SyncSettings";

import type { KaraokeLine } from "../../types/karaoke";

interface VideoInfo {
  title: string;
  author: string;
}

interface Props {
  videoId: string;
  title: string;
  lyrics: KaraokeLine[];
  onVideoInfo?: (info: VideoInfo) => void;
}

interface YouTubePlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (volume: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getVideoData: () => VideoInfo;
  destroy: () => void;
}

interface YouTubeEvent {
  target: YouTubePlayerInstance;
  data: number;
}

export default function YouTubePlayer({
  videoId,
  title,
  lyrics,
  onVideoInfo,
}: Props) {
  const playerRef = useRef<YouTubePlayerInstance | null>(null);
  const stageRef = useRef<HTMLElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(80);
  const [error, setError] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [syncOffset, setSyncOffset] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const player = playerRef.current;
      if (!player) return;

      setCurrentTime(player.getCurrentTime() || 0);
      setDuration(player.getDuration() || 0);
    }, 250);

    return () => window.clearInterval(timer);
  }, [videoId]);

  const handleReady = (event: { target: YouTubePlayerInstance }) => {
    playerRef.current = event.target;
    event.target.setVolume(volume);
    setError("");

    const videoInfo = event.target.getVideoData();

    if (videoInfo?.title) {
      onVideoInfo?.({
        title: videoInfo.title,
        author: videoInfo.author || "",
      });
    }
  };

  const handleStateChange = (event: YouTubeEvent) => {
    setIsPlaying(event.data === 1);

    if (event.data === 0) {
      setCurrentTime(0);
    }
  };

  const handleError = () => {
    setError(
      "YouTube не дозволяє відтворити це відео. Спробуй інше посилання."
    );
    setIsPlaying(false);
  };

  const togglePlayback = () => {
    const player = playerRef.current;
    if (!player) return;

    if (isPlaying) {
      player.pauseVideo();
    } else {
      player.playVideo();
    }
  };

  const seek = (time: number) => {
    playerRef.current?.seekTo(time, true);
    setCurrentTime(time);
  };

  const changeVolume = (value: number) => {
    setVolume(value);
    playerRef.current?.setVolume(value);
  };

  const toggleFullscreen = async () => {
    if (!stageRef.current) return;

    try {
      if (!document.fullscreenElement) {
        await stageRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setError("Не вдалося відкрити повноекранний режим.");
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(
        document.fullscreenElement === stageRef.current
      );
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener(
        "fullscreenchange",
        handleFullscreenChange
      );
    };
  }, []);

  return (
    <section
      ref={stageRef}
      className={`karaoke-player karaoke-stage ${
        isFullscreen ? "fullscreen" : ""
      }`}
    >
      <div className="karaoke-layout">
        <div className="karaoke-video-column">
          <div className="player-header">
            <span className="player-label">YOUTUBE KARAOKE</span>
            <h2>{title}</h2>
          </div>

          <div className="youtube-video">
            <YouTube
              videoId={videoId}
              className="youtube-wrapper"
              iframeClassName="youtube-iframe"
              style={{
                width: "100%",
                height: "100%",
              }}
              onReady={handleReady}
              onStateChange={handleStateChange}
              onError={handleError}
              opts={{
                width: "100%",
                height: "100%",
                playerVars: {
                  autoplay: 0,
                  controls: 0,
                  rel: 0,
                  playsinline: 1,
                },
              }}
            />
          </div>

          {error && <p className="player-error">{error}</p>}

          <KaraokeControls
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={duration}
            volume={volume / 100}
            onPlayPause={togglePlayback}
            onSeek={seek}
            onVolumeChange={(value) => changeVolume(value * 100)}
          />

          <SyncSettings
            offset={syncOffset}
            onChange={setSyncOffset}
          />

          <button
            className="fullscreen-button"
            onClick={toggleFullscreen}
            title="Повноекранний режим"
          >
            {isFullscreen ? <Minimize /> : <Maximize />}
            <span>
              {isFullscreen ? "Згорнути" : "На весь екран"}
            </span>
          </button>
        </div>

        <div className="karaoke-lyrics-column">
          <div className="lyrics-panel-heading">
            <span>♫</span>
            <div>
              <h3>Текст пісні</h3>
              <p>Співай разом із музикою</p>
            </div>
          </div>

          <KaraokeLyrics
            lyrics={lyrics}
            currentTime={currentTime}
            syncOffset={syncOffset}
          />
        </div>
      </div>
    </section>
  );
}
