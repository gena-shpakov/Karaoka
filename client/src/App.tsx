
import { useState } from "react";

import KaraokePlayer from "./components/karaoke/KaraokePlayer";
import YouTubePlayer from "./components/karaoke/YouTubePlayer";

import {
  getYouTubeVideoId,
  getTrackName,
  isValidAudioUrl,
} from "./services/media.service";

import {
  searchLyrics,
  selectBestLyrics,
  parseLyrics,
  parseSyncedLyrics,
  parsePlainLyrics,
} from "./services/lyrics.service";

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
      const data = await searchLyrics(
        searchTrackName,
        searchArtistName
      );

      setResults(data);

      const selection = selectBestLyrics(data);

      setLyricsStatus(selection.status);
      setLyricsStatusMessage(selection.message);

      if (selection.result) {
        selectLyrics(selection.result);
      } else {
        setSearchError(
          "Текст не знайдено. Спробуй змінити назву або виконавця."
        );
      }
    } catch {
      setSearchError(
        "Не вдалося виконати пошук. Перевір підключення до інтернету."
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
    const selectedLyrics: KaraokeLine[] = result.syncedLyrics
      ? parseSyncedLyrics(result.syncedLyrics)
      : result.plainLyrics
        ? parsePlainLyrics(result.plainLyrics)
        : [];

    setLyrics(selectedLyrics);

    setLyricsInput(
      result.syncedLyrics || result.plainLyrics || ""
    );

    setTitle(`${result.trackName} — ${result.artistName}`);

    setTrackName(result.trackName);
    setArtistName(result.artistName);
      
    setError("");

    setLyricsStatus(
      result.syncedLyrics
        ? "line-synced"
        : result.plainLyrics
          ? "plain"
          : "not-found"
    );

    setLyricsStatusMessage(
      result.syncedLyrics
        ? "Знайдено синхронізований текст рядків."
        : result.plainLyrics
          ? "Текст знайдено. Потрібна синхронізація."
          : "Текст відсутній."
    );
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

      {/* HERO */}

      <section className="hero">
        <div className="hero-decoration hero-decoration-one" />
        <div className="hero-decoration hero-decoration-two" />

        <span className="hero-label">
          <span className="hero-label-line" />
          ТВОЯ ОСОБИСТА КАРАОКЕ-СЦЕНА
          <span className="hero-label-line" />
        </span>

        <h1>
          Відчуй музику.
          <br />
          <span>Заспівай своє.</span>
        </h1>

        <p>
          Улюблені пісні, знайомі слова та незабутні моменти.
          <br />
          Створи власну музичну атмосферу!
        </p>

        <div className="hero-features">
          <span>
            <span>♫</span> Улюблені хіти
          </span>

          <span>
            <span>♪</span> Синхронізація тексту
          </span>

          <span>
            <span>♥</span> Співай разом
          </span>
        </div>

        <div className="sound-wave" aria-hidden="true">
          {Array.from({ length: 35 }, (_, i) => (
            <span
              key={i}
              style={{
                animationDelay: `${i * 0.045}s`,
                height: `${12 + ((i * 17) % 35)}px`,
              }}
            />
          ))}
        </div>
      </section>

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
                      {result.syncedLyrics
                        ? "Є синхронізований текст"
                        : result.plainLyrics
                          ? "Є звичайний текст"
                          : "Текст відсутній"}
                    </small>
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
