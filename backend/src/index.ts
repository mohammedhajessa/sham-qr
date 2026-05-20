import { buildApp } from './app.js';
import { env } from './lib/env.js';
import { startNonceCleanup } from './services/nonceCleanup.js';

const app = buildApp();

app.listen(env.PORT, '0.0.0.0', () => {
  console.log(`🎯 SmartAttend API listening on http://localhost:${env.PORT}`);
  console.log(`   Environment: ${env.NODE_ENV}`);
  startNonceCleanup();
});
