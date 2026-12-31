import type { CSSProperties } from 'react';
import type { ActiveTab, Era } from '../types';

interface SideDrawerProps {
  open: boolean;
  onClose: () => void;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  eras: Era[];
  selectedEraId: string | null;
  onSelectEra: (id: string | null) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  totalCount: number;
  filteredCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function SideDrawer({
  open,
  onClose,
  activeTab,
  onTabChange,
  eras,
  selectedEraId,
  onSelectEra,
  searchQuery,
  onSearchChange,
  totalCount,
  filteredCount,
  theme,
  onToggleTheme,
}: SideDrawerProps) {
  return (
    <>
      <div
        className={`drawer-backdrop ${open ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden={!open}
      />
      <aside
        className={`side-drawer ${open ? 'open' : ''}`}
        aria-label="Меню навигации"
        aria-hidden={!open}
      >
        <div className="drawer-header">
          <div className="drawer-brand">
            <span className="brand-dot" aria-hidden="true" />
            <h2>Библейская хронология</h2>
          </div>
          <button
            type="button"
            className="drawer-close"
            onClick={onClose}
            aria-label="Закрыть меню"
          >
            ×
          </button>
        </div>

        <div className="drawer-section">
          <div className="drawer-label">Разделы</div>
          <div className="drawer-tabs">
            <button
              type="button"
              className={activeTab === 'timeline' ? 'drawer-item active' : 'drawer-item'}
              onClick={() => onTabChange('timeline')}
            >
              Хронология
            </button>
            <button
              type="button"
              className={activeTab === 'genealogy' ? 'drawer-item active' : 'drawer-item'}
              onClick={() => onTabChange('genealogy')}
            >
              Родословная
            </button>
          </div>
        </div>

        {activeTab === 'timeline' && (
          <>
            <div className="drawer-section">
              <div className="drawer-label">Поиск ({filteredCount} из {totalCount})</div>
              <input
                type="search"
                className="drawer-search"
                placeholder="Дата, эпоха или событие…"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                aria-label="Поиск событий"
              />
            </div>

            <div className="drawer-section drawer-eras-wrap">
              <div className="drawer-label">Эпохи</div>
              <div className="drawer-eras">
                <button
                  type="button"
                  className={selectedEraId === null ? 'drawer-era active' : 'drawer-era'}
                  onClick={() => onSelectEra(null)}
                >
                  <span className="era-swatch" style={{ background: 'var(--accent)' }} />
                  <span className="drawer-era-name">Все эпохи</span>
                  <span className="drawer-era-meta">{totalCount}</span>
                </button>
                {eras.map((era) => (
                  <button
                    key={era.id}
                    type="button"
                    className={selectedEraId === era.id ? 'drawer-era active' : 'drawer-era'}
                    style={{ '--era-color': era.color } as CSSProperties}
                    onClick={() => onSelectEra(era.id)}
                  >
                    <span className="era-swatch" style={{ background: era.color }} />
                    <span className="drawer-era-name">{era.name}</span>
                    <span className="drawer-era-meta">{era.rangeLabel}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        <div className="drawer-footer">
          <button
            type="button"
            className="drawer-theme-btn"
            onClick={onToggleTheme}
          >
            <span>{theme === 'light' ? '🌙 Тёмная тема' : '☀️ Светлая тема'}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
