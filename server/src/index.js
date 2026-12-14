const config = require('./config');

if (!config.jwtSecret) {
  console.error('JWT_SECRET is not set. Copy server/.env.example to server/.env and fill it in.');
  process.exit(1);
}

const app = require('./app');

app.listen(config.port, () => {
  console.log(`Sweety API running on http://localhost:${config.port}`);
});
