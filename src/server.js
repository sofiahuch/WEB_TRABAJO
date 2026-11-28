import 'dotenv/config';
import app from './app.js';
import db from './config/db.js';
import { initDb } from './db/init.js';

for (const name of ['DATABASE_URL', 'JWT_SECRET']) {
  if (!process.env[name]) {
    console.error(`Falta la variable de entorno ${name}. Copia .env.example a .env`);
    process.exit(1);
  }
}

const PORT = process.env.PORT || 3000;

// La BBDD puede tardar unos segundos en estar lista (docker compose): reintentamos
async function connectWithRetry(retries = 15, delayMs = 2000) {
  for (let i = 1; i <= retries; i++) {
    try {
      await db.raw('SELECT 1');
      return;
    } catch (err) {
      console.log(`[db] Esperando a la base de datos (${i}/${retries})...`);
      if (i === retries) throw err;
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
}

await connectWithRetry();
await initDb();

const server = app.listen(PORT, () => {
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
  console.log(`Documentación de la API en http://localhost:${PORT}/api-docs`);
});

async function shutdown() {
  server.close();
  await db.destroy();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
