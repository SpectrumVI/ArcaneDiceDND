// Demo API for ArcaneDice. Uses only Node.js built-in modules and in-memory storage.
const http = require('node:http');
const crypto = require('node:crypto');
const { URL } = require('node:url');

const PORT = Number(process.env.PORT || 3001);
const JWT_SECRET = process.env.JWT_SECRET || 'arcanedice-demo-secret-change-with-env';
const users = new Map();
const characters = new Map();
const applications = new Set();
const notes = [];
const now = Date.now();
let nextUserId = 1;
let nextSessionId = 104;

const directory = {
  races: [
    {
      id: 'elf',
      name: 'Эльф',
      type: 'Раса',
      shortDescription:
        'Народ древней магии, тонких чувств и долгой памяти. Эльфы видят красоту там, где другие проходят мимо.',
      fullText:
        'Эльфы - древний народ, связанный с магией и природой. Они ценят мастерство, музыку и свободу. Их долгие жизни дают время увидеть, как меняются целые эпохи.',
      views: 248,
      stats: { speed: '30 футов', senses: 'Тёмное зрение' },
    },
    {
      id: 'dwarf',
      name: 'Дварф',
      type: 'Раса',
      shortDescription:
        'Стойкие мастера камня и металла, которые держат слово так же крепко, как щит.',
      fullText:
        'Дварфы ценят мастерство, верность семье и качество работы. Их общины часто строят под горами и берегут память о предках.',
      views: 196,
    },
    {
      id: 'tiefling',
      name: 'Тифлинг',
      type: 'Раса',
      shortDescription:
        'Наследники древнего договора. Рога и хвост - лишь часть истории, которую они пишут сами.',
      fullText:
        'Тифлинги несут в себе след древней связи с нижними планами, но сами определяют, кем стать.',
      views: 173,
    },
    {
      id: 'halfling',
      name: 'Полурослик',
      type: 'Раса',
      shortDescription:
        'Отважные, удивительно удачливые и всегда готовые разделить последний пирог.',
      views: 154,
    },
    {
      id: 'dragonborn',
      name: 'Драконорождённый',
      type: 'Раса',
      shortDescription: 'Драконья кровь, гордая осанка и дыхание, способное изменить ход битвы.',
      views: 143,
    },
    {
      id: 'human',
      name: 'Человек',
      type: 'Раса',
      shortDescription:
        'Любопытство и амбиции помогают людям найти своё место в любом уголке мира.',
      views: 132,
    },
  ],
  classes: [
    {
      id: 'fighter',
      name: 'Воин',
      type: 'Класс',
      shortDescription:
        'Мастер оружия и тактики. Воин одинаково надёжен на передовой и в решающий момент.',
      views: 301,
    },
    {
      id: 'wizard',
      name: 'Волшебник',
      type: 'Класс',
      shortDescription:
        'Исследователь тайной магии, превращающий годы учёбы в одно точное заклинание.',
      views: 257,
    },
    {
      id: 'rogue',
      name: 'Плут',
      type: 'Класс',
      shortDescription: 'Ловкие руки, ясный ум и привычка оказаться там, где противник не ждёт.',
      views: 218,
    },
    {
      id: 'cleric',
      name: 'Жрец',
      type: 'Класс',
      shortDescription: 'Сила веры поддерживает союзников и направляет божественную энергию.',
      views: 177,
    },
    {
      id: 'ranger',
      name: 'Следопыт',
      type: 'Класс',
      shortDescription: 'Путеводная звезда отряда в дикой местности и меткий защитник границ.',
      views: 166,
    },
    {
      id: 'bard',
      name: 'Бард',
      type: 'Класс',
      shortDescription: 'Музыка, истории и магия слова, способные изменить настроение целого мира.',
      views: 149,
    },
  ],
  spells: [
    {
      id: 'firebolt',
      name: 'Огненный снаряд',
      type: 'Заклинание',
      shortDescription: 'Искра превращается в точный сгусток пламени и летит к выбранной цели.',
      views: 292,
    },
    {
      id: 'healing-word',
      name: 'Лечащее слово',
      type: 'Заклинание',
      shortDescription: 'Короткая молитва возвращает союзнику силы на расстоянии.',
      views: 240,
    },
    {
      id: 'mage-hand',
      name: 'Волшебная рука',
      type: 'Заклинание',
      shortDescription: 'Полупрозрачная ладонь помогает достать предмет или проверить ловушку.',
      views: 201,
    },
    {
      id: 'shield',
      name: 'Щит',
      type: 'Заклинание',
      shortDescription: 'Магический барьер возникает в нужное мгновение и отклоняет удар.',
      views: 190,
    },
  ],
  rules: [
    {
      id: 'first-game',
      name: 'Первое приключение',
      type: 'Правило',
      shortDescription:
        'Что взять с собой, как проходит игровой вечер и почему не нужно готовиться заранее.',
      views: 266,
    },
    {
      id: 'dice',
      name: 'Броски костей',
      type: 'Правило',
      shortDescription:
        'Короткое объяснение броска d20, проверок навыков и того, как работает удача.',
      views: 232,
    },
    {
      id: 'combat',
      name: 'Как проходит бой',
      type: 'Правило',
      shortDescription: 'Порядок хода, действия, перемещение и командная работа в столкновении.',
      views: 174,
    },
  ],
};
const sessions = [
  {
    id: 101,
    title: 'Проклятие Страда',
    masterName: 'Наталья',
    masterLevel: 7,
    date: '2026-12-05T18:00:00',
    requiredLevel: '1-3',
    platform: 'Discord',
    format: 'online',
    status: 'open',
    description:
      'Туман сгущается у ворот Баровии. Ищем отважных героев для атмосферной кампании о выборе, надежде и древнем зле.',
    slots: 2,
  },
  {
    id: 102,
    title: 'Тайны старого маяка',
    masterName: 'Илья',
    masterLevel: 5,
    date: '2026-11-29T19:30:00',
    requiredLevel: '1-5',
    platform: 'Discord',
    format: 'online',
    status: 'open',
    description:
      'На побережье снова зажёгся заброшенный маяк. Односессионное приключение для тех, кто любит загадки и море.',
    slots: 3,
  },
  {
    id: 103,
    title: 'Последний поезд на север',
    masterName: 'Мария',
    masterLevel: 7,
    date: '2026-12-12T16:00:00',
    requiredLevel: '5-10',
    platform: 'Москва',
    format: 'offline',
    status: 'open',
    description:
      'Поезд идёт сквозь заснеженные земли, а пассажиры один за другим исчезают. Кампания на 3-4 встречи.',
    slots: 1,
  },
];

function send(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || 'http://127.0.0.1:5173',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  });
  res.end(data === null ? '' : JSON.stringify(data));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) reject(new Error('Request body is too large'));
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Request body must be valid JSON'));
      }
    });
    req.on('error', reject);
  });
}
function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    level: user.level,
    xp: user.xp,
    activeCharactersCount: (characters.get(user.id) || []).length,
  };
}
function authUser(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const parts = token.split('.');
  if (parts.length !== 3 || parts.some((part) => !part)) return null;
  const [encodedHeader, encodedPayload, signature] = parts;

  const signedContent = encodedHeader + '.' + encodedPayload;
  const expectedSignature = crypto.createHmac('sha256', JWT_SECRET).update(signedContent).digest();
  const providedSignature = Buffer.from(signature, 'base64url');
  if (
    providedSignature.length !== expectedSignature.length ||
    !crypto.timingSafeEqual(providedSignature, expectedSignature)
  )
    return null;

  try {
    const header = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString('utf8'));
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    if (header.alg !== 'HS256' || header.typ !== 'JWT') return null;
    if (!payload.sub || Number(payload.exp) <= Math.floor(Date.now() / 1000)) return null;
    return users.get(String(payload.sub)) || null;
  } catch {
    return null;
  }
}
function requireUser(req, res) {
  const user = authUser(req);
  if (!user) send(res, 401, { message: 'Войди в аккаунт, чтобы продолжить.' });
  return user;
}
function passwordHash(password, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(password, salt, 64).toString('hex') };
}
function levelForXp(xp) {
  return Math.min(7, 1 + Math.floor(xp / 100));
}
function createUser({ username, email, password, role }) {
  const id = String(nextUserId++);
  const credentials = passwordHash(password);
  const user = { id, username, email: email.toLowerCase(), role, level: 1, xp: 0, ...credentials };
  users.set(id, user);
  characters.set(id, []);
  return user;
}
function signIn(res, user) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const issuedAt = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      role: user.role,
      iat: issuedAt,
      exp: issuedAt + 7 * 24 * 60 * 60,
    }),
  ).toString('base64url');
  const signedContent = header + '.' + payload;
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(signedContent)
    .digest('base64url');
  const token = signedContent + '.' + signature;
  send(res, 200, { token, user: publicUser(user) });
}
function findArticle(category, id) {
  return (directory[category] || []).find((item) => String(item.id) === String(id));
}

async function route(req, res) {
  if (req.method === 'OPTIONS') return send(res, 204, null);
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const parts = url.pathname
    .replace(/^\/api\/?/, '')
    .split('/')
    .filter(Boolean)
    .map(decodeURIComponent);
  const method = req.method;

  if (method === 'GET' && (url.pathname === '/' || parts.join('/') === 'health'))
    return send(res, 200, { ok: true, service: 'ArcaneDice API', mode: 'demo' });

  if (method === 'GET' && parts.join('/') === 'directory/categories')
    return send(
      res,
      200,
      Object.keys(directory).map((id) => ({
        id,
        name: { races: 'Расы', classes: 'Классы', spells: 'Заклинания', rules: 'Правила' }[id],
      })),
    );
  if (method === 'GET' && parts.join('/') === 'directory/popular')
    return send(res, 200, {
      popularRaces: directory.races.slice(0, 3),
      popularClasses: directory.classes.slice(0, 3),
      popularSpells: directory.spells.slice(0, 3),
    });
  if (method === 'GET' && parts[0] === 'directory' && parts[1] === 'search') {
    const q = (url.searchParams.get('q') || '').toLowerCase();
    const category = url.searchParams.get('category');
    const source =
      category && directory[category] ? directory[category] : Object.values(directory).flat();
    return send(
      res,
      200,
      source.filter((item) => `${item.name} ${item.shortDescription}`.toLowerCase().includes(q)),
    );
  }
  if (method === 'GET' && parts[0] === 'directory' && parts.length === 2)
    return directory[parts[1]]
      ? send(res, 200, directory[parts[1]])
      : send(res, 404, { message: 'Категория не найдена.' });
  if (method === 'GET' && parts[0] === 'directory' && parts.length === 3) {
    const item = findArticle(parts[1], parts[2]);
    return item
      ? send(res, 200, { ...item, authorId: item.authorId || 'arcanedice-team' })
      : send(res, 404, { message: 'Запись не найдена.' });
  }

  if (method === 'POST' && parts.join('/') === 'auth/register') {
    const body = await readBody(req);
    if (
      !body.username ||
      !body.email ||
      !body.password ||
      !['player', 'master'].includes(body.role)
    )
      return send(res, 400, { message: 'Нужны имя, почта, пароль и роль.' });
    if (String(body.password).length < 6)
      return send(res, 400, { message: 'Пароль должен содержать не менее 6 символов.' });
    if ([...users.values()].some((u) => u.email === body.email.toLowerCase()))
      return send(res, 409, { message: 'Этот адрес уже зарегистрирован.' });
    return signIn(res, createUser(body));
  }
  if (method === 'POST' && parts.join('/') === 'auth/login') {
    const body = await readBody(req);
    const user = [...users.values()].find(
      (u) => u.email === String(body.email || '').toLowerCase(),
    );
    if (!user || passwordHash(body.password || '', user.salt).hash !== user.hash)
      return send(res, 401, { message: 'Неверная почта или пароль.' });
    return signIn(res, user);
  }

  if (parts.join('/') === 'users/me' && method === 'GET') {
    const user = requireUser(req, res);
    return user ? send(res, 200, publicUser(user)) : undefined;
  }
  if (parts.join('/') === 'users/me/characters') {
    const user = requireUser(req, res);
    if (!user) return;
    if (method === 'GET') return send(res, 200, characters.get(user.id) || []);
    if (method === 'POST') {
      const body = await readBody(req);
      if (!body.name || !body.race || !body.characterClass)
        return send(res, 400, { message: 'Укажи имя, расу и класс героя.' });
      const hero = {
        id: crypto.randomUUID(),
        name: String(body.name).slice(0, 50),
        race: body.race,
        characterClass: body.characterClass,
      };
      characters.get(user.id).push(hero);
      return send(res, 201, hero);
    }
  }
  if (parts.join('/') === 'users/me/xp' && method === 'POST') {
    const user = requireUser(req, res);
    if (!user) return;
    const body = await readBody(req);
    const amount = Number(body.amount ?? body.xp);
    if (!Number.isFinite(amount) || amount <= 0)
      return send(res, 400, { message: 'Опыт должен быть положительным числом.' });
    user.xp += Math.floor(amount);
    user.level = levelForXp(user.xp);
    return send(res, 200, publicUser(user));
  }

  if (parts.join('/') === 'sessions' && method === 'GET')
    return send(
      res,
      200,
      sessions.filter((s) => s.status === 'open'),
    );
  if (parts.join('/') === 'sessions' && method === 'POST') {
    const user = requireUser(req, res);
    if (!user) return;
    if (user.role !== 'master')
      return send(res, 403, { message: 'Создавать сессии могут только мастера.' });
    const body = await readBody(req);
    if (!body.title || !body.date || !body.description)
      return send(res, 400, { message: 'Заполни название, дату и описание.' });
    const platform = body.platform || 'Discord';
    const session = {
      id: nextSessionId++,
      masterId: user.id,
      title: String(body.title).slice(0, 100),
      masterName: user.username,
      masterLevel: user.level,
      date: body.date,
      requiredLevel: body.requiredLevel || body.levelReq || '1-5',
      platform,
      format: /discord|online/i.test(platform) ? 'online' : 'offline',
      status: 'open',
      description: String(body.description).slice(0, 1200),
      slots: 4,
    };
    sessions.unshift(session);
    return send(res, 201, session);
  }
  if (parts[0] === 'sessions' && parts[2] === 'apply' && method === 'POST') {
    const user = requireUser(req, res);
    if (!user) return;
    if (user.role !== 'player') return send(res, 403, { message: 'Подать заявку могут игроки.' });
    const session = sessions.find((s) => String(s.id) === parts[1] && s.status === 'open');
    if (!session) return send(res, 404, { message: 'Сессия не найдена.' });
    const key = `${user.id}:${session.id}`;
    if (applications.has(key)) return send(res, 409, { message: 'Ты уже отправил заявку.' });
    applications.add(key);
    return send(res, 201, { message: 'Заявка отправлена.' });
  }

  if (parts.join('/') === 'notes') {
    const user = requireUser(req, res);
    if (!user) return;
    if (user.level < 7) return send(res, 403, { message: 'Заметки доступны с 7 уровня.' });
    if (method === 'GET') return send(res, 200, notes);
    if (method === 'POST') {
      const body = await readBody(req);
      if (!body.articleId || !body.title || !body.content)
        return send(res, 400, { message: 'Укажи ID статьи, заголовок и текст заметки.' });
      const note = {
        id: crypto.randomUUID(),
        articleId: String(body.articleId),
        title: String(body.title).slice(0, 100),
        content: String(body.content).slice(0, 2000),
        authorId: user.id,
        authorName: user.username,
        createdAt: new Date().toISOString(),
      };
      notes.push(note);
      return send(res, 201, note);
    }
  }
  return send(res, 404, { message: 'Маршрут API не найден.' });
}

function createServer() {
  return http.createServer((req, res) => {
    route(req, res).catch((error) => {
      if (!res.headersSent)
        send(res, 500, { message: error.message || 'Внутренняя ошибка сервера.' });
      else res.end();
    });
  });
}

if (require.main === module)
  createServer().listen(PORT, '127.0.0.1', () =>
    console.log(`ArcaneDice API: http://127.0.0.1:${PORT}`),
  );

module.exports = { createServer };
