import { parse as parseYaml } from "yaml";
import type {
  KaraokeLine,
  KaraokeWord,
  LyricsResult,
  LyricsSelection,
} from "../types/karaoke";

const API_URL = "https://lrclib.net/api";

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function cleanTrackName(value: string): string {
  return value
    .replace(/\s*[\[(].*?[\])]\s*/g, " ")
    .replace(/\s*-\s*(single|ep|album).*$/i, "")
    .trim();
}

function calculateScore(
  result: LyricsResult,
  trackName: string,
  artistName: string
): number {
  const track = normalize(cleanTrackName(result.trackName));
  const artist = normalize(result.artistName);

  const requestedTrack = normalize(trackName);
  const requestedArtist = normalize(artistName);

  let score = 0;

  // Відповідність назви композиції
  if (track === requestedTrack) score += 100;
  else if (track.includes(requestedTrack)) score += 60;
  else if (requestedTrack.includes(track)) score += 40;

  // Відповідність виконавця
  if (artist === requestedArtist) score += 100;
  else if (artist.includes(requestedArtist)) score += 50;

  // Якість синхронізації
  if (result.lyricsfile && result.hasWordSync) {
    score += 50;
  } else if (result.syncedLyrics) {
    score += 20;
  } else if (result.plainLyrics) {
    score += 5;
  }

  return score;
}

export async function searchLyrics(
  trackName: string,
  artistName: string
): Promise<LyricsResult[]> {
  const params = new URLSearchParams();

  if (trackName.trim()) {
    params.set("track_name", trackName.trim());
  }

  if (artistName.trim()) {
    params.set("artist_name", artistName.trim());
  }

  const response = await fetch(
    `${API_URL}/search?${params.toString()}`
  );

  if (!response.ok) {
    throw new Error("Помилка пошуку тексту");
  }

  const data: LyricsResult[] = await response.json();

  const filtered = data.filter((result) => {
    const track = normalize(cleanTrackName(result.trackName));
    const artist = normalize(result.artistName);

    const requestedTrack = normalize(trackName);
    const requestedArtist = normalize(artistName);

    const trackMatches =
      !requestedTrack ||
      track === requestedTrack ||
      track.includes(requestedTrack) ||
      requestedTrack.includes(track);

    const artistMatches =
      !requestedArtist ||
      artist === requestedArtist;

    return trackMatches && artistMatches;
  });

  const unique = new Map<string, LyricsResult>();

  filtered
    .sort(
      (a, b) =>
        calculateScore(b, trackName, artistName) -
        calculateScore(a, trackName, artistName)
    )
    .forEach((result) => {
      const key = [
        normalize(cleanTrackName(result.trackName)),
        normalize(result.artistName),
      ].join("|");

      if (!unique.has(key)) {
        unique.set(key, result);
      }
    });

  return Array.from(unique.values()).slice(0, 10);
}

// Визначення готовності тексту
export function selectBestLyrics(
  results: LyricsResult[]
): LyricsSelection {
  if (!results.length) {
    return {
      result: null,
      status: "not-found",
      message: "Текст пісні не знайдено.",
    };
  }

  // Сортуємо результати за якістю синхронізації
  const sorted = [...results].sort((a, b) => {
    const getPriority = (item: LyricsResult) => {
      if (item.lyricsfile && item.hasWordSync) return 3;
      if (item.syncedLyrics) return 2;
      if (item.plainLyrics) return 1;
      return 0;
    };

    return getPriority(b) - getPriority(a);
  });

  const best = sorted[0];

  // Word-sync
  if (best.lyricsfile && best.hasWordSync) {
    const parsedLyrics = parseWordSyncedLyrics(best.lyricsfile);

    if (parsedLyrics.length > 0) {
      return {
        result: best,
        status: "word-synced",
        message: "Знайдено послівну синхронізацію.",
      };
    }
  }

  // Line-sync
  if (best.syncedLyrics) {
    return {
      result: best,
      status: "line-synced",
      message: "Знайдено текст із синхронізацією рядків.",
    };
  }

  // Звичайний текст
  if (best.plainLyrics) {
    return {
      result: best,
      status: "plain",
      message: "Знайдено текст. Потрібна синхронізація.",
    };
  }

  return {
    result: best,
    status: "not-found",
    message: "Для композиції немає доступного тексту.",
  };
}

// Парсинг синхронізованого LRC.
// Зберігаємо часові мітки рядків, не вигадуємо
// часові мітки окремих слів.

export function parseSyncedLyrics(
  input: string
): KaraokeLine[] {
  const entries: { time: number; text: string }[] = [];

  for (const line of input.split(/\r?\n/)) {
    const matches = [
      ...line.matchAll(
        /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g
      ),
    ];

    if (matches.length === 0) continue;

    const text = line
      .replace(/\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g, "")
      .trim();

    if (!text) continue;

    for (const match of matches) {
      const minutes = Number(match[1]);
      const seconds = Number(match[2]);
      const fraction = match[3] ?? "0";

      // [mm:ss.xx] або [mm:ss.xxx]
      const decimal = Number(`0.${fraction}`);

      const time = minutes * 60 + seconds + decimal;

      if (Number.isFinite(time)) {
        entries.push({ time, text });
      }
    }
  }

  entries.sort((a, b) => a.time - b.time);

  return entries.map((entry, index) => {
    const next = entries[index + 1];

    const end = next
      ? Math.max(entry.time + 0.1, next.time)
      : entry.time + 5;

    const word: KaraokeWord = {
      text: entry.text,
      start: entry.time,
      end,
    };

    return { words: [word] };
  });
}


interface WordSyncYaml {
  text?: string;
  start_ms?: number;
}

interface LineSyncYaml {
  text?: string;
  start_ms?: number;
  end_ms?: number;
  words?: WordSyncYaml[];
}

interface LyricsFileYaml {
  lines?: LineSyncYaml[];
}

export function parseWordSyncedLyrics(
  input: string
): KaraokeLine[] {
  try {
    const data = parseYaml(input) as LyricsFileYaml;

    if (!Array.isArray(data?.lines)) {
      return [];
    }

    return data.lines.map((line) => {
      const sourceWords = Array.isArray(line.words)
        ? line.words
        : [];

      const words: KaraokeWord[] = sourceWords
        .filter(
          (word) =>
            typeof word.text === "string" &&
            typeof word.start_ms === "number"
        )
        .map((word, index, allWords) => {
          const start = word.start_ms! / 1000;

          const next = allWords[index + 1];

          const end = next
            ? next.start_ms! / 1000
            : (line.end_ms ?? word.start_ms! + 1000) / 1000;

          return {
            text: word.text!,
            start,
            end: Math.max(start + 0.05, end),
          };
        });

      return { words };
    }).filter((line) => line.words.length > 0);
  } catch (error) {
    console.error("Помилка парсингу word-synced lyrics:", error);
    return [];
  }
}



export function parsePlainLyrics(
  input: string
): KaraokeLine[] {
  return input
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => ({
      words: [{
        text: line.trim(),
        start: 0,
        end: 0,
      }],
    }));
}

export function parseLyrics(
  input: string
): KaraokeLine[] {
  const words: KaraokeWord[] = [];

  for (const line of input.split("\n")) {
    const parts = line.split("|");

    if (parts.length !== 3) continue;

    const start = Number(parts[0]);
    const end = Number(parts[1]);
    const text = parts[2].trim();

    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start < 0 ||
      end <= start ||
      !text
    ) continue;

    words.push({ text, start, end });
  }

  words.sort((a, b) => a.start - b.start);

  return words.map((word) => ({ words: [word] }));
}
