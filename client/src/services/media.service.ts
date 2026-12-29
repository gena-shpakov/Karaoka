export function isValidAudioUrl(value: string): boolean {
  try {
    const url = new URL(value);

    return (
      ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

export function getTrackName(value: string): string {
  try {
    const url = new URL(value);
    const filename = url.pathname.split("/").pop();

    return filename || "Моя композиція";
  } catch {
    return "Моя композиція";
  }
}

// Визначення YouTube URL
export function getYouTubeVideoId(value: string): string | null {
  try {
    const url = new URL(value);

    const host = url.hostname.toLowerCase().replace(/^www\./, "");

    if (host === "youtu.be") {
      return url.pathname.split("/").filter(Boolean)[0] || null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com"
    ) {
      if (url.pathname === "/watch") {
        return url.searchParams.get("v");
      }

      const match = url.pathname.match(
        /^\/(embed|shorts|live)\/([a-zA-Z0-9_-]{11})/
      );

      return match?.[2] ?? null;
    }

    return null;
  } catch {
    return null;
  }
}