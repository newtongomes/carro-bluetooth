import { config } from './config.js';
import { createApp } from './app.js';
import { initDb } from './lib/init-db.js';

await initDb();
createApp().listen(config.port, () => {
  console.log(`API da Código Kid rodando em http://localhost:${config.port}`);
});
