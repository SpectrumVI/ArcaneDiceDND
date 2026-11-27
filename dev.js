const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const { resolve } = require('node:path');

const root = __dirname;
const apiPort = process.env.PORT || '3001';
const apiUrl = process.env.API_PROXY_TARGET || `http://127.0.0.1:${apiPort}`;
const vitePath = resolve(root, 'frontend/node_modules/vite/bin/vite.js');
const children = new Set();
let stopping = false;

function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) child.kill();
}

function start(name, script, args, cwd, env = process.env) {
  const child = spawn(process.execPath, [script, ...args], { cwd, env, stdio: 'inherit' });
  children.add(child);
  child.once('error', (error) => {
    console.error(`${name} не удалось запустить: ${error.message}`);
    stop(1);
  });
  child.once('exit', (code) => {
    children.delete(child);
    if (!stopping) {
      console.error(`${name} остановлен.`);
      stop(code || 1);
    }
  });
  return child;
}

async function apiIsReady() {
  try {
    const response = await fetch(`${apiUrl}/api/health`, { signal: AbortSignal.timeout(800) });
    return response.ok;
  } catch {
    return false;
  }
}

async function waitForApi() {
  for (let attempt = 0; attempt < 40; attempt++) {
    if (await apiIsReady()) return true;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return false;
}

async function main() {
  if (!existsSync(vitePath)) {
    console.error('Не найдены зависимости фронтенда. Сначала выполни: cd frontend; npm install');
    process.exitCode = 1;
    return;
  }

  process.on('SIGINT', () => stop());
  process.on('SIGTERM', () => stop());

  if (await apiIsReady()) {
    console.log(`Используется уже запущенный API: ${apiUrl}`);
  } else {
    start('Node API', resolve(root, 'backend/server.js'), [], root, {
      ...process.env,
      PORT: apiPort,
    });
    if (!(await waitForApi())) {
      console.error(`API не отвечает на ${apiUrl}. Проверь порт ${apiPort}.`);
      stop(1);
    }
  }

  if (!stopping) {
    start('Vite', vitePath, ['--host', '127.0.0.1'], resolve(root, 'frontend'), {
      ...process.env,
      API_PROXY_TARGET: apiUrl,
    });
  }
}

main().catch((error) => {
  console.error(error);
  stop(1);
});
