
import { useEffect, useMemo, useRef } from "react";
import type { KaraokeLine } from "../../types/karaoke";

interface Props {
  lyrics: KaraokeLine[];
  currentTime: number;
  syncOffset?: number;
}

export default function KaraokeLyrics({
  lyrics,
  currentTime,
  syncOffset = 0,
}: Props) {
  const activeWordRef = useRef<HTMLSpanElement>(null);

  // Позитивне значення offset затримує текст,
  // негативне — показує його раніше.
  const adjustedTime = currentTime - syncOffset;

  const activeKey = useMemo(() => {
    for (let lineIndex = 0; lineIndex < lyrics.length; lineIndex++) {
      const line = lyrics[lineIndex];

      for (let wordIndex = 0; wordIndex < line.words.length; wordIndex++) {
        const word = line.words[wordIndex];

        if (
          word.end > word.start &&
          adjustedTime >= word.start &&
          adjustedTime < word.end
        ) {
          return `${lineIndex}-${wordIndex}`;
        }
      }
    }

    return null;
  }, [lyrics, adjustedTime]);

  useEffect(() => {
    if (!activeKey || !activeWordRef.current) return;

    activeWordRef.current.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [activeKey]);

  if (lyrics.length === 0) {
    return (
      <div className="lyrics-empty">
        <p>Текст пісні ще не додано</p>
        <span>Додай слова, щоб почати караоке</span>
      </div>
    );
  }

  return (
    <div className="lyrics-container">
      {lyrics.map((line, lineIndex) => {
        const lineHasTiming = line.words.some(
          (word) => word.end > word.start
        );

        const lineActive = line.words.some(
          (word) =>
            word.end > word.start &&
            adjustedTime >= word.start &&
            adjustedTime < word.end
        );

        return (
          <div
            className={[
              "lyrics-line",
              lineActive ? "lyrics-line-active" : "",
              !lineHasTiming ? "lyrics-line-unsynced" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            key={lineIndex}
          >
            {line.words.map((word, wordIndex) => {
              const key = `${lineIndex}-${wordIndex}`;

              const hasTiming = word.end > word.start;

              const active =
                hasTiming &&
                adjustedTime >= word.start &&
                adjustedTime < word.end;

              const passed =
                hasTiming && adjustedTime >= word.end;

              return (
                <span
                  key={key}
                  ref={active ? activeWordRef : null}
                  className={[
                    "lyrics-word",
                    active ? "active" : "",
                    passed ? "passed" : "",
                    !hasTiming ? "unsynced" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  {word.text}{" "}
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
