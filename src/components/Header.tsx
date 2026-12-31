import type { ActiveTab } from '../types';

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function Header({
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  theme,
  onToggleTheme,
}: HeaderProps) {
  return (
    <header className="app-header">
      <div className="header-brand">
        <span className="brand-dot" aria-hidden="true" />
        <h1>Библейская хронология</h1>
      </div>

      <nav className="tab-nav" aria-label="Разделы приложения">
        <button
          type="button"
          className={activeTab === 'timeline' ? 'tab-btn active' : 'tab-btn'}
          onClick={() => onTabChange('timeline')}
        >
          Хронология
        </button>
        <button
          type="button"
          className={activeTab === 'genealogy' ? 'tab-btn active' : 'tab-btn'}
          onClick={() => onTabChange('genealogy')}
        >
          Родословная
        </button>
      </nav>

      <div className="header-actions">
        {activeTab === 'timeline' && (
          <input
            type="search"
            className="search-input"
            placeholder="Поиск по дате или событию…"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Поиск событий"
          />
        )}
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          title={theme === 'light' ? 'Тёмная тема' : 'Светлая тема'}
          aria-label="Переключить тему"
        >
          {theme === 'light' ? '🌙' : '☀️'}
        </button>
      </div>
    </header>
  );
}
