import { useState } from 'react';
import type { ScaleMode } from '../types';

interface ToolsFabProps {
  scaleMode: ScaleMode;
  onScaleModeChange: (mode: ScaleMode) => void;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  hidden?: boolean;
}

export function ToolsFab({
  scaleMode,
  onScaleModeChange,
  zoom,
  onZoomChange,
  hidden = false,
}: ToolsFabProps) {
  const [open, setOpen] = useState(false);

  if (hidden) return null;

  const maxZoom = scaleMode === 'proportional' ? 20 : 4;
  const step = scaleMode === 'proportional' ? 0.5 : 0.25;

  return (
    <div className="tools-fab-wrap">
      {open && (
        <div className="tools-popover" role="dialog" aria-label="Настройки таймлайна">
          <div className="tools-row">
            <span className="tools-label">Режим шкалы</span>
            <div className="segmented">
              <button
                type="button"
                className={scaleMode === 'even' ? 'seg-btn active' : 'seg-btn'}
                onClick={() => {
                  onScaleModeChange('even');
                  onZoomChange(1);
                }}
              >
                Равномерно
              </button>
              <button
                type="button"
                className={scaleMode === 'proportional' ? 'seg-btn active' : 'seg-btn'}
                onClick={() => {
                  onScaleModeChange('proportional');
                  onZoomChange(1);
                }}
              >
                По годам
              </button>
            </div>
          </div>

          <div className="tools-row">
            <span className="tools-label">Масштаб: {Math.round(zoom * 100)}%</span>
            <div className="zoom-control">
              <button
                type="button"
                className="zoom-btn"
                onClick={() => onZoomChange(Math.max(0.5, +(zoom - step).toFixed(2)))}
                aria-label="Уменьшить масштаб"
              >
                −
              </button>
              <input
                type="range"
                min={0.5}
                max={maxZoom}
                step={scaleMode === 'proportional' ? 0.25 : 0.05}
                value={Math.min(zoom, maxZoom)}
                onChange={(e) => onZoomChange(parseFloat(e.target.value))}
                className="zoom-slider"
                aria-label="Ползунок масштаба"
              />
              <button
                type="button"
                className="zoom-btn"
                onClick={() => onZoomChange(Math.min(maxZoom, +(zoom + step).toFixed(2)))}
                aria-label="Увеличить масштаб"
              >
                +
              </button>
            </div>
          </div>

          <button
            type="button"
            className="tools-reset-btn"
            onClick={() => onZoomChange(1)}
          >
            Сбросить масштаб (100%)
          </button>
          <p className="tools-hint">
            В режиме «По годам» нажмите на группу событий или раздвиньте двумя пальцами
          </p>
        </div>
      )}

      <button
        type="button"
        className={`fab-circle tools-trigger ${open ? 'open' : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Закрыть инструменты' : 'Инструменты и настройки'}
        title="Инструменты"
      >
        {open ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <line x1="6" y1="6" x2="18" y2="18" />
            <line x1="18" y1="6" x2="6" y2="18" />
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="4" y1="8" x2="20" y2="8" />
            <line x1="4" y1="16" x2="20" y2="16" />
            <circle cx="9" cy="8" r="2.5" fill="var(--surface)" />
            <circle cx="15" cy="16" r="2.5" fill="var(--surface)" />
          </svg>
        )}
      </button>
    </div>
  );
}
