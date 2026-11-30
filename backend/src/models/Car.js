const mongoose = require('mongoose');
const { transform } = require('../utils/toJSON');
const { CATEGORIES } = require('../utils/constants');

const carSchema = new mongoose.Schema(
  {
    brand: { type: String, required: [true, 'Brand is required'], trim: true, maxlength: 60 },
    model: { type: String, required: [true, 'Model is required'], trim: true, maxlength: 60 },
    year: { type: Number, required: true, min: 2000, max: 2100 },
    category: { type: String, required: true, enum: CATEGORIES },
    pricePerDay: { type: Number, required: true, min: 1 },
    seats: { type: Number, default: 5, min: 1, max: 9 },
    doors: { type: Number, default: 4, min: 2, max: 5 },
    transmission: { type: String, enum: ['Auto', 'Manual'], default: 'Auto' },
    fuel: { type: String, enum: ['Petrol', 'Diesel', 'Electric', 'Hybrid'], default: 'Petrol' },
    color: { type: String, default: '#3fd6c6', match: [/^#[0-9a-fA-F]{6}$/, 'Color must be a hex value'] },
    description: { type: String, default: '', maxlength: 500 },
    image: { type: String, default: '', trim: true, maxlength: 300 },
    status: { type: String, enum: ['available', 'maintenance'], default: 'available' },
  },
  { timestamps: true, toJSON: { transform } }
);

module.exports = mongoose.model('Car', carSchema);
