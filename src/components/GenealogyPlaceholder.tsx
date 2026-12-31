export function GenealogyPlaceholder() {
  return (
    <section className="genealogy-placeholder">
      <div className="placeholder-card">
        <span className="placeholder-badge">Этап 4</span>
        <h2>Интерактивный граф родословной</h2>
        <p>
          Эта вкладка зарезервирована под визуализацию родственных связей в стиле Obsidian — с
          масштабированием, подсветкой цепочек и переходом к эпохе выбранного человека на таймлайне.
        </p>
        <p className="placeholder-muted">
          Данные будут подгружаться из <code>src/data/people.json</code> только на основе проверенных
          материалов с <code>wol.jw.org</code>.
        </p>
      </div>
    </section>
  );
}
