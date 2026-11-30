const mongoose = require('mongoose');

// Retries so the API can start before MongoDB is ready (common with Docker Compose).
async function connectDB(url, { retries = 10, delayMs = 3000 } = {}) {
  mongoose.set('strictQuery', true);
  for (let attempt = 1; ; attempt += 1) {
    try {
      await mongoose.connect(url, { serverSelectionTimeoutMS: 5000 });
      console.log('MongoDB connected');
      return mongoose.connection;
    } catch (err) {
      if (attempt >= retries) throw err;
      console.warn(`MongoDB not ready (attempt ${attempt}/${retries}), retrying in ${delayMs} ms`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

module.exports = { connectDB };
