
interface Props {
  offset: number;
  onChange: (value: number) => void;
}

export default function SyncSettings({
  offset,
  onChange,
}: Props) {
  return (
    <div className="sync-settings">
      <div className="sync-settings-header">
        <div>
          <span className="sync-settings-label">
            НАЛАШТУВАННЯ ТЕКСТУ
          </span>
          <h3>Синхронізація</h3>
        </div>

        <span className="sync-offset-value">
          {offset > 0 ? "+" : ""}
          {offset.toFixed(1)} с
        </span>
      </div>

      <input
        className="sync-slider"
        type="range"
        min="-5"
        max="5"
        step="0.1"
        value={offset}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-label="Зміщення синхронізації тексту"
      />

      <div className="sync-slider-labels">
        <span>Раніше</span>
        <span>0 с</span>
        <span>Пізніше</span>
      </div>

      <button
        type="button"
        className="sync-reset-button"
        onClick={() => onChange(0)}
        disabled={offset === 0}
      >
        Скинути синхронізацію
      </button>
    </div>
  );
}
