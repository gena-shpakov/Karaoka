
import { useEffect, useRef, useState } from "react";
import type { KaraokeLine } from "../../types/karaoke";

import KaraokeLyrics from "./KaraokeLyrics";
import KaraokeControls from "./KaraokeControls";
import SyncSettings from "./SyncSettings";

interface Props {
  audioUrl: string;
  title: string;
  lyrics: KaraokeLine[];
}

export default function KaraokePlayer({
  audioUrl,
  title,
  lyrics,
}: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [error, setError] = useState("");
  const [syncOffset, setSyncOffset] = useState(0);

  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) return;

    audio.volume = volume;

    const updateTime = () => setCurrentTime(audio.currentTime);
    const updateDuration = () => setDuration(audio.duration || 0);

    const handleEnded = () => setIsPlaying(false);

    const handleError = () => {
      setIsPlaying(false);
      setError("Не вдалося завантажити аудіо. Перевір посилання.");
    };

    audio.addEventListener("timeupdate", updateTime);
    audio.addEventListener("loadedmetadata", updateDuration);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);

    return () => {
      audio.removeEventListener("timeupdate", updateTime);
      audio.removeEventListener("loadedmetadata", updateDuration);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
    };
  }, [volume, audioUrl]);

  const togglePlayback = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    setError("");

    if (audio.paused) {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setError("Браузер не зміг відтворити аудіо.");
      }
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const seek = (time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const changeVolume = (value: number) => {
    setVolume(value);

    if (audioRef.current) {
      audioRef.current.volume = value;
    }
  };

  return (
    <section className="karaoke-player">
      <audio
        ref={audioRef}
        src={audioUrl}
        preload="metadata"
      />

      <div className="player-header">
        <span className="player-label">NOW PLAYING</span>
        <h2>{title}</h2>
      </div>

      <KaraokeLyrics
        lyrics={lyrics}
        currentTime={currentTime}
        syncOffset={syncOffset}
      />

      {error && (
        <div className="player-error">
          {error}
        </div>
      )}

      <KaraokeControls
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        onPlayPause={togglePlayback}
        onSeek={seek}
        onVolumeChange={changeVolume}
      />

      <SyncSettings
        offset={syncOffset}
        onChange={setSyncOffset}
      />
    </section>
  );
}
