const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('./server');

let server;
let baseUrl;
const adminEmail = 'operator@arcanedice.test';
const adminPassword = 'test-operator-password-42';

before(async () => {
  server = createServer({
    admin: { email: adminEmail, password: adminPassword, username: 'Оператор теста' },
  });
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
  await t.test('health, categories, featured entries, search and article details', async () => {
    const health = await request('/');
    assert.equal(health.response.status, 200);
    assert.equal(health.data.service, 'ArcaneDice API');

    const categories = await request('/api/directory/categories');
    assert.deepEqual(
      categories.data.map((item) => item.id),
      ['races', 'classes', 'spells', 'rules'],
    );

    const featured = await request('/api/directory/featured');
    assert.equal(featured.data.featuredRaces.length, 3);
    assert.equal(featured.data.featuredClasses[0].name, 'Воин');

    const search = await request('/api/directory/search?q=волшебник&category=classes');
    assert.equal(search.data.length, 1);
    assert.equal(search.data[0].id, 'wizard');

    const article = await request('/api/directory/races/elf');
    assert.equal(article.data.name, 'Эльф');
    assert.equal(Object.hasOwn(article.data, 'views'), false);
    assert.equal(Object.hasOwn(article.data, 'authorId'), false);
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
    assert.equal(
      (
        await request('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            username: 'Самозваный админ',
            email: `admin-${Date.now()}@example.test`,
            password: 'test-password-42',
            role: 'admin',
          }),
        })
      ).response.status,
      400,
    );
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
    assert.deepEqual((await request('/api/sessions')).data, []);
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
    assert.equal(created.data.slots, 4);

    assert.equal(
      (
        await request(`/api/sessions/${created.data.id}/apply`, {
          token: playerToken,
          method: 'POST',
          body: '{}',
        })
      ).response.status,
      201,
    );
    assert.equal((await request('/api/sessions')).data[0].slots, 3);
    const playerApplications = await request('/api/sessions/applications', { token: playerToken });
    assert.equal(playerApplications.data[0].status, 'pending');
    const masterApplications = await request('/api/sessions/applications', { token: masterToken });
    assert.equal(masterApplications.data[0].userName, 'Искатель');
    const unauthorizedDecision = await request(
      `/api/sessions/${created.data.id}/applications/${masterApplications.data[0].id}`,
      { token: playerToken, method: 'PATCH', body: JSON.stringify({ status: 'accepted' }) },
    );
    assert.equal(unauthorizedDecision.response.status, 403);
    const accepted = await request(
      `/api/sessions/${created.data.id}/applications/${masterApplications.data[0].id}`,
      { token: masterToken, method: 'PATCH', body: JSON.stringify({ status: 'accepted' }) },
    );
    assert.equal(accepted.data.status, 'accepted');

    const secondPlayer = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: 'Ещё один игрок',
        email: `player3-${Date.now()}@example.test`,
        password: 'test-password-42',
        role: 'player',
      }),
    });
    const secondApplication = await request(`/api/sessions/${created.data.id}/apply`, {
      token: secondPlayer.data.token,
      method: 'POST',
      body: '{}',
    });
    const rejected = await request(
      `/api/sessions/${created.data.id}/applications/${secondApplication.data.id}`,
      { token: masterToken, method: 'PATCH', body: JSON.stringify({ status: 'rejected' }) },
    );
    assert.equal(rejected.data.status, 'rejected');
    assert.equal((await request('/api/sessions')).data[0].slots, 3);

    const adminLogin = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: adminEmail, password: adminPassword }),
    });
    assert.equal(adminLogin.data.user.role, 'admin');
    const adminToken = adminLogin.data.token;
    const adminSessions = await request('/api/admin/sessions', { token: adminToken });
    assert.equal(adminSessions.data.length, 1);
    assert.equal(adminSessions.data[0].applicationCount, 2);
    assert.equal(
      (await request('/api/admin/sessions', { token: playerToken })).response.status,
      403,
    );

    const ticket = await request('/api/support/tickets', {
      token: playerToken,
      method: 'POST',
      body: JSON.stringify({ subject: 'Не открывается стол', message: 'Проверьте, пожалуйста.' }),
    });
    assert.equal(ticket.response.status, 201);
    assert.equal((await request('/api/support/tickets', { token: masterToken })).data.length, 0);
    const operatorQueue = await request('/api/support/tickets', { token: adminToken });
    assert.equal(operatorQueue.data.length, 1);
    const operatorReply = await request(`/api/support/tickets/${ticket.data.id}/messages`, {
      token: adminToken,
      method: 'POST',
      body: JSON.stringify({ message: 'Исправили, попробуйте ещё раз.' }),
    });
    assert.equal(operatorReply.data.status, 'waiting_user');
    const customerThread = await request(`/api/support/tickets/${ticket.data.id}`, {
      token: playerToken,
    });
    assert.equal(customerThread.data.messages.at(-1).authorRole, 'operator');
    assert.equal(
      (await request(`/api/support/tickets/${ticket.data.id}`, { token: masterToken })).response
        .status,
      403,
    );
    await request(`/api/support/tickets/${ticket.data.id}/status`, {
      token: adminToken,
      method: 'PATCH',
      body: JSON.stringify({ status: 'closed' }),
    });
    assert.equal(
      (
        await request(`/api/support/tickets/${ticket.data.id}/messages`, {
          token: playerToken,
          method: 'POST',
          body: JSON.stringify({ message: 'Спасибо.' }),
        })
      ).response.status,
      409,
    );
    assert.equal(
      (
        await request(`/api/sessions/${created.data.id}/apply`, {
          token: playerToken,
          method: 'POST',
          body: '{}',
        })
      ).response.status,
      409,
    );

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
