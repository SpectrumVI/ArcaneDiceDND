import React from 'react';
import { categories, plural } from '../lib/appUtils.js';

export default function Directory({
  articles,
  category,
  setCategory,
  query,
  setQuery,
  page,
  setPage,
  openArticle,
  error,
}) {
  const pageSize = 6;
  const pageCount = Math.ceil(articles.length / pageSize);
  const visibleArticles = articles.slice((page - 1) * pageSize, page * pageSize);
  return (
    <div className="shell page-main">
      <div className="page-intro">
        <p className="eyebrow">ПОЛЕВОЙ СПРАВОЧНИК</p>
        <h1>
          Знания - тоже
          <br />
          оружие.
        </h1>
        <p>Расы, классы, заклинания и правила. Всё, что пригодится в следующем приключении.</p>
      </div>
      <section className="directory-tools">
        <label className="search-box">
          <span className="search-label">Поиск</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Найти в библиотеке..."
            autoComplete="off"
          />
        </label>
        <div className="tabs" role="tablist">
          {categories.map((item) => (
            <button
              key={item.id}
              className={'tab ' + (category === item.id ? 'active' : '')}
              onClick={() => setCategory(item.id)}
              role="tab"
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>
      <div className="results-meta">
        <span>
          {articles.length} {plural(articles.length, ['запись', 'записи', 'записей'])}
        </span>
        <span>СПРАВОЧНИК ИСКАТЕЛЕЙ</span>
      </div>
      <section className="directory-grid">
        {error && !articles.length ? (
          <div className="empty-state">
            Не удалось подключиться к API. Запусти Node-сервер из папки backend.
            <br />
            {error}
          </div>
        ) : visibleArticles.length ? (
          visibleArticles.map((item) => (
            <article className="directory-card" key={item.id}>
              <div className="directory-card-top">
                <span className="tag">
                  {item.type || categories.find((c) => c.id === category)?.singular}
                </span>
                <span className="views">
                  {Number(item.views || 0).toLocaleString('ru-RU')} просмотров
                </span>
              </div>
              <h3>{item.name}</h3>
              <p>{item.shortDescription}</p>
              <button className="read-link" onClick={() => openArticle(item)}>
                Читать
              </button>
            </article>
          ))
        ) : (
          <div className="empty-state">
            Пока не нашли записей. Попробуй другое слово или категорию.
          </div>
        )}
      </section>
      {pageCount > 1 && (
        <div className="pagination">
          <button className="page-nav" onClick={() => setPage(page - 1)} disabled={page === 1}>
            Назад
          </button>
          {Array.from({ length: pageCount }, (_, index) => (
            <button
              key={index}
              className={'page-number ' + (page === index + 1 ? 'active' : '')}
              onClick={() => setPage(index + 1)}
            >
              {index + 1}
            </button>
          ))}
          <button
            className="page-nav"
            onClick={() => setPage(page + 1)}
            disabled={page === pageCount}
          >
            Вперёд
          </button>
        </div>
      )}
    </div>
  );
}
