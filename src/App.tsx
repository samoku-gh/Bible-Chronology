import { useEffect, useMemo, useState } from 'react';
import erasData from './data/eras.json';
import eventsData from './data/events.json';
import type { ActiveTab, Era, ScaleMode, TimelineEvent } from './types';
import { SideDrawer } from './components/SideDrawer';
import { Timeline } from './components/Timeline';
import { BottomSheet } from './components/BottomSheet';
import { ToolsFab } from './components/ToolsFab';
import { GenealogyPlaceholder } from './components/GenealogyPlaceholder';

const eras = erasData as Era[];
const allEvents = eventsData as TimelineEvent[];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('timeline');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedEraId, setSelectedEraId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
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
  const activeEra = selectedEraId ? eraMap.get(selectedEraId) ?? null : null;

  useEffect(() => {
    if (activeTab !== 'timeline') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') {
        if (drawerOpen) setDrawerOpen(false);
        else if (selectedEventId) setSelectedEventId(null);
      } else if (e.key === 'ArrowRight' && selectedIndex >= 0 && selectedIndex < filteredEvents.length - 1) {
        setSelectedEventId(filteredEvents[selectedIndex + 1].id);
      } else if (e.key === 'ArrowLeft' && selectedIndex > 0) {
        setSelectedEventId(filteredEvents[selectedIndex - 1].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, drawerOpen, selectedEventId, selectedIndex, filteredEvents]);

  return (
    <div className="viewport-shell">
      {/* Floating top-left menu button + active filter badge */}
      <div className="floating-top-left">
        <button
          type="button"
          className="fab-circle menu-trigger"
          onClick={() => setDrawerOpen(true)}
          aria-label="Открыть меню"
          title="Меню"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <line x1="4" y1="7" x2="20" y2="7" />
            <line x1="4" y1="12" x2="20" y2="12" />
            <line x1="4" y1="17" x2="20" y2="17" />
          </svg>
        </button>

        {activeTab === 'timeline' && (activeEra || searchQuery.trim()) && (
          <button
            type="button"
            className="active-filter-chip"
            onClick={() => {
              setSelectedEraId(null);
              setSearchQuery('');
            }}
            title="Сбросить фильтр"
          >
            {activeEra && (
              <span className="era-swatch" style={{ background: activeEra.color }} />
            )}
            <span>{activeEra ? activeEra.name : `«${searchQuery.trim()}»`}</span>
            <span className="chip-close" aria-hidden="true">×</span>
          </button>
        )}
      </div>

      {/* Fullscreen Main View */}
      {activeTab === 'timeline' ? (
        <Timeline
          events={filteredEvents}
          eraMap={eraMap}
          selectedEventId={selectedEvent?.id ?? null}
          onSelectEvent={setSelectedEventId}
          scaleMode={scaleMode}
          zoom={zoom}
          onZoomChange={setZoom}
        />
      ) : (
        <GenealogyPlaceholder />
      )}

      {/* Left Slide-Out Navigation Drawer */}
      <SideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          setDrawerOpen(false);
        }}
        eras={eras}
        selectedEraId={selectedEraId}
        onSelectEra={(id) => {
          setSelectedEraId(id);
          setSelectedEventId(null);
          setDrawerOpen(false);
        }}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        totalCount={allEvents.length}
        filteredCount={filteredEvents.length}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
      />

      {/* Floating Bottom-Right Tools Button */}
      {activeTab === 'timeline' && (
        <ToolsFab
          scaleMode={scaleMode}
          onScaleModeChange={setScaleMode}
          zoom={zoom}
          onZoomChange={setZoom}
          hidden={Boolean(selectedEvent)}
        />
      )}

      {/* Draggable Bottom Sheet for Event Details */}
      {activeTab === 'timeline' && selectedEvent && (
        <BottomSheet
          event={selectedEvent}
          era={eraMap.get(selectedEvent.eraId) ?? null}
          currentIndex={selectedIndex}
          totalCount={filteredEvents.length}
          onClose={() => setSelectedEventId(null)}
          onPrev={() => {
            if (selectedIndex > 0) setSelectedEventId(filteredEvents[selectedIndex - 1].id);
          }}
          onNext={() => {
            if (selectedIndex >= 0 && selectedIndex < filteredEvents.length - 1) {
              setSelectedEventId(filteredEvents[selectedIndex + 1].id);
            }
          }}
        />
      )}
    </div>
  );
}
