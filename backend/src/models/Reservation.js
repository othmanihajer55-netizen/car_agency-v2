const mongoose = require('mongoose');
const { transform } = require('../utils/toJSON');
const { RESERVATION_STATUSES, PICKUP_LOCATIONS } = require('../utils/constants');

const reservationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    car: { type: mongoose.Schema.Types.ObjectId, ref: 'Car', required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    pickupLocation: { type: String, enum: PICKUP_LOCATIONS, default: 'Main Office' },
    days: { type: Number, required: true, min: 1 },
    totalPrice: { type: Number, required: true, min: 0 },
    status: { type: String, enum: RESERVATION_STATUSES, default: 'confirmed' },
  },
  { timestamps: true, toJSON: { transform } }
);

// Supports the overlap check that runs on every booking.
reservationSchema.index({ car: 1, status: 1, startDate: 1, endDate: 1 });

module.exports = mongoose.model('Reservation', reservationSchema);
