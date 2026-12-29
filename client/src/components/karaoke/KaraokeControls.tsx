import {
  Play,
  Pause,
  Volume2,
  RotateCcw,
} from "lucide-react";

interface Props {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  onPlayPause: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (volume: number) => void;
}

export default function KaraokeControls({
  isPlaying,
  currentTime,
  duration,
  volume,
  onPlayPause,
  onSeek,
  onVolumeChange,
}: Props) {
  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);

    return `${minutes}:${String(seconds).padStart(2, "0")}`;
  };

  return (
    <div className="player-controls">
      <div className="timeline">
        <span>{formatTime(currentTime)}</span>

        <input
          type="range"
          min={0}
          max={duration || 1}
          step={0.1}
          value={Math.min(currentTime, duration || 0)}
          onChange={(e) => onSeek(Number(e.target.value))}
        />

        <span>{formatTime(duration)}</span>
      </div>

      <div className="controls-bottom">
        <button
          className="play-button"
          onClick={onPlayPause}
          aria-label={isPlaying ? "Пауза" : "Відтворити"}
        >
          {isPlaying ? <Pause /> : <Play />}
        </button>

        <button
          className="reset-button"
          onClick={() => onSeek(0)}
          title="На початок"
        >
          <RotateCcw />
        </button>

        <div className="volume-control">
          <Volume2 size={20} />

          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={(e) =>
              onVolumeChange(Number(e.target.value))
            }
          />
        </div>
      </div>
    </div>
  );
}