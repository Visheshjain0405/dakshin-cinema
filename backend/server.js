const { env, validateEnv } = require('./src/config/env');
const connectDB = require('./src/config/db');
const app = require('./src/app');

async function startServer() {
  validateEnv();

  try {
    await connectDB();
    app.listen(env.port, () => {
      console.log(`[Server] Dakshin Cinema V1 Backend running on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('[Server] Startup failed:', err.message);
    process.exit(1);
  }
}

startServer();
