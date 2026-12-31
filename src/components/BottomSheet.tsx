import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { Era, Precision, TimelineEvent } from '../types';

interface BottomSheetProps {
  event: TimelineEvent;
  era: Era | null;
  currentIndex: number;
  totalCount: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

const PRECISION_NAMES: Record<Precision, string> = {
  exact: 'Точная дата по wol.jw.org',
  approx: 'Приблизительная дата («около»)',
  before: 'Не позднее указанной даты («до»)',
  after: 'После указанной даты («после»)',
  range: 'Временной диапазон',
};

const SNAP_LOW = 34;   // % of viewport height
const SNAP_MID = 58;
const SNAP_HIGH = 88;
const CLOSE_THRESHOLD = 18;

export function BottomSheet({
  event,
  era,
  currentIndex,
  totalCount,
  onClose,
  onPrev,
  onNext,
}: BottomSheetProps) {
  const [heightVh, setHeightVh] = useState<number>(SNAP_LOW);
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ y: number; startVh: number } | null>(null);

  // Reset to comfortable peek height only when switching from closed -> open
  useEffect(() => {
    setHeightVh((h) => (h < SNAP_LOW ? SNAP_LOW : h));
  }, [event.id]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { y: e.clientY, startVh: heightVh };
    setDragging(true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const deltaY = dragStartRef.current.y - e.clientY;
    const deltaVh = (deltaY / window.innerHeight) * 100;
    const next = Math.max(10, Math.min(92, dragStartRef.current.startVh + deltaVh));
    setHeightVh(next);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragStartRef.current = null;
    setDragging(false);

    if (heightVh < CLOSE_THRESHOLD) {
      onClose();
      return;
    }

    const snaps = [SNAP_LOW, SNAP_MID, SNAP_HIGH];
    const nearest = snaps.reduce((best, curr) =>
      Math.abs(curr - heightVh) < Math.abs(best - heightVh) ? curr : best
    );
    setHeightVh(nearest);
  };

  return (
    <section
      className={`bottom-sheet ${dragging ? 'dragging' : ''}`}
      style={{ height: `${heightVh}dvh` }}
      role="dialog"
      aria-label="Подробности события"
    >
      <div
        className="sheet-handle-area"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        role="slider"
        aria-label="Потяните, чтобы изменить высоту панели"
        aria-valuemin={SNAP_LOW}
        aria-valuemax={SNAP_HIGH}
        aria-valuenow={Math.round(heightVh)}
        tabIndex={0}
      >
        <div className="sheet-handle" />
      </div>

      <div className="sheet-header">
        <div className="sheet-meta-row">
          {era && (
            <span className="detail-era-badge" style={{ background: era.color }}>
              {era.name}
            </span>
          )}
          <span className="detail-counter">
            {currentIndex + 1} / {totalCount}
          </span>
        </div>
        <button
          type="button"
          className="sheet-close"
          onClick={onClose}
          aria-label="Закрыть карточку"
        >
          ×
        </button>
      </div>

      <div className="sheet-body">
        <h2 className="detail-date">{event.dateLabel}</h2>
        <p className="detail-precision">{PRECISION_NAMES[event.precision]}</p>
        <h3 className="detail-title">{event.title}</h3>

        {event.scriptures.length > 0 && (
          <div className="detail-section">
            <h4>Стихи из Библии</h4>
            <ul className="scripture-list">
              {event.scriptures.map((ref) => (
                <li key={ref}>{ref}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="detail-section">
          <h4>Источник</h4>
          <a
            className="source-link"
            href={event.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {event.sourceTitle} ↗
          </a>
        </div>

        <div className="detail-nav">
          <button
            type="button"
            className="nav-btn"
            disabled={currentIndex <= 0}
            onClick={onPrev}
          >
            ← Назад
          </button>
          <button
            type="button"
            className="nav-btn"
            disabled={currentIndex < 0 || currentIndex >= totalCount - 1}
            onClick={onNext}
          >
            Далее →
          </button>
        </div>
      </div>
    </section>
  );
}
