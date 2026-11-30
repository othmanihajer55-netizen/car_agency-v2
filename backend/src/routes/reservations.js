const router = require('express').Router();
const Car = require('../models/Car');
const Reservation = require('../models/Reservation');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { HttpError, asyncHandler } = require('../utils/errors');
const { ACTIVE_STATUSES, calculatePrice, countDays, parseDateRange } = require('../utils/booking');
const { PICKUP_LOCATIONS, RESERVATION_STATUSES } = require('../utils/constants');

// An active reservation for the same car whose dates overlap [start, end).
async function findConflict(carId, start, end, excludeId) {
  const filter = {
    car: carId,
    status: { $in: ACTIVE_STATUSES },
    startDate: { $lt: end },
    endDate: { $gt: start },
  };
  if (excludeId) filter._id = { $ne: excludeId };
  return Reservation.exists(filter);
}

// POST /api/reservations  (logged-in user books a car)
router.post('/', requireAuth, asyncHandler(async (req, res) => {
  const { carId, startDate, endDate, pickupLocation = 'Main Office' } = req.body || {};
  if (!carId || !startDate || !endDate) throw new HttpError(400, 'carId, startDate and endDate are required');
  if (!PICKUP_LOCATIONS.includes(pickupLocation)) throw new HttpError(400, 'Invalid pickup location');

  const range = parseDateRange(startDate, endDate);
  if (range.error) throw new HttpError(400, range.error);

  const car = await Car.findById(carId);
  if (!car) throw new HttpError(404, 'Car not found');
  if (car.status !== 'available') throw new HttpError(409, 'This car is currently under maintenance');
  if (await findConflict(car._id, range.start, range.end)) {
    throw new HttpError(409, 'This car is already booked for these dates');
  }

  const reservation = await Reservation.create({
    user: req.user._id,
    car: car._id,
    startDate: range.start,
    endDate: range.end,
    pickupLocation,
    days: countDays(range.start, range.end),
    totalPrice: calculatePrice(car.pricePerDay, range.start, range.end),
  });
  await reservation.populate('car');
  res.status(201).json({ reservation });
}));

// GET /api/reservations/mine
router.get('/mine', requireAuth, asyncHandler(async (req, res) => {
  const reservations = await Reservation.find({ user: req.user._id })
    .populate('car')
    .sort({ startDate: -1 });
  res.json({ reservations });
}));

// GET /api/reservations  (admin, optional ?status=)
router.get('/', requireAuth, requireAdmin, asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) {
    if (!RESERVATION_STATUSES.includes(req.query.status)) throw new HttpError(400, 'Invalid status filter');
    filter.status = req.query.status;
  }
  const reservations = await Reservation.find(filter)
    .populate('car')
    .populate('user', 'name email')
    .sort({ createdAt: -1 });
  res.json({ reservations });
}));

// PATCH /api/reservations/:id/cancel  (owner or admin)
router.patch('/:id/cancel', requireAuth, asyncHandler(async (req, res) => {
  const reservation = await Reservation.findById(req.params.id);
  if (!reservation) throw new HttpError(404, 'Reservation not found');

  const isOwner = reservation.user.equals(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new HttpError(403, 'You can only cancel your own reservations');
  }
  if (!ACTIVE_STATUSES.includes(reservation.status)) {
    throw new HttpError(400, `A ${reservation.status} reservation cannot be cancelled`);
  }

  reservation.status = 'cancelled';
  await reservation.save();
  res.json({ reservation });
}));

// PATCH /api/reservations/:id/status  (admin)
router.patch('/:id/status', requireAuth, requireAdmin, asyncHandler(async (req, res) => {
  const { status } = req.body || {};
  if (!RESERVATION_STATUSES.includes(status)) throw new HttpError(400, 'Invalid status');

  const reservation = await Reservation.findById(req.params.id);
  if (!reservation) throw new HttpError(404, 'Reservation not found');

  // Re-activating a cancelled booking must not double-book the car.
  const reactivating = ACTIVE_STATUSES.includes(status) && !ACTIVE_STATUSES.includes(reservation.status);
  if (reactivating && (await findConflict(reservation.car, reservation.startDate, reservation.endDate, reservation._id))) {
    throw new HttpError(409, 'The car is already booked for these dates');
  }

  reservation.status = status;
  await reservation.save();
  await reservation.populate('car');
  await reservation.populate('user', 'name email');
  res.json({ reservation });
}));

module.exports = router;
