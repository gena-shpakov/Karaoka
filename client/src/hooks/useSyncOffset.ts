
import { useEffect, useState } from "react";

interface SyncState {
  key: string;
  offset: number;
}

function readOffset(key: string): number {
  try {
    const saved = localStorage.getItem(`karaoke-sync:${key}`);

    if (saved === null) return 0;

    const value = Number(saved);

    if (!Number.isFinite(value)) return 0;

    return Math.min(60, Math.max(-60, value));
  } catch {
    return 0;
  }
}

export default function useSyncOffset(trackKey: string) {
  const [state, setState] = useState<SyncState>(() => ({
    key: trackKey,
    offset: readOffset(trackKey),
  }));

  const offset =
    state.key === trackKey
      ? state.offset
      : readOffset(trackKey);

  useEffect(() => {
    if (state.key !== trackKey) {
      setState({
        key: trackKey,
        offset: readOffset(trackKey),
      });
      return;
    }

    try {
      localStorage.setItem(
        `karaoke-sync:${trackKey}`,
        String(state.offset)
      );
    } catch {
      // Збереження недоступне — плеєр продовжує працювати.
    }
  }, [trackKey, state]);

  const setOffset = (value: number) => {
    const normalized = Math.min(60, Math.max(-60, value));

    setState({
      key: trackKey,
      offset: normalized,
    });
  };

  return [offset, setOffset] as const;
}
