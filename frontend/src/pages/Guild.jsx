import React from 'react';
import FilterSelect from '../components/FilterSelect.jsx';
import { formatDate, getSessionLevel, plural } from '../lib/appUtils.js';

export default function Guild({
  sessions,
  filters,
  setFilters,
  apply,
  createSession,
  canCreate,
  canApply,
}) {
  const update = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }));
  return (
    <div className="shell page-main">
      <div className="page-intro guild-intro">
        <div>
          <p className="eyebrow">НЕ ПРИКЛЮЧАЙСЯ В ОДИНОЧКУ</p>
          <h1>Гильдия</h1>
          <p>Найди мастера, собери компанию и назначь вечер, о котором будут вспоминать.</p>
        </div>
        {canCreate && (
          <button className="button button-primary" onClick={createSession}>
            Создать сессию
          </button>
        )}
      </div>
      <section className="guild-toolbar">
        <div className="toolbar-title">
          <strong>Открытые столы</strong>
          <span className="muted">
            {sessions.length} {plural(sessions.length, ['сессия', 'сессии', 'сессий'])}
          </span>
        </div>
        <div className="filter-row">
          <FilterSelect
            label="УРОВЕНЬ"
            value={filters.level}
            onChange={(v) => update('level', v)}
            options={['all', '1-5', '5-10', '10+']}
            names={['Любой уровень', '1-5', '5-10', '10+']}
          />
          <FilterSelect
            label="ФОРМАТ"
            value={filters.format}
            onChange={(v) => update('format', v)}
            options={['all', 'online', 'offline']}
            names={['Любой формат', 'Онлайн', 'Офлайн']}
          />
          <FilterSelect
            label="КОГДА"
            value={filters.date}
            onChange={(v) => update('date', v)}
            options={['all', 'soon']}
            names={['Любая дата', 'Ближайшие']}
          />
        </div>
      </section>
      <section className="guild-grid">
        {sessions.length ? (
          sessions.map((s) => (
            <article className="session-card" key={s.id}>
              <div className="session-card-top">
                <div>
                  <h3>{s.title}</h3>
                  <div className="session-master">
                    Ведёт {s.masterName}. Уровень мастера {s.masterLevel}
                  </div>
                </div>
                <span className="session-status">Идёт набор</span>
              </div>
              <p className="session-desc">{s.description}</p>
              <div className="session-details">
                <span>{formatDate(s.date)}</span>
                <span>Уровни {getSessionLevel(s)}</span>
                <span>{s.platform}</span>
              </div>
              <div className="session-card-bottom">
                <span className="session-master">Осталось мест: {s.slots}</span>
                {canApply ? (
                  <button className="button button-outline" onClick={() => apply(s.id)}>
                    Подать заявку
                  </button>
                ) : (
                  <span className="session-master">
                    {canCreate
                      ? 'Подать заявку могут игроки'
                      : 'Войдите как игрок, чтобы подать заявку'}
                  </span>
                )}
              </div>
            </article>
          ))
        ) : (
          <div className="empty-state">Под эти фильтры пока нет открытых сессий.</div>
        )}
      </section>
      <p className="guild-note">
        Каждая великая история начинается с «привет». Выбери стол и присоединяйся.
      </p>
    </div>
  );
}
