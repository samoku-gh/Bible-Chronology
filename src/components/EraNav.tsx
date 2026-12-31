import type { Era, ScaleMode } from '../types';

interface EraNavProps {
  eras: Era[];
  selectedEraId: string | null;
  onSelectEra: (id: string | null) => void;
  scaleMode: ScaleMode;
  onScaleModeChange: (mode: ScaleMode) => void;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  totalCount: number;
}

export function EraNav({
  eras,
  selectedEraId,
  onSelectEra,
  scaleMode,
  onScaleModeChange,
  zoom,
  onZoomChange,
  totalCount,
}: EraNavProps) {
  return (
    <section className="toolbar" aria-label="Фильтры и масштаб">
      <div className="era-pills">
        <button
          type="button"
          className={selectedEraId === null ? 'era-pill active' : 'era-pill'}
          onClick={() => onSelectEra(null)}
        >
          Все эпохи ({totalCount})
        </button>
        {eras.map((era) => (
          <button
            key={era.id}
            type="button"
            className={selectedEraId === era.id ? 'era-pill active' : 'era-pill'}
            style={{ '--era-color': era.color } as React.CSSProperties}
            onClick={() => onSelectEra(era.id)}
            title={era.rangeLabel}
          >
            <span className="era-swatch" style={{ background: era.color }} />
            {era.name}
          </button>
        ))}
      </div>

      <div className="scale-controls">
        <div className="segmented">
          <button
            type="button"
            className={scaleMode === 'even' ? 'seg-btn active' : 'seg-btn'}
            onClick={() => onScaleModeChange('even')}
            title="Равномерный шаг для удобного чтения"
          >
            Равномерно
          </button>
          <button
            type="button"
            className={scaleMode === 'proportional' ? 'seg-btn active' : 'seg-btn'}
            onClick={() => onScaleModeChange('proportional')}
            title="Реальный временной масштаб"
          >
            По годам
          </button>
        </div>

        <div className="zoom-control" aria-label="Масштаб таймлайна">
          <button
            type="button"
            className="zoom-btn"
            onClick={() => onZoomChange(Math.max(0.75, +(zoom - 0.25).toFixed(2)))}
            aria-label="Уменьшить масштаб"
          >
            −
          </button>
          <span className="zoom-label">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            className="zoom-btn"
            onClick={() => onZoomChange(Math.min(3, +(zoom + 0.25).toFixed(2)))}
            aria-label="Увеличить масштаб"
          >
            +
          </button>
        </div>
      </div>
    </section>
  );
}
