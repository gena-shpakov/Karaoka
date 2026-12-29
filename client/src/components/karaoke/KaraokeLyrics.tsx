
import { useEffect, useMemo, useRef } from "react";
import type { KaraokeLine } from "../../types/karaoke";

interface Props {
  lyrics: KaraokeLine[];
  currentTime: number;
  syncOffset?: number;
  videoId?: string;
}

export default function KaraokeLyrics({
  lyrics,
  currentTime,
  syncOffset = 0,
  videoId,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeWordRef = useRef<HTMLSpanElement>(null);
  const previousActiveKey = useRef<string | null>(null);

  // Автоматична поправка для конкретного відео
  const videoOffset = videoId === "oorVWW9ywG0" ? 39 : 0;

  const adjustedTime = currentTime - videoOffset - syncOffset;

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

  // Автоматичне прокручування активного слова
  useEffect(() => {
    if (activeKey === previousActiveKey.current) return;

    previousActiveKey.current = activeKey;

    const container = containerRef.current;
    const activeWord = activeWordRef.current;

    if (!container || !activeWord || !activeKey) return;

    const containerRect = container.getBoundingClientRect();
    const wordRect = activeWord.getBoundingClientRect();

    const targetPosition =
      container.scrollTop +
      wordRect.top -
      containerRect.top -
      container.clientHeight / 2 +
      wordRect.height / 2;

    container.scrollTo({
      top: targetPosition,
      behavior: "auto",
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
    <div className="lyrics-container" ref={containerRef}>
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
