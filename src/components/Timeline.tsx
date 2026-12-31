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

const CARD_WIDTH = 168;
const CARD_GAP = 14;
const PADDING_X = 110;

type RenderItem =
  | { kind: 'single'; key: string; event: TimelineEvent; x: number; lane: number }
  | { kind: 'cluster'; key: string; events: TimelineEvent[]; x: number; lane: number; color: string; label: string };

function getTouchDistance(touches: React.TouchList): number {
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.hypot(dx, dy);
}

function formatYearTick(year: number): string {
  if (year < 0) return `${Math.abs(year)} до н. э.`;
  if (year === 0) return '1 н. э.';
  return `${year} н. э.`;
}

function buildShortRange(events: TimelineEvent[]): string {
  const first = events[0];
  const last = events[events.length - 1];
  if (!first || !last) return '';
  if (first.id === last.id) return first.dateLabel;
  return `${formatYearTick(Math.round(first.yearStart))} — ${formatYearTick(Math.round(last.yearEnd ?? last.yearStart))}`;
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

  const maxZoom = scaleMode === 'proportional' ? 20 : 4;

  useEffect(() => {
    if (!selectedEventId) return;
    const node = itemRefs.current.get(selectedEventId);
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [selectedEventId]);

  const layout = useMemo(() => {
    if (events.length === 0) {
      return {
        width: window.innerWidth,
        items: [] as RenderItem[],
        dots: [] as { event: TimelineEvent; x: number }[],
        ticks: [] as { label: string; x: number }[],
      };
    }

    if (scaleMode === 'even') {
      const clampedZoom = Math.min(4, zoom);
      const step = Math.max(106, 194 * clampedZoom);
      const width = Math.max(window.innerWidth, PADDING_X * 2 + Math.max(0, events.length - 1) * step);
      const items: RenderItem[] = events.map((event, idx) => ({
        kind: 'single',
        key: event.id,
        event,
        x: PADDING_X + idx * step,
        lane: idx % 2,
      }));
      const dots = events.map((event, idx) => ({
        event,
        x: PADDING_X + idx * step,
      }));
      return { width, items, dots, ticks: [] };
    }

    // Proportional mode: true timeline positions + collision-free clustering
    const minYear = Math.min(...events.map((e) => e.yearStart));
    const maxYear = Math.max(...events.map((e) => e.yearEnd ?? e.yearStart));
    const span = Math.max(5, maxYear - minYear);
    const width = Math.max(window.innerWidth, Math.round(1400 * zoom));
    const usable = width - PADDING_X * 2;
    const yearToX = (y: number) => PADDING_X + ((y - minYear) / span) * usable;

    const dots = events.map((event) => ({
      event,
      x: yearToX(event.yearStart),
    }));

    // Build year ticks adaptively based on pixels-per-year
    const pxPerYear = usable / span;
    const tickCandidates = [1, 2, 5, 10, 25, 50, 100, 200, 250, 500, 1000];
    const tickStep = tickCandidates.find((s) => s * pxPerYear >= 120) ?? 1000;
    const ticks: { label: string; x: number }[] = [];
    const firstTick = Math.ceil(minYear / tickStep) * tickStep;
    for (let y = firstTick; y <= maxYear; y += tickStep) {
      ticks.push({ label: formatYearTick(y), x: yearToX(y) });
    }

    // Group events that would overlap even across 2 staggered lanes
    const minClusterDist = (CARD_WIDTH + CARD_GAP) / 2;
    const groups: TimelineEvent[][] = [];
    for (const ev of events) {
      const x = yearToX(ev.yearStart);
      const lastGroup = groups[groups.length - 1];
      if (lastGroup) {
        const lastX = yearToX(lastGroup[lastGroup.length - 1].yearStart);
        if (x - lastX < minClusterDist) {
          lastGroup.push(ev);
          continue;
        }
      }
      groups.push([ev]);
    }

    // Assign lanes with strict non-overlapping right-edge tracking
    const laneRightEdges = [-Infinity, -Infinity];
    const items: RenderItem[] = groups.map((group, gi) => {
      const avgX = group.reduce((sum, ev) => sum + yearToX(ev.yearStart), 0) / group.length;
      const half = CARD_WIDTH / 2 + CARD_GAP / 2;

      let lane = 0;
      if (avgX - half >= laneRightEdges[0]) {
        lane = 0;
      } else if (avgX - half >= laneRightEdges[1]) {
        lane = 1;
      } else {
        lane = laneRightEdges[0] <= laneRightEdges[1] ? 0 : 1;
      }

      const clampedX = Math.max(avgX, laneRightEdges[lane] + half);
      laneRightEdges[lane] = clampedX + half;

      if (group.length === 1) {
        return {
          kind: 'single',
          key: group[0].id,
          event: group[0],
          x: clampedX,
          lane,
        };
      }

      const color = eraMap.get(group[0].eraId)?.color ?? '#64748b';
      return {
        kind: 'cluster',
        key: `cluster-${gi}-${group[0].id}`,
        events: group,
        x: clampedX,
        lane,
        color,
        label: buildShortRange(group),
      };
    });

    return { width, items, dots, ticks };
  }, [events, eraMap, scaleMode, zoom]);

  const handleClusterClick = (group: TimelineEvent[], clusterX: number) => {
    const nextZoom = Math.min(maxZoom, +(zoom * 2.4).toFixed(2));
    const ratio = layout.width > 0 ? clusterX / layout.width : 0.5;
    onZoomChange(nextZoom);

    // If we're already at max zoom, just open the first event in the cluster
    if (nextZoom === zoom && group[0]) {
      onSelectEvent(group[0].id);
      return;
    }

    requestAnimationFrame(() => {
      const scroller = scrollRef.current;
      if (!scroller) return;
      scroller.scrollLeft = Math.max(0, ratio * scroller.scrollWidth - scroller.clientWidth / 2);
    });
  };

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
      const nextZoom = Math.max(0.5, Math.min(maxZoom, +(pinchRef.current.startZoom * factor).toFixed(3)));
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

  const eventsLayerHeight = 250;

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
          <div className="lane-label lane-label-top">
            {scaleMode === 'even' ? 'События (равномерно)' : `События (по годам · ${Math.round(zoom * 100)}%)`}
          </div>

          <div className="events-layer" style={{ height: `${eventsLayerHeight}px` }}>
            {layout.items.map((item) => {
              const topOffset = item.lane === 0 ? 12 : 122;
              const stemHeight = eventsLayerHeight - topOffset;

              if (item.kind === 'cluster') {
                return (
                  <button
                    key={item.key}
                    type="button"
                    className="event-node cluster-node"
                    style={{
                      left: `${item.x}px`,
                      top: `${topOffset}px`,
                      width: `${CARD_WIDTH}px`,
                      '--era-color': item.color,
                      '--stem-height': `${stemHeight}px`,
                    } as CSSProperties}
                    onClick={() => handleClusterClick(item.events, item.x)}
                  >
                    <div className="event-node-meta">
                      <span className="event-date">{item.events.length} событий</span>
                      <span className="precision-tag">приблизить +</span>
                    </div>
                    <div className="event-title">{item.label}</div>
                    <span className="node-stem" aria-hidden="true" />
                  </button>
                );
              }

              const { event } = item;
              const era = eraMap.get(event.eraId);
              const color = era?.color ?? '#64748b';
              const isSelected = event.id === selectedEventId;

              return (
                <button
                  key={item.key}
                  type="button"
                  ref={(el) => {
                    if (el) itemRefs.current.set(event.id, el);
                    else itemRefs.current.delete(event.id);
                  }}
                  className={`event-node ${isSelected ? 'selected' : ''} precision-${event.precision}`}
                  style={{
                    left: `${item.x}px`,
                    top: `${topOffset}px`,
                    width: `${CARD_WIDTH}px`,
                    '--era-color': color,
                    '--stem-height': `${stemHeight}px`,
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
                  <span className="node-stem" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          <div className="axis-track" aria-hidden="true">
            <div className="axis-line" />
            {layout.ticks.map((tick) => (
              <div key={tick.label} className="axis-tick" style={{ left: `${tick.x}px` }}>
                <span className="axis-tick-mark" />
                <span className="axis-tick-label">{tick.label}</span>
              </div>
            ))}
            {layout.dots.map(({ event, x }) => {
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
