require('dotenv').config();

const DEV_SECRET = 'dev-only-secret-change-me';
const jwtSecret = process.env.JWT_SECRET || DEV_SECRET;

if (process.env.NODE_ENV === 'production' && jwtSecret === DEV_SECRET) {
  throw new Error('JWT_SECRET must be set in production');
}

module.exports = {
  port: Number(process.env.PORT) || 5001,
  mongoUrl: process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/roadify',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((o) => o.trim()),
  adminEmail: process.env.ADMIN_EMAIL,
  adminPassword: process.env.ADMIN_PASSWORD,
};
