import React, { useEffect, useMemo, useState } from 'react';
import { api, categories, matchesLevel } from './lib/appUtils.js';
import Home from './pages/Home.jsx';
import Directory from './pages/Directory.jsx';
import Guild from './pages/Guild.jsx';
import Profile from './pages/Profile.jsx';
import Modal from './components/Modal.jsx';
import NotFound from './components/NotFound.jsx';

const getRoute = () => location.hash.replace(/^#\/?/, '') || 'home';

function App() {
  const [route, setRoute] = useState(getRoute);
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('arcane_user') || 'null');
    } catch {
      return null;
    }
  });
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState('');
  const [popular, setPopular] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [articles, setArticles] = useState([]);
  const [category, setCategory] = useState('races');
  const [query, setQuery] = useState('');
  const [directoryPage, setDirectoryPage] = useState(1);
  const [filters, setFilters] = useState({ level: 'all', format: 'all', date: 'all' });
  const [profile, setProfile] = useState(null);
  const [characters, setCharacters] = useState([]);
  const [notes, setNotes] = useState([]);
  const [error, setError] = useState('');
  const [apiStatus, setApiStatus] = useState('checking');

  useEffect(() => {
    const onHash = () => setRoute(getRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => {
    api('/health')
      .then(() => setApiStatus('online'))
      .catch(() => setApiStatus('offline'));
    api('/directory/popular')
      .then(setPopular)
      .catch(() => setPopular(null));
    api('/sessions')
      .then(setSessions)
      .catch(() => setSessions([]));
  }, []);
  useEffect(() => {
    if (route !== 'directory') return;
    const url = query.trim()
      ? `/directory/search?q=${encodeURIComponent(query.trim())}&category=${encodeURIComponent(category)}`
      : `/directory/${category}`;
    const timer = setTimeout(
      () =>
        api(url)
          .then((data) => {
            setArticles(data);
            setError('');
          })
          .catch((e) => {
            setArticles([]);
            setError(e.message);
          }),
      query ? 180 : 0,
    );
    return () => clearTimeout(timer);
  }, [route, category, query]);
  useEffect(() => {
    if (route !== 'profile') return;
    if (!localStorage.getItem('arcane_token')) {
      setProfile(null);
      return;
    }
    Promise.all([api('/users/me'), api('/users/me/characters')])
      .then(([me, heroes]) => {
        setProfile(me);
        setCharacters(heroes);
        setUser(me);
        localStorage.setItem('arcane_user', JSON.stringify(me));
        if (me.level >= 7)
          api('/notes')
            .then(setNotes)
            .catch(() => setNotes([]));
      })
      .catch((e) => {
        setError(e.message);
        setProfile(null);
      });
  }, [route, user?.username]);
  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(id);
  }, [toast]);

  const visibleSessions = useMemo(
    () =>
      sessions.filter((s) => {
        const format = String(
          s.format || (/discord|online/i.test(s.platform || '') ? 'online' : 'offline'),
        ).toLowerCase();
        return (
          matchesLevel(s, filters.level) &&
          (filters.format === 'all' || format === filters.format) &&
          (filters.date === 'all' || new Date(s.date).getTime() >= Date.now())
        );
      }),
    [sessions, filters],
  );

  const openAuth = (mode = 'login') => setModal({ type: 'auth', mode });
  const logout = () => {
    localStorage.removeItem('arcane_token');
    localStorage.removeItem('arcane_user');
    setUser(null);
    setProfile(null);
    setToast('Вы вышли из аккаунта.');
  };
  const apply = async (id) => {
    if (!localStorage.getItem('arcane_token')) return openAuth('login');
    try {
      await api(`/sessions/${id}/apply`, { method: 'POST', body: '{}' });
      setToast('Заявка отправлена мастеру.');
    } catch (e) {
      setToast(e.message);
    }
  };
  const saveForm =
    (url, message, update, transform = (data) => data) =>
    async (event) => {
      event.preventDefault();
      try {
        const data = transform(Object.fromEntries(new FormData(event.currentTarget)));
        const result = await api(url, { method: 'POST', body: JSON.stringify(data) });
        await update?.(result);
        setModal(null);
        setToast(message);
      } catch (error) {
        setToast(error.message);
      }
    };
  const saveAuth = saveForm(
    `/auth/${modal?.mode === 'register' ? 'register' : 'login'}`,
    'Добро пожаловать в ArcaneDice.',
    (result) => {
      localStorage.setItem('arcane_token', result.token);
      localStorage.setItem('arcane_user', JSON.stringify(result.user));
      setUser(result.user);
    },
  );
  const saveSession = saveForm(
    '/sessions',
    'Сессия опубликована.',
    async () => setSessions(await api('/sessions')),
    ({ requiredLevel, ...data }) => ({ ...data, levelReq: requiredLevel }),
  );
  const saveCharacter = saveForm('/users/me/characters', 'Герой добавлен в профиль.', (hero) =>
    setCharacters((items) => [...items, hero]),
  );
  const saveNote = saveForm('/notes', 'Заметка сохранена.', (note) =>
    setNotes((items) => [...items, note]),
  );
  const openArticle = async (article) => {
    const articleCategory =
      categories.find(({ singular }) => singular === article.type)?.id || category;
    try {
      setModal({
        type: 'article',
        article: await api(`/directory/${articleCategory}/${encodeURIComponent(article.id)}`),
      });
    } catch (e) {
      setToast(e.message);
    }
  };
  const createSession = () => setModal({ type: 'session' });
  const createCharacter = () => setModal({ type: 'character' });
  const createNote = () => setModal({ type: 'note' });

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#/home">
            ArcaneDice
          </a>
          <nav className="nav-links" aria-label="Основная навигация">
            <a className={route === 'home' ? 'active' : ''} href="#/home">
              Главная
            </a>
            <a className={route === 'directory' ? 'active' : ''} href="#/directory">
              Справочник
            </a>
            <a className={route === 'guild' ? 'active' : ''} href="#/guild">
              Гильдия
            </a>
          </nav>
          <div className="header-actions">
            {user ? (
              <>
                <a className="profile-link" title="Профиль" href="#/profile">
                  {user.username || 'Профиль'}
                </a>
                <button className="header-login" onClick={logout}>
                  Выйти
                </button>
              </>
            ) : (
              <button className="header-login" onClick={() => openAuth()}>
                Войти
              </button>
            )}
            <button
              className="menu-toggle"
              onClick={() => document.querySelector('.nav-links')?.classList.toggle('open')}
              aria-label="Открыть меню"
            >
              Меню
            </button>
          </div>
        </div>
      </header>
      <main>
        {apiStatus === 'offline' && (
          <div className="api-status shell" role="status">
            API не отвечает. Проверь, что Node-сервер запущен на порту 3001.
          </div>
        )}
        {route === 'home' && (
          <Home
            popular={popular}
            sessions={sessions}
            setCategory={(value) => {
              setCategory(value);
              setDirectoryPage(1);
            }}
          />
        )}
        {route === 'directory' && (
          <Directory
            articles={articles}
            category={category}
            setCategory={(value) => {
              setCategory(value);
              setDirectoryPage(1);
            }}
            query={query}
            setQuery={(value) => {
              setQuery(value);
              setDirectoryPage(1);
            }}
            page={directoryPage}
            setPage={setDirectoryPage}
            openArticle={openArticle}
            error={error}
          />
        )}
        {route === 'guild' && (
          <Guild
            sessions={visibleSessions}
            filters={filters}
            setFilters={setFilters}
            apply={apply}
            createSession={createSession}
            canCreate={user?.role === 'master'}
            canApply={user?.role === 'player'}
          />
        )}
        {route === 'profile' && (
          <Profile
            user={user}
            profile={profile}
            sessions={sessions}
            characters={characters}
            notes={notes}
            openAuth={openAuth}
            createCharacter={createCharacter}
            createNote={createNote}
          />
        )}
        {!['home', 'directory', 'guild', 'profile'].includes(route) && <NotFound />}
      </main>
      <footer className="site-footer">
        <div className="footer-inner shell">
          <a className="brand" href="#/home">
            ArcaneDice
          </a>
          <div className="footer-copy">
            © {new Date().getFullYear()} ArcaneDice. Истории создаём вместе.
          </div>
          <div className="footer-links">
            <a href="#/directory">Справочник</a>
            <a href="#/guild">Гильдия</a>
            <a href="mailto:hello@arcanedice.example">Контакты</a>
          </div>
        </div>
      </footer>
      {modal && (
        <Modal
          modal={modal}
          setModal={setModal}
          saveAuth={saveAuth}
          saveSession={saveSession}
          saveCharacter={saveCharacter}
          saveNote={saveNote}
          openAuth={openAuth}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}

export default App;
