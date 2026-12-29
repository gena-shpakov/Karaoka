export interface KaraokeWord {
  text: string;
  start: number;
  end: number;
}

export interface KaraokeLine {
  words: KaraokeWord[];
}

export interface KaraokeTrack {
  title: string;
  artist?: string;
  audioUrl: string;
  lyrics: KaraokeLine[];
}

export interface LyricsResult {
  id: number;
  trackName: string;
  artistName: string;
  albumName: string;
  duration: number;
  instrumental: boolean;
  plainLyrics: string | null;
  syncedLyrics: string | null;
}

export type LyricsStatus =
  | "word-synced"
  | "line-synced"
  | "plain"
  | "not-found";

export interface LyricsSelection {
  result: LyricsResult | null;
  status: LyricsStatus;
  message: string;
}

export interface LyricsResult {
  id: number;
  trackName: string;
  artistName: string;
  albumName: string;
  duration: number;
  instrumental: boolean;
  plainLyrics: string | null;
  syncedLyrics: string | null;
  lyricsfile?: string | null;
  hasWordSync?: boolean;
}