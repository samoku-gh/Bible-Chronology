import { useEffect, useMemo, useRef } from 'react';
import type { CSSProperties, TouchEvent as ReactTouchEvent } from 'react';
import type { Era, Precision, ScaleMode, TimelineEvent } from '../types';

interface TimelineProps {
  events: TimelineEvent[];
  eraMap: Map<string, Era>;
  selectedEventId: string | null;
  onSelectEvent: (id: string) => void;
  scaleMode: ScaleMode;
  zoom: number;
  onZoomChange: (zoom: number) => void;
}

const PRECISION_LABELS: Record<Precision, string> = {
  exact: 'точная дата',
  approx: 'около',
  before: 'до',
  after: 'после',
  range: 'период',
};

function getTouchDistance(touches: React.TouchList): number {
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.hypot(dx, dy);
}

export function Timeline({
  events,
  eraMap,
  selectedEventId,
  onSelectEvent,
  scaleMode,
  zoom,
  onZoomChange,
}: TimelineProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const pinchRef = useRef<{
    startDist: number;
    startZoom: number;
    centerRatio: number;
  } | null>(null);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  useEffect(() => {
    if (!selectedEventId) return;
    const node = itemRefs.current.get(selectedEventId);
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [selectedEventId]);

  const layout = useMemo(() => {
    if (events.length === 0) {
      return { width: 800, positions: [] as { event: TimelineEvent; x: number; lane: number }[] };
    }

    const paddingX = 120;
    if (scaleMode === 'even') {
      const step = 196 * zoom;
      const width = Math.max(window.innerWidth, paddingX * 2 + (events.length - 1) * step);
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
    const width = Math.max(window.innerWidth, 3000 * zoom);
    const usable = width - paddingX * 2;
    const positions = events.map((event, idx) => ({
      event,
      x: paddingX + ((event.yearStart - minYear) / span) * usable,
      lane: idx % 3,
    }));
    return { width, positions };
  }, [events, scaleMode, zoom]);

  const handleTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && scrollRef.current) {
      const scroller = scrollRef.current;
      const dist = getTouchDistance(e.touches);
      const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      const rect = scroller.getBoundingClientRect();
      const contentX = scroller.scrollLeft + (midX - rect.left);
      const centerRatio = scroller.scrollWidth > 0 ? contentX / scroller.scrollWidth : 0;
      pinchRef.current = {
        startDist: Math.max(10, dist),
        startZoom: zoomRef.current,
        centerRatio,
      };
    }
  };

  const handleTouchMove = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchRef.current && scrollRef.current) {
      const dist = getTouchDistance(e.touches);
      const factor = dist / pinchRef.current.startDist;
      const nextZoom = Math.max(0.5, Math.min(4, +(pinchRef.current.startZoom * factor).toFixed(3)));
      onZoomChange(nextZoom);

      const scroller = scrollRef.current;
      const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      const rect = scroller.getBoundingClientRect();
      requestAnimationFrame(() => {
        const target = pinchRef.current
          ? pinchRef.current.centerRatio * scroller.scrollWidth - (midX - rect.left)
          : scroller.scrollLeft;
        scroller.scrollLeft = Math.max(0, target);
      });
    }
  };

  const handleTouchEnd = () => {
    pinchRef.current = null;
  };

  if (events.length === 0) {
    return (
      <main className="timeline-fullscreen empty-state">
        <p>По вашему запросу событий не найдено.</p>
      </main>
    );
  }

  return (
    <main
      className="timeline-fullscreen"
      aria-label="Интерактивный таймлайн"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      <div className="timeline-scroll" ref={scrollRef}>
        <div className="timeline-canvas" style={{ width: `${layout.width}px` }}>
          <div className="lane-label lane-label-top">События</div>

          <div className="events-layer">
            {layout.positions.map(({ event, x, lane }) => {
              const era = eraMap.get(event.eraId);
              const color = era?.color ?? '#64748b';
              const isSelected = event.id === selectedEventId;
              const topOffset = scaleMode === 'even' ? (lane === 0 ? 12 : 124) : 10 + lane * 96;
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
                  } as CSSProperties}
                  onClick={() => onSelectEvent(event.id)}
                >
                  <div className="event-node-meta">
                    <span className="event-date">{event.dateLabel}</span>
                    {event.precision !== 'exact' && (
                      <span className="precision-tag">{PRECISION_LABELS[event.precision]}</span>
                    )}
                  </div>
                  <div className="event-title">{event.title}</div>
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
                  style={{
                    left: `${x}px`,
                    borderColor: era?.color ?? '#64748b',
                    background: event.precision === 'exact' ? era?.color : 'var(--surface)',
                  }}
                  onClick={() => onSelectEvent(event.id)}
                />
              );
            })}
          </div>

          <div className="people-layer-placeholder">
            <div className="lane-label lane-label-bottom">Современники</div>
            <p className="placeholder-note">
              Здесь появятся линии жизни людей из <code>src/data/people.json</code>.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
