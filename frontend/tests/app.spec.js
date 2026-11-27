import { expect, test } from '@playwright/test';

async function register(page, role = 'player') {
  await page.goto('/');
  await page.getByRole('button', { name: 'Войти' }).click();
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
  await page.getByLabel('Имя героя').fill(`Игрок ${Date.now()}`);
  await page.getByLabel('Электронная почта').fill(`${role}-${Date.now()}@example.test`);
  await page.getByLabel('Пароль').fill('demo-password-42');
  await expect(page.getByLabel('Кем ты будешь?')).toHaveCSS('border-radius', '5px');
  await page.getByLabel('Кем ты будешь?').selectOption(role);
  await page.getByRole('button', { name: 'Создать аккаунт' }).click();
  await expect(page.getByTitle('Профиль')).toBeVisible();
}

test('главная загружается с популярными статьями и сессиями', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem(
      'arcane_user',
      JSON.stringify({ username: 'bogdankyzmin11@gmail.com', role: 'player' }),
    );
  });
  await page.setViewportSize({ width: 1240, height: 890 });
  await page.goto('/');
  await expect(page).toHaveTitle('ArcaneDice');
  const mage = page.getByRole('img', { name: 'Маг с посохом' });
  await expect(mage).toBeVisible();
  await page.screenshot({ path: 'test-results/home-wizard-check.png' });
  await expect(page.locator('.hero h1')).toContainText('Мир полон');
  await expect(page.getByText('Эльф', { exact: true })).toBeVisible();
  await expect(page.getByText('Проклятие Страда')).toBeVisible();
  await expect(page.locator('.api-status')).toHaveCount(0);
  expect(pageErrors).toEqual([]);
});

test('категории и поиск справочника возвращают статью правильной категории', async ({ page }) => {
  await page.goto('/#/directory');
  await expect(page.getByRole('tab', { name: 'Расы' })).toHaveClass(/active/);
  await page.getByRole('tab', { name: 'Классы' }).click();
  await expect(page.locator('.directory-card h3').first()).toHaveText('Воин');
  await page.getByPlaceholder('Найти в библиотеке...').fill('Волшебник');
  await expect(page.locator('.directory-card h3')).toHaveText(['Волшебник']);
  await page.getByRole('button', { name: 'Читать' }).click();
  await expect(page.getByRole('dialog')).toContainText('Волшебник');
});

test('фильтры гильдии отбирают сессии по уровню и формату', async ({ page }) => {
  await page.goto('/#/guild');
  await expect(page.locator('.session-card')).toHaveCount(3);

  const levelFilter = page.getByRole('combobox', { name: 'УРОВЕНЬ' });
  await expect(levelFilter).toHaveCSS('border-radius', '5px');
  await levelFilter.click();
  await expect(page.locator('.filter-options')).toHaveCSS('border-radius', '5px');
  await page.getByRole('option', { name: '5-10' }).click();
  await expect(page.locator('.session-card h3')).toHaveText(['Последний поезд на север']);

  await page.getByRole('combobox', { name: 'УРОВЕНЬ' }).click();
  await page.getByRole('option', { name: 'Любой уровень' }).click();
  await page.getByRole('combobox', { name: 'ФОРМАТ' }).click();
  await page.getByRole('option', { name: 'Офлайн' }).click();
  await expect(page.locator('.session-card h3')).toHaveText(['Последний поезд на север']);
});

test('фильтр ближайших дат скрывает прошедшие сессии', async ({ page }) => {
  await page.route('**/api/sessions', (route) =>
    route.fulfill({
      json: [
        {
          id: 201,
          title: 'Предстоящее приключение',
          masterName: 'Наталья',
          masterLevel: 7,
          date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          requiredLevel: '1-3',
          platform: 'Discord',
          format: 'online',
          description: 'Скоро',
          slots: 2,
        },
        {
          id: 202,
          title: 'Прошедшее приключение',
          masterName: 'Илья',
          masterLevel: 5,
          date: '2020-01-01T18:00:00',
          requiredLevel: '1-5',
          platform: 'Discord',
          format: 'online',
          description: 'Уже прошло',
          slots: 2,
        },
      ],
    }),
  );

  await page.goto('/#/guild');
  await expect(page.locator('.session-card')).toHaveCount(2);
  await page.getByRole('combobox', { name: 'КОГДА' }).click();
  await page.getByRole('option', { name: 'Ближайшие' }).click();

  await expect(page.locator('.session-card h3')).toHaveText(['Предстоящее приключение']);
});

test('пагинация справочника открывает следующие статьи и возвращается назад', async ({ page }) => {
  await page.route('**/api/directory/races', (route) =>
    route.fulfill({
      json: Array.from({ length: 7 }, (_, index) => ({
        id: 'race-' + (index + 1),
        name: 'Раса ' + (index + 1),
        type: 'Раса',
        shortDescription: 'Описание записи ' + (index + 1),
        views: 0,
      })),
    }),
  );

  await page.goto('/#/directory');
  await expect(page.locator('.directory-card')).toHaveCount(6);
  await page.getByRole('button', { name: 'Вперёд' }).click();
  await expect(page.locator('.directory-card h3')).toHaveText(['Раса 7']);
  await page.getByRole('button', { name: 'Назад' }).click();
  await expect(page.locator('.directory-card')).toHaveCount(6);
});

test('игрок регистрируется, создаёт героя и подаёт заявку на сессию', async ({ page }) => {
  await register(page, 'player');
  await page.getByTitle('Профиль').click();
  await expect(page.getByRole('heading', { name: 'Мои герои' })).toBeVisible();
  await page.getByRole('button', { name: 'Создать героя' }).click();
  await page.getByLabel('Имя героя').fill('Лира Тестовая');
  await page.getByLabel('Раса').selectOption({ label: 'Эльф' });
  await page.getByLabel('Класс').selectOption({ label: 'Волшебник' });
  await page.getByRole('button', { name: 'Сохранить героя' }).click();
  await expect(page.getByText('Лира Тестовая')).toBeVisible();
  await page.getByRole('navigation').getByRole('link', { name: 'Гильдия' }).click();
  await page.getByRole('button', { name: 'Подать заявку' }).first().click();
  await expect(page.getByRole('status')).toContainText('Заявка отправлена');
});

test('мастер создаёт сессию, которая появляется в гильдии', async ({ page }) => {
  await register(page, 'master');
  await page.getByRole('navigation').getByRole('link', { name: 'Гильдия' }).click();
  await page.getByRole('button', { name: 'Создать сессию' }).click();
  const title = `Тестовое приключение ${Date.now()}`;
  await page.getByLabel('Название кампании').fill(title);
  const future = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  const dateValue = `${future.getFullYear()}-${String(future.getMonth() + 1).padStart(2, '0')}-${String(future.getDate()).padStart(2, '0')}T19:00`;
  await page.getByLabel('Дата и время').fill(dateValue);
  await page.getByLabel('Описание').fill('Проверка публикации сессии.');
  await page.getByRole('button', { name: 'Опубликовать сессию' }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await page.getByTitle('Профиль').click();
  await expect(page.getByRole('heading', { name: 'Мои сессии' })).toBeVisible();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
});

test('пользователь 7 уровня добавляет заметку к статье', async ({ page }) => {
  await register(page, 'player');
  const token = await page.evaluate(() => localStorage.getItem('arcane_token'));
  const leveledUser = await page.evaluate(async (authToken) => {
    const response = await fetch('/api/users/me/xp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ amount: 600 }),
    });
    return response.json();
  }, token);
  expect(leveledUser.level).toBe(7);

  await page.getByTitle('Профиль').click();
  await expect(page.getByRole('heading', { name: 'Заметки гильдии' })).toBeVisible();
  await page.getByRole('button', { name: 'Добавить заметку' }).click();
  await page.getByLabel('ID статьи справочника').fill('elf');
  await page.getByLabel('Заголовок').fill('Подсказка из теста');
  await page.getByLabel('Текст заметки').fill('Проверяй старые записи в библиотеке.');
  await page.getByRole('button', { name: 'Сохранить заметку' }).click();
  await expect(page.locator('.note-card strong')).toHaveText('Подсказка из теста');
});

test('мобильная навигация открывает гильдию', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('img', { name: 'Маг с посохом' })).toBeVisible();
  const heroHeadingFits = await page
    .locator('.hero h1')
    .evaluate((element) => element.scrollWidth <= element.clientWidth);
  expect(heroHeadingFits).toBe(true);
  await page.screenshot({ path: 'test-results/home-wizard-mobile.png' });
  await page.getByRole('button', { name: 'Открыть меню' }).click();
  await page.getByRole('navigation').getByRole('link', { name: 'Гильдия' }).click();
  await expect(page.locator('.guild-intro h1')).toContainText('Гильдия');
});
