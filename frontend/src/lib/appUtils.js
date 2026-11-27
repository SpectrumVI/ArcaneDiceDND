export const categories = [
  { id: 'races', label: 'Расы', singular: 'Раса' },
  { id: 'classes', label: 'Классы', singular: 'Класс' },
  { id: 'spells', label: 'Заклинания', singular: 'Заклинание' },
  { id: 'rules', label: 'Правила', singular: 'Правило' },
];

export const api = async (url, options = {}) => {
  const token = localStorage.getItem('arcane_token');
  const response = await fetch('/api' + url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...options.headers,
    },
  });
  const body = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body?.message || 'Ошибка сервера: ' + response.status);
  return body;
};

export const formatDate = (value, time = true) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Дата уточняется';
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    ...(time ? { hour: '2-digit', minute: '2-digit' } : {}),
  })
    .format(date)
    .replace(' г.', '');
};

export const plural = (number, words) => {
  const units = number % 10;
  const tens = number % 100;
  return words[
    units === 1 && tens !== 11
      ? 0
      : units >= 2 && units <= 4 && (tens < 12 || tens > 14)
        ? 1
        : 2
  ];
};

export const getSessionLevel = (session) => session.requiredLevel ?? session.levelReq ?? '';

const normalizeLevel = (level) =>
  String(level ?? '')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/\s/g, '');

export const matchesLevel = (session, selectedLevel) => {
  if (selectedLevel === 'all') return true;
  const requiredLevel = normalizeLevel(getSessionLevel(session));
  const filterLevel = normalizeLevel(selectedLevel);
  if (filterLevel === '1-5') return /^1-(3|5)$/.test(requiredLevel);
  return requiredLevel === filterLevel;
};
