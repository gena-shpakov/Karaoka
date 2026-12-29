
import { useState } from "react";

import KaraokePlayer from "./components/karaoke/KaraokePlayer";
import YouTubePlayer from "./components/karaoke/YouTubePlayer";

import {
  getYouTubeVideoId,
  getTrackName,
  isValidAudioUrl,
} from "./services/media.service";

import {
  selectBestLyrics,
  parseLyrics,
  parseSyncedLyrics,
  parsePlainLyrics,
  parseWordSyncedLyrics,
} from "./services/lyrics.service";

import { smartSearchLyrics } from "./services/search.service";

import type {
  LyricsResult,
  KaraokeLine,
  LyricsStatus,
} from "./types/karaoke";

import "./styles/karaoke.css";

function App() {
  const [audioUrl, setAudioUrl] = useState("");
  const [title, setTitle] = useState("");

  const [youtubeVideoId, setYoutubeVideoId] =
    useState<string | null>(null);

  const [lyricsInput, setLyricsInput] = useState("");
  const [lyrics, setLyrics] = useState<KaraokeLine[]>([]);

  const [lyricsStatus, setLyricsStatus] =
    useState<LyricsStatus>("not-found");

  const [lyricsStatusMessage, setLyricsStatusMessage] =
    useState("");

  const [trackName, setTrackName] = useState("");
  const [artistName, setArtistName] = useState("");

  const [results, setResults] = useState<LyricsResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  // =====================================
  // ПОШУК ТЕКСТУ
  // =====================================

  // =====================================
// РОЗУМНИЙ ПОШУК ТЕКСТУ
// =====================================

const handleSearchLyrics = async (
  searchTrackName = trackName,
  searchArtistName = artistName
) => {
  if (!searchTrackName.trim() && !searchArtistName.trim()) {
    setSearchError("Введи назву пісні або виконавця.");
    return;
  }

  setSearching(true);
  setSearchError("");
  setResults([]);

  try {
    // Використовуємо новий багаторівневий пошук
    const data = await smartSearchLyrics({
      trackName: searchTrackName,
      artistName: searchArtistName,
    });

    console.log("SMART SEARCH RESULTS:", data);

    setResults(data);

    console.log("LYRICS CANDIDATES:", data.map((item) => ({
  trackName: item.trackName,
  artistName: item.artistName,
  hasWordSync: item.hasWordSync,
  duration: item.duration,
  firstWord: item.lyricsfile
    ? parseWordSyncedLyrics(item.lyricsfile)[0]?.words[0]
    : null,
})));

    // Визначаємо найкращий результат
    const selection = selectBestLyrics(data);

    if (selection.result?.lyricsfile) {
  const parsed = parseWordSyncedLyrics(
    selection.result.lyricsfile
  );

  console.table(
    parsed.slice(0, 5).flatMap((line) =>
      line.words.map((word) => ({
        word: word.text,
        start: word.start.toFixed(2),
        end: word.end.toFixed(2),
      }))
    )
  );
}

    if (selection.result) {
      selectLyrics(selection.result);
    } else {
      setLyricsStatus("not-found");
      setLyricsStatusMessage("Текст пісні не знайдено.");

      setSearchError(
        "Не вдалося знайти текст. Спробуй іншу назву або виконавця."
      );
    }
  } catch (err) {
    console.error("SMART SEARCH ERROR:", err);

    setSearchError(
      err instanceof Error
        ? err.message
        : "Не вдалося виконати пошук. Перевір підключення до інтернету."
    );
  } finally {
    setSearching(false);
  }
};

  // =====================================
  // ОТРИМАННЯ ІНФОРМАЦІЇ З YOUTUBE
  // =====================================

  const handleYouTubeInfo = (info: {
    title: string;
    author: string;
  }) => {
    const cleanedTitle = info.title
      .replace(/\(official\s*(music\s*)?video\)/gi, "")
      .replace(/\(official\s*audio\)/gi, "")
      .replace(/\(lyrics?\)/gi, "")
      .replace(/\[official.*?\]/gi, "")
      .replace(/\(4k\)/gi, "")
      .replace(/\(hd\)/gi, "")
      .trim();

    const parts = cleanedTitle.split(/\s[-–—]\s/);

    let detectedArtist = "";
    let detectedTrack = cleanedTitle;

    if (parts.length >= 2) {
      detectedArtist = parts[0].trim();
      detectedTrack = parts.slice(1).join(" - ").trim();
    }

    setTrackName(detectedTrack);
    setArtistName(detectedArtist);
    setTitle(cleanedTitle);

    void handleSearchLyrics(detectedTrack, detectedArtist);
  };

  // =====================================
  // ВИБІР ЗНАЙДЕНОЇ КОМПОЗИЦІЇ
  // =====================================

  const selectLyrics = (result: LyricsResult) => {
  let selectedLyrics: KaraokeLine[] = [];
  let selectedStatus: LyricsStatus = "not-found";
  let selectedMessage = "Текст відсутній.";

  // 1. Пріоритет — послівна синхронізація
  if (result.lyricsfile && result.hasWordSync) {
    const wordLyrics = parseWordSyncedLyrics(result.lyricsfile);

    if (wordLyrics.length > 0) {
      selectedLyrics = wordLyrics;
      selectedStatus = "word-synced";
      selectedMessage = "Знайдено послівну синхронізацію.";
    }
  }

  // 2. Якщо word-sync недоступний — синхронізація рядків
  if (
    selectedLyrics.length === 0 &&
    result.syncedLyrics
  ) {
    selectedLyrics = parseSyncedLyrics(result.syncedLyrics);
    selectedStatus = "line-synced";
    selectedMessage = "Знайдено синхронізований текст рядків.";
  }

  // 3. Звичайний текст без часових міток
  if (
    selectedLyrics.length === 0 &&
    result.plainLyrics
  ) {
    selectedLyrics = parsePlainLyrics(result.plainLyrics);
    selectedStatus = "plain";
    selectedMessage = "Текст знайдено. Потрібна синхронізація.";
  }

  setLyrics(selectedLyrics);

  setLyricsInput(
    result.syncedLyrics || result.plainLyrics || ""
  );

  setTitle(`${result.trackName} — ${result.artistName}`);

  setTrackName(result.trackName);
  setArtistName(result.artistName);

  setError("");

  setLyricsStatus(selectedStatus);
  setLyricsStatusMessage(selectedMessage);
};

  // =====================================
  // ЗАВАНТАЖЕННЯ КОМПОЗИЦІЇ
  // =====================================

  const loadTrack = () => {
    const videoId = getYouTubeVideoId(audioUrl);

    if (videoId) {
      setYoutubeVideoId(videoId);
      setTitle("YouTube Karaoke");
      setReady(true);
      setError("");
      setSearchError("");
      setResults([]);
      return;
    }

    if (!isValidAudioUrl(audioUrl)) {
      setError("Введи правильне посилання на музику.");
      return;
    }

    setYoutubeVideoId(null);
    setTitle(getTrackName(audioUrl));

    if (lyricsInput.trim()) {
      if (lyricsInput.includes("|")) {
        setLyrics(parseLyrics(lyricsInput));
      } else if (lyricsInput.includes("[")) {
        setLyrics(parseSyncedLyrics(lyricsInput));
      } else {
        setLyrics(parsePlainLyrics(lyricsInput));
      }
    }

    setReady(true);
    setError("");
    setSearchError("");
  };

  // =====================================
  // ОНОВЛЕННЯ ТЕКСТУ
  // =====================================

  const updateLyrics = () => {
    if (!lyricsInput.trim()) {
      setLyrics([]);
      setLyricsStatus("not-found");
      setLyricsStatusMessage("Текст пісні не введено.");
      return;
    }

    if (lyricsInput.includes("|")) {
      setLyrics(parseLyrics(lyricsInput));
      setLyricsStatus("word-synced");
      setLyricsStatusMessage("Використовуються власні часові мітки.");
    } else if (lyricsInput.includes("[")) {
      setLyrics(parseSyncedLyrics(lyricsInput));
      setLyricsStatus("line-synced");
      setLyricsStatusMessage("Використовуються часові мітки рядків.");
    } else {
      setLyrics(parsePlainLyrics(lyricsInput));
      setLyricsStatus("plain");
      setLyricsStatusMessage("Звичайний текст без часових міток.");
    }

    setError("");
  };

  // =====================================
  // ВІДОБРАЖЕННЯ
  // =====================================

  return (
    <main className="app">

      {/* HEADER */}

      <header className="navbar">
        <a className="logo" href="/">
          <span className="logo-note">♫</span>
          <span className="logo-name">KARAOKE</span>
          <span className="logo-ua">UA</span>
        </a>

        <div className="navbar-right">
          <span className="live-indicator">
            <span className="live-dot" />
            Музика об'єднує
          </span>

          <span className="navbar-caption">
            ТВОЯ МУЗИКА · ТВОЯ СЦЕНА
          </span>
        </div>
      </header>

      {/* MAIN WORKSPACE */}

      <section className="karaoke-workspace">

        {/* LEFT: PLAYER */}

        <div className="workspace-player">

          {ready && youtubeVideoId ? (
            <YouTubePlayer
              videoId={youtubeVideoId}
              title={title}
              lyrics={lyrics}
              onVideoInfo={handleYouTubeInfo}
            />
          ) : ready ? (
            <KaraokePlayer
              audioUrl={audioUrl}
              title={title}
              lyrics={lyrics}
            />
          ) : (
            <div className="player-placeholder">
              <div className="placeholder-icon">♫</div>

              <h2>Твоя музична сцена</h2>

              <p>
                Встав посилання на улюблену композицію
                та починай караоке!
              </p>
            </div>
          )}

        </div>

        {/* RIGHT: SETTINGS */}

        <div className="workspace-settings">
          <section className="setup-card">

            <div className="section-heading">
              <span className="section-icon">♫</span>

              <div>
                <h2>Налаштування</h2>
                <p>
                  Підготуй композицію до виконання
                </p>
              </div>
            </div>

            {/* MUSIC URL */}

            <div className="form-section">
              <label htmlFor="audio-url">
                Посилання на музику
              </label>

              <input
                id="audio-url"
                type="url"
                placeholder="YouTube або MP3 посилання"
                value={audioUrl}
                onChange={(e) => {
                  setAudioUrl(e.target.value);
                  setReady(false);
                  setError("");
                }}
              />

              <button
                className="primary-button"
                onClick={loadTrack}
              >
                Завантажити композицію
              </button>
            </div>

            <div className="settings-divider" />

            {/* LYRICS SEARCH */}

            <div className="lyrics-search">
              <h3>Знайти текст пісні</h3>

              <label htmlFor="track-name">
                Назва пісні
              </label>

              <input
                id="track-name"
                type="text"
                placeholder="Введи назву пісні"
                value={trackName}
                onChange={(e) => setTrackName(e.target.value)}
              />

              <label htmlFor="artist-name">
                Виконавець
              </label>

              <input
                id="artist-name"
                type="text"
                placeholder="Введи ім'я виконавця"
                value={artistName}
                onChange={(e) => setArtistName(e.target.value)}
              />

              <button
                className="primary-button"
                onClick={() => handleSearchLyrics()}
                disabled={searching}
              >
                {searching ? (
                  <>
                    <span className="button-spinner" />
                    Шукаємо текст...
                  </>
                ) : (
                  "Знайти текст"
                )}
              </button>

              {searchError && (
                <p className="error-message">
                  {searchError}
                </p>
              )}

              {/* LYRICS STATUS */}

              {lyricsStatusMessage && (
                <div
                  className={`lyrics-status ${lyricsStatus}`}
                >
                  <strong>
                    {lyricsStatus === "line-synced"
                      ? "✓ Синхронізований текст"
                      : lyricsStatus === "word-synced"
                        ? "✓ Синхронізований текст"
                        : lyricsStatus === "plain"
                          ? "Текст знайдено"
                          : "Текст відсутній"}
                  </strong>

                  <span>{lyricsStatusMessage}</span>
                </div>
              )}

              {/* SEARCH RESULTS */}

              <div className="search-results">
                {results.map((result) => (
                  <button
                    key={result.id}
                    className="search-result"
                    onClick={() => selectLyrics(result)}
                  >
                    <strong>{result.trackName}</strong>

                    <span>{result.artistName}</span>

                    <small>
                      {result.lyricsfile && result.hasWordSync
                        ? "✓ Послівна синхронізація"
                        : result.syncedLyrics
                          ? "✓ Синхронізація рядків"
                          : result.plainLyrics
                            ? "Звичайний текст"
                            : "Текст відсутній"}
                    </small>

                    {result.duration > 0 && (
                      <small>
                        Тривалість: {Math.floor(result.duration / 60)}:
                        {String(result.duration % 60).padStart(2, "0")}
                      </small>
                    )}
                  </button>
  ))}
</div>
            </div>

            <div className="settings-divider" />

            {/* LYRICS EDITOR */}

            <div className="lyrics-editor">
              <label htmlFor="lyrics">
                Текст пісні
              </label>

              <textarea
                id="lyrics"
                rows={9}
                placeholder="Введи або знайди текст пісні..."
                value={lyricsInput}
                onChange={(e) => setLyricsInput(e.target.value)}
              />

              <button
                className="secondary-button"
                onClick={updateLyrics}
              >
                Оновити текст
              </button>
            </div>

            {/* GENERAL ERROR */}

            {error && (
              <p className="error-message">
                {error}
              </p>
            )}

          </section>
        </div>
      </section>

      {/* FOOTER */}

      <footer className="site-footer">
        <div className="footer-logo">
          <span>♫</span> KARAOKE UA
        </div>

        <p>
          Створено для тих, хто любить музику.
        </p>

        <span className="footer-copy">
          © 2026 KARAOKE UA · ЗІБРАНО З ЛЮБОВ'Ю ДО МУЗИКИ
        </span>
      </footer>

    </main>
  );
}

export default App;
