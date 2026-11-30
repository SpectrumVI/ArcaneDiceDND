// Demo API for ArcaneDice. Uses only Node.js built-in modules and in-memory storage.
const http = require('node:http');
const crypto = require('node:crypto');
const { URL } = require('node:url');

const PORT = Number(process.env.PORT || 3001);
const JWT_SECRET =
  process.env.JWT_SECRET ||
  (process.env.NODE_ENV === 'production' ? '' : crypto.randomBytes(32).toString('base64url'));
if (Buffer.byteLength(JWT_SECRET, 'utf8') < 32)
  throw new Error('Задай JWT_SECRET длиной не менее 32 байт.');
const users = new Map();
const characters = new Map();
const applications = [];
const supportTickets = [];
const notes = [];
const now = Date.now();
let nextUserId = 1;
let nextSessionId = 1;
let nextApplicationId = 1;
let nextTicketId = 1;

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
    },
    {
      id: 'tiefling',
      name: 'Тифлинг',
      type: 'Раса',
      shortDescription:
        'Наследники древнего договора. Рога и хвост - лишь часть истории, которую они пишут сами.',
      fullText:
        'Тифлинги несут в себе след древней связи с нижними планами, но сами определяют, кем стать.',
    },
    {
      id: 'halfling',
      name: 'Полурослик',
      type: 'Раса',
      shortDescription:
        'Отважные, удивительно удачливые и всегда готовые разделить последний пирог.',
    },
    {
      id: 'dragonborn',
      name: 'Драконорождённый',
      type: 'Раса',
      shortDescription: 'Драконья кровь, гордая осанка и дыхание, способное изменить ход битвы.',
    },
    {
      id: 'human',
      name: 'Человек',
      type: 'Раса',
      shortDescription:
        'Любопытство и амбиции помогают людям найти своё место в любом уголке мира.',
    },
    {
      id: 'aasimar',
      name: 'Аасимар',
      type: 'Раса',
      shortDescription:
        'Наследники небесной силы, чьи дары помогают защищать и поддерживать союзников.',
    },
    {
      id: 'githzerai',
      name: 'Гитцерай',
      type: 'Раса',
      shortDescription:
        'Народ, закалённый дисциплиной, сосредоточенностью и испытаниями иных миров.',
    },
    {
      id: 'gnome',
      name: 'Гном',
      type: 'Раса',
      shortDescription:
        'Любознательные мастера и исследователи, которые находят необычные решения.',
    },
    {
      id: 'half-orc',
      name: 'Полуорк',
      type: 'Раса',
      shortDescription: 'Выносливые и решительные герои, которые сами выбирают свой путь.',
    },
  ],
  classes: [
    {
      id: 'fighter',
      name: 'Воин',
      type: 'Класс',
      shortDescription:
        'Мастер оружия и тактики. Воин одинаково надёжен на передовой и в решающий момент.',
    },
    {
      id: 'wizard',
      name: 'Волшебник',
      type: 'Класс',
      shortDescription:
        'Исследователь тайной магии, превращающий годы учёбы в одно точное заклинание.',
    },
    {
      id: 'rogue',
      name: 'Плут',
      type: 'Класс',
      shortDescription: 'Ловкие руки, ясный ум и привычка оказаться там, где противник не ждёт.',
    },
    {
      id: 'cleric',
      name: 'Жрец',
      type: 'Класс',
      shortDescription: 'Сила веры поддерживает союзников и направляет божественную энергию.',
    },
    {
      id: 'ranger',
      name: 'Следопыт',
      type: 'Класс',
      shortDescription: 'Путеводная звезда отряда в дикой местности и меткий защитник границ.',
    },
    {
      id: 'bard',
      name: 'Бард',
      type: 'Класс',
      shortDescription: 'Музыка, истории и магия слова, способные изменить настроение целого мира.',
    },
    {
      id: 'barbarian',
      name: 'Варвар',
      type: 'Класс',
      shortDescription: 'Ярость и стойкость помогают варвару выдержать натиск и защитить отряд.',
    },
    {
      id: 'druid',
      name: 'Друид',
      type: 'Класс',
      shortDescription: 'Связь с природой открывает друиду путь к магии и перемене облика.',
    },
    {
      id: 'monk',
      name: 'Монах',
      type: 'Класс',
      shortDescription: 'Тренировка тела и разума превращает движения монаха в точное оружие.',
    },
    {
      id: 'paladin',
      name: 'Паладин',
      type: 'Класс',
      shortDescription: 'Клятва паладина направляет его силу и помогает оберегать союзников.',
    },
    {
      id: 'sorcerer',
      name: 'Чародей',
      type: 'Класс',
      shortDescription: 'Врождённый источник магии позволяет чародею менять ход столкновения.',
    },
    {
      id: 'warlock',
      name: 'Колдун',
      type: 'Класс',
      shortDescription: 'Силу колдун получает через договор с загадочным покровителем.',
    },
    {
      id: 'artificer',
      name: 'Изобретатель',
      type: 'Класс',
      shortDescription:
        'Изобретатель соединяет ремесло, инструменты и магию в полезных устройствах.',
    },
  ],
  spells: [
    {
      id: 'firebolt',
      name: 'Огненный снаряд',
      type: 'Заклинание',
      shortDescription: 'Искра превращается в точный сгусток пламени и летит к выбранной цели.',
    },
    {
      id: 'healing-word',
      name: 'Лечащее слово',
      type: 'Заклинание',
      shortDescription: 'Короткая молитва возвращает союзнику силы на расстоянии.',
    },
    {
      id: 'mage-hand',
      name: 'Волшебная рука',
      type: 'Заклинание',
      shortDescription: 'Полупрозрачная ладонь помогает достать предмет или проверить ловушку.',
    },
    {
      id: 'shield',
      name: 'Щит',
      type: 'Заклинание',
      shortDescription: 'Магический барьер возникает в нужное мгновение и отклоняет удар.',
    },
  ],
  rules: [
    {
      id: 'first-game',
      name: 'Первое приключение',
      type: 'Правило',
      shortDescription:
        'Что взять с собой, как проходит игровой вечер и почему не нужно готовиться заранее.',
    },
    {
      id: 'dice',
      name: 'Броски костей',
      type: 'Правило',
      shortDescription:
        'Короткое объяснение броска d20, проверок навыков и того, как работает удача.',
    },
    {
      id: 'combat',
      name: 'Как проходит бой',
      type: 'Правило',
      shortDescription: 'Порядок хода, действия, перемещение и командная работа в столкновении.',
    },
  ],
};
const sessions = [];

function send(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || 'http://127.0.0.1:5173',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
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
    if (
      !payload.sub ||
      !Number.isFinite(Number(payload.exp)) ||
      Number(payload.exp) <= Math.floor(Date.now() / 1000)
    )
      return null;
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
function isStaff(user) {
  return user?.role === 'admin' || user?.role === 'operator';
}
function bootstrapStaffAccount(role, config = {}, prefix, localDefaults) {
  const configuredEmail = config.email ?? process.env[`${prefix}_EMAIL`];
  const configuredPassword = config.password ?? process.env[`${prefix}_PASSWORD`];
  const hasExplicitCredentials = configuredEmail != null || configuredPassword != null;
  const email = String(
    hasExplicitCredentials ? (configuredEmail ?? '') : (localDefaults?.email ?? ''),
  )
    .trim()
    .toLowerCase();
  const password = String(
    hasExplicitCredentials ? (configuredPassword ?? '') : (localDefaults?.password ?? ''),
  );
  if (!email && !password) return;
  if (!email || password.length < 12)
    throw new Error(`${prefix}_EMAIL и ${prefix}_PASSWORD обязательны; пароль — от 12 символов.`);
  const existing = [...users.values()].find((user) => user.email === email);
  if (existing) {
    if (existing.role !== role)
      throw new Error(`Почта ${email} уже занята учётной записью другой роли.`);
    return;
  }
  createUser({
    username: String(
      config.username ?? process.env[`${prefix}_USERNAME`] ?? localDefaults?.username ?? role,
    ).slice(0, 40),
    email,
    password,
    role,
  });
}
function bootstrapStaff(options = {}) {
  const localDefaults =
    process.env.NODE_ENV === 'production'
      ? {}
      : {
          admin: {
            email: 'admin@arcanedice.local',
            password: 'ArcaneDiceAdmin-2026!',
            username: 'Администратор',
          },
          operator: {
            email: 'operator@arcanedice.local',
            password: 'ArcaneDiceOperator-2026!',
            username: 'Оператор',
          },
        };
  bootstrapStaffAccount('admin', options.admin, 'ADMIN', localDefaults.admin);
  bootstrapStaffAccount('operator', options.operator, 'OPERATOR', localDefaults.operator);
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
  if (method === 'GET' && parts.join('/') === 'directory/featured')
    return send(res, 200, {
      featuredRaces: directory.races.slice(0, 3),
      featuredClasses: directory.classes.slice(0, 3),
      featuredSpells: directory.spells.slice(0, 3),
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
    return item ? send(res, 200, item) : send(res, 404, { message: 'Запись не найдена.' });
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
      sessions
        .filter((session) => session.status === 'open')
        .map((session) => {
          const user = authUser(req);
          const application = applications.find(
            (entry) => entry.sessionId === session.id && entry.userId === user?.id,
          );
          return { ...session, applicationStatus: application?.status || null };
        }),
    );
  if (parts.join('/') === 'sessions/applications' && method === 'GET') {
    const user = requireUser(req, res);
    if (!user) return;
    return send(
      res,
      200,
      applications
        .filter((application) => {
          const session = sessions.find((item) => item.id === application.sessionId);
          return (
            user.role === 'admin' ||
            (user.role === 'master' && session?.masterId === user.id) ||
            application.userId === user.id
          );
        })
        .map((application) => {
          const session = sessions.find((item) => item.id === application.sessionId);
          return {
            ...application,
            sessionTitle: session?.title || 'Удалённая сессия',
            masterName: session?.masterName || '',
          };
        }),
    );
  }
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
      capacity: 4,
    };
    sessions.unshift(session);
    return send(res, 201, session);
  }
  if (parts[0] === 'sessions' && parts[2] === 'apply' && method === 'POST') {
    const user = requireUser(req, res);
    if (!user) return;
    if (!['player', 'master'].includes(user.role))
      return send(res, 403, { message: 'Заявки могут подавать игроки и мастера.' });
    const session = sessions.find((s) => String(s.id) === parts[1] && s.status === 'open');
    if (!session) return send(res, 404, { message: 'Сессия не найдена.' });
    if (session.slots < 1) return send(res, 409, { message: 'Свободных мест больше нет.' });
    if (session.masterId === user.id)
      return send(res, 403, { message: 'Нельзя подать заявку на собственную сессию.' });
    if (applications.some((entry) => entry.userId === user.id && entry.sessionId === session.id))
      return send(res, 409, { message: 'Ты уже отправил заявку на эту сессию.' });
    const application = {
      id: nextApplicationId++,
      sessionId: session.id,
      userId: user.id,
      userName: user.username,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    applications.unshift(application);
    session.slots -= 1;
    return send(res, 201, { ...application, message: 'Заявка отправлена мастеру.' });
  }
  if (parts[0] === 'sessions' && parts[2] === 'applications' && method === 'PATCH') {
    const user = requireUser(req, res);
    if (!user) return;
    const session = sessions.find((item) => String(item.id) === parts[1]);
    const application = applications.find(
      (entry) => String(entry.id) === parts[3] && String(entry.sessionId) === parts[1],
    );
    if (!session || !application) return send(res, 404, { message: 'Заявка не найдена.' });
    if (user.role !== 'admin' && (user.role !== 'master' || session.masterId !== user.id))
      return send(res, 403, { message: 'Управлять заявками может только мастер этой сессии.' });
    if (application.status !== 'pending')
      return send(res, 409, { message: 'Эта заявка уже обработана.' });
    const { status } = await readBody(req);
    if (!['accepted', 'rejected'].includes(status))
      return send(res, 400, { message: 'Выбери принятие или отклонение заявки.' });
    application.status = status;
    application.updatedAt = new Date().toISOString();
    if (status === 'rejected') session.slots = Math.min(session.capacity || 4, session.slots + 1);
    return send(res, 200, application);
  }
  if (parts[0] === 'admin' && parts[1] === 'sessions' && method === 'GET') {
    const user = requireUser(req, res);
    if (!user) return;
    if (user.role !== 'admin')
      return send(res, 403, { message: 'Доступ только для администратора.' });
    return send(
      res,
      200,
      sessions.map((session) => ({
        ...session,
        applicationCount: applications.filter((entry) => entry.sessionId === session.id).length,
      })),
    );
  }
  if (
    parts[0] === 'admin' &&
    parts[1] === 'sessions' &&
    parts[3] === 'status' &&
    method === 'PATCH'
  ) {
    const user = requireUser(req, res);
    if (!user) return;
    if (user.role !== 'admin')
      return send(res, 403, { message: 'Доступ только для администратора.' });
    const session = sessions.find((item) => String(item.id) === parts[2]);
    if (!session) return send(res, 404, { message: 'Сессия не найдена.' });
    const { status } = await readBody(req);
    if (!['open', 'closed'].includes(status))
      return send(res, 400, { message: 'Статус должен быть открытым или закрытым.' });
    session.status = status;
    return send(res, 200, session);
  }

  if (parts.join('/') === 'support/tickets' && method === 'GET') {
    const user = requireUser(req, res);
    if (!user) return;
    const visibleTickets = supportTickets.filter(
      (ticket) => isStaff(user) || ticket.userId === user.id,
    );
    return send(
      res,
      200,
      visibleTickets.map((ticket) => ({
        ...ticket,
        messages: undefined,
        latestMessage: ticket.messages.at(-1)?.text || '',
      })),
    );
  }
  if (parts.join('/') === 'support/tickets' && method === 'POST') {
    const user = requireUser(req, res);
    if (!user) return;
    const body = await readBody(req);
    const subject = String(body.subject || '').trim();
    const message = String(body.message || '').trim();
    if (!subject || !message) return send(res, 400, { message: 'Укажи тему и опиши проблему.' });
    if (subject.length > 100 || message.length > 2000)
      return send(res, 400, { message: 'Тема: до 100 символов, сообщение: до 2000.' });
    const ticket = {
      id: nextTicketId++,
      userId: user.id,
      userName: user.username,
      subject,
      status: 'waiting_operator',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: [
        {
          id: crypto.randomUUID(),
          authorId: user.id,
          authorName: user.username,
          authorRole: 'user',
          text: message,
          createdAt: new Date().toISOString(),
        },
      ],
    };
    supportTickets.unshift(ticket);
    return send(res, 201, ticket);
  }
  if (parts[0] === 'support' && parts[1] === 'tickets' && parts.length === 3 && method === 'GET') {
    const user = requireUser(req, res);
    if (!user) return;
    const ticket = supportTickets.find((entry) => String(entry.id) === parts[2]);
    if (!ticket) return send(res, 404, { message: 'Обращение не найдено.' });
    if (!isStaff(user) && ticket.userId !== user.id)
      return send(res, 403, { message: 'Это обращение принадлежит другому пользователю.' });
    return send(res, 200, ticket);
  }
  if (
    parts[0] === 'support' &&
    parts[1] === 'tickets' &&
    parts[3] === 'messages' &&
    method === 'POST'
  ) {
    const user = requireUser(req, res);
    if (!user) return;
    const ticket = supportTickets.find((entry) => String(entry.id) === parts[2]);
    if (!ticket) return send(res, 404, { message: 'Обращение не найдено.' });
    if (!isStaff(user) && ticket.userId !== user.id)
      return send(res, 403, { message: 'Это обращение принадлежит другому пользователю.' });
    if (ticket.status === 'closed')
      return send(res, 409, { message: 'Обращение закрыто. Создай новое, если нужна помощь.' });
    const text = String((await readBody(req)).message || '').trim();
    if (!text) return send(res, 400, { message: 'Напиши сообщение.' });
    if (text.length > 2000)
      return send(res, 400, { message: 'Сообщение должно быть короче 2000 символов.' });
    const message = {
      id: crypto.randomUUID(),
      authorId: user.id,
      authorName: user.username,
      authorRole: isStaff(user) ? 'operator' : 'user',
      text,
      createdAt: new Date().toISOString(),
    };
    ticket.messages.push(message);
    ticket.updatedAt = message.createdAt;
    ticket.status = isStaff(user) ? 'waiting_user' : 'waiting_operator';
    return send(res, 201, ticket);
  }
  if (
    parts[0] === 'support' &&
    parts[1] === 'tickets' &&
    parts[3] === 'status' &&
    method === 'PATCH'
  ) {
    const user = requireUser(req, res);
    if (!user) return;
    if (!isStaff(user)) return send(res, 403, { message: 'Доступ только для оператора.' });
    const ticket = supportTickets.find((entry) => String(entry.id) === parts[2]);
    if (!ticket) return send(res, 404, { message: 'Обращение не найдено.' });
    const { status } = await readBody(req);
    if (!['waiting_operator', 'closed'].includes(status))
      return send(res, 400, { message: 'Недопустимый статус обращения.' });
    ticket.status = status;
    ticket.updatedAt = new Date().toISOString();
    return send(res, 200, ticket);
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

function createServer(options = {}) {
  bootstrapStaff(options);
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
