const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('./server');

let server;
let baseUrl;

before(async () => {
  server = createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server?.listening)
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
});

async function request(path, { token, ...options } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const data = response.status === 204 ? null : await response.json();
  return { response, data };
}

test('ArcaneDice API end-to-end demo flows', async (t) => {
  await t.test('health, categories, popular entries, search and article details', async () => {
    const health = await request('/');
    assert.equal(health.response.status, 200);
    assert.equal(health.data.service, 'ArcaneDice API');

    const categories = await request('/api/directory/categories');
    assert.deepEqual(
      categories.data.map((item) => item.id),
      ['races', 'classes', 'spells', 'rules'],
    );

    const popular = await request('/api/directory/popular');
    assert.equal(popular.data.popularRaces.length, 3);
    assert.equal(popular.data.popularClasses[0].name, 'Воин');

    const search = await request('/api/directory/search?q=волшебник&category=classes');
    assert.equal(search.data.length, 1);
    assert.equal(search.data[0].id, 'wizard');

    const article = await request('/api/directory/races/elf');
    assert.equal(article.data.name, 'Эльф');
    assert.equal(article.data.authorId, 'arcanedice-team');
    assert.equal((await request('/api/directory/races/missing')).response.status, 404);
  });

  await t.test('registration, login, profile and character creation', async () => {
    const email = `player-${Date.now()}@example.test`;
    const registration = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: 'Лира',
        email,
        password: 'test-password-42',
        role: 'player',
      }),
    });
    assert.equal(registration.response.status, 200);
    assert.ok(registration.data.token);
    const token = registration.data.token;
    assert.equal(token.split('.').length, 3);
    assert.equal(
      JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')).sub,
      registration.data.user.id,
    );

    const me = await request('/api/users/me', { token });
    assert.equal(me.data.username, 'Лира');
    assert.equal((await request('/api/users/me')).response.status, 401);
    const tamperedToken = token.slice(0, -1) + (token.endsWith('A') ? 'B' : 'A');
    assert.equal((await request('/api/users/me', { token: tamperedToken })).response.status, 401);
    assert.equal(
      (await request('/api/users/me', { token: token + '.extra' })).response.status,
      401,
    );

    const login = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password: 'test-password-42' }),
    });
    assert.equal(login.response.status, 200);
    assert.ok(login.data.token);

    const hero = await request('/api/users/me/characters', {
      token,
      method: 'POST',
      body: JSON.stringify({ name: 'Селена', race: 'Эльф', characterClass: 'Волшебник' }),
    });
    assert.equal(hero.response.status, 201);
    assert.equal((await request('/api/users/me/characters', { token })).data.length, 1);
    assert.equal(
      (
        await request('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password: 'incorrect' }),
        })
      ).response.status,
      401,
    );
  });

  await t.test('session applications, role restrictions, XP and level-seven notes', async () => {
    const player = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: 'Искатель',
        email: `player2-${Date.now()}@example.test`,
        password: 'test-password-42',
        role: 'player',
      }),
    });
    const playerToken = player.data.token;
    const session = (await request('/api/sessions')).data[0];
    assert.ok(session.id);
    assert.equal(
      (
        await request(`/api/sessions/${session.id}/apply`, {
          token: playerToken,
          method: 'POST',
          body: '{}',
        })
      ).response.status,
      201,
    );
    assert.equal(
      (
        await request(`/api/sessions/${session.id}/apply`, {
          token: playerToken,
          method: 'POST',
          body: '{}',
        })
      ).response.status,
      409,
    );
    assert.equal((await request('/api/notes', { token: playerToken })).response.status, 403);

    const master = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: 'Мастер',
        email: `master-${Date.now()}@example.test`,
        password: 'test-password-42',
        role: 'master',
      }),
    });
    const masterToken = master.data.token;
    assert.equal(
      (
        await request('/api/sessions', {
          token: playerToken,
          method: 'POST',
          body: JSON.stringify({
            title: 'Не должно создаться',
            date: '2026-12-01',
            description: 'Нет прав',
          }),
        })
      ).response.status,
      403,
    );
    const created = await request('/api/sessions', {
      token: masterToken,
      method: 'POST',
      body: JSON.stringify({
        title: 'Проверка башни',
        date: '2026-12-20T18:00',
        levelReq: '1-5',
        description: 'Тестовый сюжет',
      }),
    });
    assert.equal(created.response.status, 201);
    assert.equal(created.data.masterName, 'Мастер');
    assert.equal(created.data.masterId, master.data.user.id);

    const levelUp = await request('/api/users/me/xp', {
      token: masterToken,
      method: 'POST',
      body: JSON.stringify({ amount: 600 }),
    });
    assert.equal(levelUp.data.level, 7);
    const note = await request('/api/notes', {
      token: masterToken,
      method: 'POST',
      body: JSON.stringify({
        articleId: 'elf',
        title: 'Совет эльфам',
        content: 'Смотри под ноги.',
      }),
    });
    assert.equal(note.response.status, 201);
    assert.equal((await request('/api/notes', { token: masterToken })).data.length, 1);
  });
});
