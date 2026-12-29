import { useEffect, useRef } from "react";
import type { KaraokeLine } from "../../types/karaoke";

interface Props {
  lyrics: KaraokeLine[];
  currentTime: number;
}

export default function KaraokeLyrics({
  lyrics,
  currentTime,
}: Props) {
  const activeWordRef = useRef<HTMLSpanElement>(null);

  const activeKey = lyrics
    .flatMap((line, lineIndex) =>
      line.words.map((word, wordIndex) => ({
        key: `${lineIndex}-${wordIndex}`,
        start: word.start,
        end: word.end,
      }))
    )
    .find((word) =>
      currentTime >= word.start &&
      currentTime < word.end
    )?.key;

  useEffect(() => {
    activeWordRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [activeKey]);

  if (lyrics.length === 0) {
    return (
      <div className="lyrics-empty">
        <p>Текст пісні ще не додано</p>
        <span>Додай слова, щоб почати караоке 🎤</span>
      </div>
    );
  }

  return (
    <div className="lyrics-container">
      {lyrics.map((line, lineIndex) => (
        <div className="lyrics-line" key={lineIndex}>
          {line.words.map((word, wordIndex) => {
            const active =
              currentTime >= word.start &&
              currentTime < word.end;

            const passed = currentTime >= word.end;

            return (
              <span
                key={`${lineIndex}-${wordIndex}`}
                ref={active ? activeWordRef : null}
                className={[
                  "lyrics-word",
                  active ? "active" : "",
                  passed ? "passed" : "",
                ].join(" ")}
              >
                {word.text}{" "}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}