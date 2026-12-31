import { useEffect, useMemo, useRef } from 'react';
import type { Era, Precision, ScaleMode, TimelineEvent } from '../types';

interface TimelineProps {
  events: TimelineEvent[];
  eraMap: Map<string, Era>;
  selectedEventId: string | null;
  onSelectEvent: (id: string) => void;
  scaleMode: ScaleMode;
  zoom: number;
}

const PRECISION_LABELS: Record<Precision, string> = {
  exact: 'точная дата',
  approx: 'около',
  before: 'до',
  after: 'после',
  range: 'период',
};

export function Timeline({
  events,
  eraMap,
  selectedEventId,
  onSelectEvent,
  scaleMode,
  zoom,
}: TimelineProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  useEffect(() => {
    if (!selectedEventId) return;
    const node = itemRefs.current.get(selectedEventId);
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [selectedEventId]);

  const layout = useMemo(() => {
    if (events.length === 0) return { width: 800, positions: [] as { event: TimelineEvent; x: number; lane: number }[] };

    const paddingX = 110;
    if (scaleMode === 'even') {
      const step = 200 * zoom;
      const width = Math.max(800, paddingX * 2 + (events.length - 1) * step);
      const positions = events.map((event, idx) => ({
        event,
        x: paddingX + idx * step,
        lane: idx % 2,
      }));
      return { width, positions };
    }

    const minYear = Math.min(...events.map((e) => e.yearStart));
    const maxYear = Math.max(...events.map((e) => e.yearEnd ?? e.yearStart));
    const span = Math.max(10, maxYear - minYear);
    const width = Math.max(1200, 3200 * zoom);
    const usable = width - paddingX * 2;
    const positions = events.map((event, idx) => ({
      event,
      x: paddingX + ((event.yearStart - minYear) / span) * usable,
      lane: idx % 3,
    }));
    return { width, positions };
  }, [events, scaleMode, zoom]);

  if (events.length === 0) {
    return (
      <section className="timeline-card empty-state">
        <p>По вашему запросу событий не найдено.</p>
      </section>
    );
  }

  return (
    <section className="timeline-card" aria-label="Интерактивный таймлайн">
      <div className="timeline-scroll" ref={scrollRef}>
        <div className="timeline-canvas" style={{ width: `${layout.width}px` }}>
          <div className="lane-label lane-label-top">События</div>

          <div className="events-layer">
            {layout.positions.map(({ event, x, lane }) => {
              const era = eraMap.get(event.eraId);
              const color = era?.color ?? '#64748b';
              const isSelected = event.id === selectedEventId;
              const topOffset = scaleMode === 'even' ? (lane === 0 ? 30 : 122) : 24 + lane * 86;
              return (
                <button
                  key={event.id}
                  type="button"
                  ref={(el) => {
                    if (el) itemRefs.current.set(event.id, el);
                    else itemRefs.current.delete(event.id);
                  }}
                  className={`event-node ${isSelected ? 'selected' : ''} precision-${event.precision}`}
                  style={{
                    left: `${x}px`,
                    top: `${topOffset}px`,
                    '--era-color': color,
                  } as React.CSSProperties}
                  onClick={() => onSelectEvent(event.id)}
                >
                  <div className="event-node-meta">
                    <span className="event-date">{event.dateLabel}</span>
                    {event.precision !== 'exact' && (
                      <span className="precision-tag">{PRECISION_LABELS[event.precision]}</span>
                    )}
                  </div>
                  <div className="event-title">{event.title}</div>
                  <span className="event-stem" style={{ background: color }} aria-hidden="true" />
                </button>
              );
            })}
          </div>

          <div className="axis-line" aria-hidden="true">
            {layout.positions.map(({ event, x }) => {
              const era = eraMap.get(event.eraId);
              const isSelected = event.id === selectedEventId;
              return (
                <span
                  key={event.id}
                  className={`axis-dot ${isSelected ? 'selected' : ''} precision-${event.precision}`}
                  style={{ left: `${x}px`, borderColor: era?.color ?? '#64748b', background: event.precision === 'exact' ? era?.color : 'var(--surface)' }}
                  onClick={() => onSelectEvent(event.id)}
                />
              );
            })}
          </div>

          <div className="people-layer-placeholder">
            <div className="lane-label lane-label-bottom">Современники (запланированный слой)</div>
            <p className="placeholder-note">
              Здесь появятся линии жизни людей из <code>src/data/people.json</code> с подтверждёнными датами.
            </p>
          </div>
        </div>
      </div>
      <div className="timeline-hint">
        Используйте горизонтальную прокрутку, клавиши ← / → или переключение масштаба «Равномерно / По годам».
      </div>
    </section>
  );
}
