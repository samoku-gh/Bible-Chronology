import type { Era, Precision, TimelineEvent } from '../types';

interface DetailPanelProps {
  event: TimelineEvent | null;
  era: Era | null;
  currentIndex: number;
  totalCount: number;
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

export function DetailPanel({
  event,
  era,
  currentIndex,
  totalCount,
  onPrev,
  onNext,
}: DetailPanelProps) {
  if (!event) {
    return (
      <aside className="detail-panel empty">
        <p>Выберите событие на таймлайне, чтобы увидеть подробности и ссылку на источник.</p>
      </aside>
    );
  }

  return (
    <aside className="detail-panel" aria-label="Карточка события">
      <div className="detail-top">
        {era && (
          <span
            className="detail-era-badge"
            style={{ background: era.color }}
          >
            {era.name}
          </span>
        )}
        <span className="detail-counter">
          {currentIndex + 1} / {totalCount}
        </span>
      </div>

      <h2 className="detail-date">{event.dateLabel}</h2>
      <p className="detail-precision">{PRECISION_NAMES[event.precision]}</p>
      <h3 className="detail-title">{event.title}</h3>

      {event.summary && <p className="detail-summary">{event.summary}</p>}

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
    </aside>
  );
}
