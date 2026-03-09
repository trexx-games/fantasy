import 'dotenv/config';
import app from './app.js';
import { config } from './config/index.js';

app.listen(config.port, () => {
  console.log(`🚀 API rodando em http://localhost:${config.port}`);
  console.log(`   Pools: GET /api/pools`);
  console.log(`   Apostar: POST /api/bets`);
  console.log(`   Ordens: GET /api/orders`);
  console.log(`   Credenciais: POST /api/auth/credentials`);
});
