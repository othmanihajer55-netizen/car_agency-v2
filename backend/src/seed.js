const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const config = require('./config');
const { connectDB } = require('./db');
const Car = require('./models/Car');
const User = require('./models/User');

// `image` is a path under frontend/public (or a full https URL).
const SAMPLE_CARS = [
  { brand: 'Tesla', model: 'Model 3', year: 2025, category: 'Electric', pricePerDay: 79, seats: 5, doors: 4, transmission: 'Auto', fuel: 'Electric', color: '#c9d1d9', image: 'https://images.unsplash.com/photo-1731325624695-2ed0dcd73871?auto=format&fit=crop&fm=jpg&q=85&w=1600', description: 'Long-range electric sedan with a large touchscreen and driver assistance.' },
  { brand: 'BMW', model: 'X5', year: 2025, category: 'SUV', pricePerDay: 110, seats: 5, doors: 4, transmission: 'Auto', fuel: 'Diesel', color: '#2b3440', image: 'https://images.unsplash.com/photo-1635990215241-4d2805d729bb?auto=format&fit=crop&fm=jpg&q=85&w=1600', description: 'Comfortable and powerful SUV, well suited to long road trips.' },
  { brand: 'Ford', model: 'Mustang', year: 2024, category: 'Sports', pricePerDay: 99, seats: 4, doors: 2, transmission: 'Auto', fuel: 'Petrol', color: '#b3323b', image: 'https://images.unsplash.com/photo-1745946645137-66cfb274ee7d?auto=format&fit=crop&fm=jpg&q=85&w=1600', description: 'Classic muscle car with a V8 engine and strong road presence.' },
  { brand: 'Mercedes', model: 'C-Class', year: 2025, category: 'Luxury', pricePerDay: 95, seats: 5, doors: 4, transmission: 'Auto', fuel: 'Petrol', color: '#3a3f47', image: 'https://images.unsplash.com/photo-1652510055665-695240ec0076?auto=format&fit=crop&fm=jpg&q=85&w=1600', description: 'Refined luxury sedan with a premium interior.' },
  { brand: 'Toyota', model: 'Corolla Hybrid', year: 2024, category: 'Economy', pricePerDay: 45, seats: 5, doors: 4, transmission: 'Auto', fuel: 'Hybrid', color: '#8fa3b8', image: 'https://images.unsplash.com/photo-1559385988-439b04de16f8?auto=format&fit=crop&fm=jpg&q=85&w=1600', description: 'Fuel-efficient hybrid, ideal for city driving and budget trips.' },
  { brand: 'Mercedes', model: 'Sprinter', year: 2024, category: 'Van', pricePerDay: 140, seats: 9, doors: 4, transmission: 'Manual', fuel: 'Diesel', color: '#e5e7eb', image: 'https://images.unsplash.com/photo-1725458894508-4fb8bed9a21f?auto=format&fit=crop&fm=jpg&q=85&w=1600', description: 'Nine-seat van for groups, luggage and airport transfers.' },
];

// Adds photos to existing sample cars and inserts any that are missing. Safe to run again.
async function syncSampleCars() {
  for (const { brand, model, image, ...details } of SAMPLE_CARS) {
    await Car.updateOne(
      { brand, model },
      { $set: { image }, $setOnInsert: details },
      { upsert: true }
    );
  }
  console.log(`${SAMPLE_CARS.length} sample cars synced (photos set)`);
}

async function seed() {
  await connectDB(config.mongoUrl);

  if (config.adminEmail && config.adminPassword) {
    const exists = await User.exists({ email: config.adminEmail.toLowerCase() });
    if (exists) {
      console.log('Admin already exists, skipping');
    } else {
      await User.create({
        name: 'Roadify Admin',
        email: config.adminEmail,
        role: 'admin',
        passwordHash: await bcrypt.hash(config.adminPassword, 10),
      });
      console.log(`Admin created: ${config.adminEmail}`);
    }
  } else {
    console.warn('ADMIN_EMAIL and ADMIN_PASSWORD are not set: no admin created');
  }

  await syncSampleCars();
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
