import React from 'react';
import wizardMage from '../../assets/mage-line-art.png';
import { formatDate, getSessionLevel } from '../lib/appUtils.js';

export default function Home({ popular, sessions, setCategory }) {
  const groups = [
    ['РАСЫ', 'popularRaces', 'races'],
    ['КЛАССЫ', 'popularClasses', 'classes'],
    ['ЗАКЛИНАНИЯ', 'popularSpells', 'spells'],
  ];
  const upcomingSessions = [...sessions]
    .filter((session) => new Date(session.date).getTime() >= Date.now())
    .sort((first, second) => new Date(first.date) - new Date(second.date))
    .slice(0, 3);
  return (
    <>
      <section className="hero shell">
        <div className="hero-copy">
          <p className="eyebrow">ТВОЯ ИСТОРИЯ НАЧИНАЕТСЯ ЗДЕСЬ</p>
          <h1>
            Мир полон
            <br />
            неизведанного.
          </h1>
          <p className="hero-lede">
            Собери отряд, создай героя и шагни навстречу приключению. Хорошая история начинается с
            одного броска.
          </p>
          <div className="hero-actions">
            <a className="button button-primary" href="#/directory">
              Начать приключение
            </a>
            <a className="button button-quiet" href="#/guild">
              Найти партию
            </a>
          </div>
          <p className="hero-note">
            Уже <strong>1 284</strong> искателя приключений в гильдии
          </p>
        </div>
        <img className="hero-wizard" src={wizardMage} alt="Маг с посохом" />
      </section>
      <section className="section shell">
        <div className="section-heading">
          <div>
            <p className="eyebrow">БИБЛИОТЕКА ПРИКЛЮЧЕНИЙ</p>
            <h2>С чего начнём?</h2>
          </div>
          <a className="text-link" href="#/directory">
            Весь справочник
          </a>
        </div>
        <div className="popular-grid">
          {groups.map(([label, key, category]) => (
            <a
              className="popular-card"
              href="#/directory"
              onClick={() => setCategory(category)}
              key={key}
            >
              <span className="card-kicker">{label} · ТОП-3</span>
              <div className="popular-list">
                {(popular?.[key] || []).slice(0, 3).map((item, index) => (
                  <div className="popular-list-row" key={item.id}>
                    <span className="popular-rank">0{index + 1}</span>
                    <span className="popular-name">{item.name}</span>
                    <span className="popular-views">
                      {item.views
                        ? item.views.toLocaleString('ru-RU') + ' просмотров'
                        : 'Новая запись'}
                    </span>
                  </div>
                ))}
              </div>
            </a>
          ))}
        </div>
      </section>
      <section className="section shell sessions-preview">
        <div className="section-heading">
          <div>
            <p className="eyebrow">СОБЕРИ СВОЮ ПАРТИЮ</p>
            <h2>Скоро за игровым столом</h2>
          </div>
          <a className="text-link" href="#/guild">
            Все сессии
          </a>
        </div>
        <div className="session-preview-grid">
          {upcomingSessions.map((s) => (
            <article className="session-teaser" key={s.id}>
              <span className="teaser-date">
                {formatDate(s.date, false).toUpperCase()} · {s.platform || 'ОНЛАЙН'}
              </span>
              <h3>{s.title}</h3>
              <p>
                Мастер {s.masterName}, уровни {getSessionLevel(s)}
              </p>
            </article>
          ))}
        </div>
      </section>
      <section className="beginner-band shell">
        <p className="eyebrow">ПЕРВЫЙ РАЗ ЗА СТОЛОМ?</p>
        <h2>
          Не нужно знать всё.
          <br />
          Достаточно сказать «да».
        </h2>
        <p className="beginner-copy">
          Выбери первую игру, познакомься с мастером, а остальное расскажет сама история. Мы собрали
          всё, чтобы сделать первый шаг простым.
        </p>
        <a className="button button-outline" href="#/directory">
          Путеводитель новичка
        </a>
      </section>
    </>
  );
}
