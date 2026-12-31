import { useEffect, useMemo, useState } from 'react';
import erasData from './data/eras.json';
import eventsData from './data/events.json';
import type { ActiveTab, Era, ScaleMode, TimelineEvent } from './types';
import { Header } from './components/Header';
import { EraNav } from './components/EraNav';
import { Timeline } from './components/Timeline';
import { DetailPanel } from './components/DetailPanel';
import { GenealogyPlaceholder } from './components/GenealogyPlaceholder';

const eras = erasData as Era[];
const allEvents = eventsData as TimelineEvent[];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('timeline');
  const [selectedEraId, setSelectedEraId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(allEvents[0]?.id ?? null);
  const [scaleMode, setScaleMode] = useState<ScaleMode>('even');
  const [zoom, setZoom] = useState(1);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('bc-theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('bc-theme', theme);
  }, [theme]);

  const eraMap = useMemo(() => {
    const map = new Map<string, Era>();
    for (const era of eras) map.set(era.id, era);
    return map;
  }, []);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allEvents.filter((ev) => {
      if (selectedEraId && ev.eraId !== selectedEraId) return false;
      if (!q) return true;
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.dateLabel.toLowerCase().includes(q) ||
        (eraMap.get(ev.eraId)?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [selectedEraId, searchQuery, eraMap]);

  const selectedIndex = filteredEvents.findIndex((e) => e.id === selectedEventId);
  const selectedEvent = selectedIndex >= 0 ? filteredEvents[selectedIndex] : null;

  useEffect(() => {
    if (activeTab !== 'timeline') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight' && selectedIndex < filteredEvents.length - 1) {
        setSelectedEventId(filteredEvents[selectedIndex + 1].id);
      } else if (e.key === 'ArrowLeft' && selectedIndex > 0) {
        setSelectedEventId(filteredEvents[selectedIndex - 1].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, selectedIndex, filteredEvents]);

  return (
    <div className="app-shell">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
      />

      {activeTab === 'timeline' ? (
        <main className="main-content">
          <EraNav
            eras={eras}
            selectedEraId={selectedEraId}
            onSelectEra={(id) => {
              setSelectedEraId(id);
              const first = allEvents.find((ev) => (id ? ev.eraId === id : true));
              if (first) setSelectedEventId(first.id);
            }}
            scaleMode={scaleMode}
            onScaleModeChange={setScaleMode}
            zoom={zoom}
            onZoomChange={setZoom}
            totalCount={filteredEvents.length}
          />

          <div className="workspace-grid">
            <Timeline
              events={filteredEvents}
              eraMap={eraMap}
              selectedEventId={selectedEvent?.id ?? null}
              onSelectEvent={setSelectedEventId}
              scaleMode={scaleMode}
              zoom={zoom}
            />
            <DetailPanel
              event={selectedEvent}
              era={selectedEvent ? eraMap.get(selectedEvent.eraId) ?? null : null}
              currentIndex={selectedIndex}
              totalCount={filteredEvents.length}
              onPrev={() => {
                if (selectedIndex > 0) setSelectedEventId(filteredEvents[selectedIndex - 1].id);
              }}
              onNext={() => {
                if (selectedIndex >= 0 && selectedIndex < filteredEvents.length - 1) {
                  setSelectedEventId(filteredEvents[selectedIndex + 1].id);
                }
              }}
            />
          </div>
        </main>
      ) : (
        <main className="main-content">
          <GenealogyPlaceholder />
        </main>
      )}
    </div>
  );
}
