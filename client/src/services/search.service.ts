
import type { LyricsResult } from "../types/karaoke";

const API_URL = "https://lrclib.net/api";

interface SearchOptions {
  trackName: string;
  artistName: string;
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

// Очищення назви композиції
function cleanTrackName(value: string): string {
  return value
    .replace(/\(.*?\)|\[.*?\]/g, " ")
    .replace(/\s*-\s*(official|lyrics|audio).*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Створення альтернативних запитів
function createSearchVariants(options: SearchOptions) {
  const track = cleanTrackName(options.trackName);
  const artist = options.artistName.trim();

  return [
    { track, artist },
    { track, artist: "" },
    { track: options.trackName.trim(), artist },
  ].filter(
    (item, index, array) =>
      item.track &&
      !array.slice(0, index).some(
        (previous) =>
          normalize(previous.track) === normalize(item.track) &&
          normalize(previous.artist) === normalize(item.artist)
      )
  );
}

// Оцінювання відповідності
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

  if (track === requestedTrack) score += 100;
  else if (track.includes(requestedTrack)) score += 60;
  else if (requestedTrack.includes(track)) score += 40;

  if (requestedArtist) {
    if (artist === requestedArtist) score += 100;
    else if (artist.includes(requestedArtist)) score += 50;
  }

  if (result.lyricsfile && result.hasWordSync) score += 50;
  else if (result.syncedLyrics) score += 20;
  else if (result.plainLyrics) score += 5;

  return score;
}

// Один запит до LRCLIB
async function requestLyrics(
  trackName: string,
  artistName: string
): Promise<LyricsResult[]> {
  const params = new URLSearchParams();

  if (trackName) params.set("track_name", trackName);
  if (artistName) params.set("artist_name", artistName);

  const response = await fetch(
    `${API_URL}/search?${params.toString()}`
  );

  if (response.status === 429) {
    throw new Error("Забагато запитів. Спробуй трохи пізніше.");
  }

  if (!response.ok) {
    throw new Error(`Помилка LRCLIB: ${response.status}`);
  }

  return response.json();
}

// Основний пошук
export async function smartSearchLyrics(
  options: SearchOptions
): Promise<LyricsResult[]> {
  if (!options.trackName.trim() && !options.artistName.trim()) {
    throw new Error("Введи назву пісні або виконавця.");
  }

  const variants = createSearchVariants(options);

  const responses = await Promise.allSettled(
    variants.map((variant) =>
      requestLyrics(variant.track, variant.artist)
    )
  );

  const allResults = responses
    .filter(
      (response): response is PromiseFulfilledResult<LyricsResult[]> =>
        response.status === "fulfilled"
    )
    .flatMap((response) => response.value);

  if (allResults.length === 0) {
    const failed = responses.find(
      (response) => response.status === "rejected"
    );

    if (failed?.status === "rejected") {
      throw failed.reason;
    }

    return [];
  }

  // Видалення дублікатів
  const unique = new Map<string, LyricsResult>();

  for (const result of allResults) {
    const key = [
      normalize(cleanTrackName(result.trackName)),
      normalize(result.artistName),
      result.duration,
    ].join("|");

    const existing = unique.get(key);

    if (
      !existing ||
      calculateScore(
        result,
        options.trackName,
        options.artistName
      ) >
        calculateScore(
          existing,
          options.trackName,
          options.artistName
        )
    ) {
      unique.set(key, result);
    }
  }

  // Сортування за відповідністю
  return Array.from(unique.values())
    .sort(
      (a, b) =>
        calculateScore(b, options.trackName, options.artistName) -
        calculateScore(a, options.trackName, options.artistName)
    )
    .slice(0, 20);
}
