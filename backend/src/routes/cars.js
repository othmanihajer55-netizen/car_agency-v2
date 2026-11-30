const router = require('express').Router();
const Car = require('../models/Car');
const Reservation = require('../models/Reservation');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { HttpError, asyncHandler } = require('../utils/errors');
const { ACTIVE_STATUSES, parseDateRange } = require('../utils/booking');

const CAR_FIELDS = [
  'brand', 'model', 'year', 'category', 'pricePerDay', 'seats', 'doors',
  'transmission', 'fuel', 'color', 'description', 'image', 'status',
];

const SORTS = {
  'price-asc': { pricePerDay: 1 },
  'price-desc': { pricePerDay: -1 },
  newest: { createdAt: -1 },
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Only whitelisted fields can be written, so clients cannot set internal values.
function pickCarFields(body = {}) {
  return Object.fromEntries(
    CAR_FIELDS.filter((key) => body[key] !== undefined).map((key) => [key, body[key]])
  );
}

// GET /api/cars?category=&search=&maxPrice=&sort=&startDate=&endDate=
router.get('/', asyncHandler(async (req, res) => {
  const { category, search, maxPrice, sort, startDate, endDate } = req.query;
  const filter = {};

  if (category && category !== 'All') filter.category = category;
  if (search) {
    const pattern = new RegExp(escapeRegex(String(search).slice(0, 60)), 'i');
    filter.$or = [{ brand: pattern }, { model: pattern }];
  }
  const max = Number(maxPrice);
  if (maxPrice && Number.isFinite(max)) filter.pricePerDay = { $lte: max };

  // Hide cars that already have an active booking overlapping the requested dates.
  if (startDate && endDate) {
    const range = parseDateRange(startDate, endDate);
    if (range.error) throw new HttpError(400, range.error);
    const bookedIds = await Reservation.distinct('car', {
      status: { $in: ACTIVE_STATUSES },
      startDate: { $lt: range.end },
      endDate: { $gt: range.start },
    });
    filter._id = { $nin: bookedIds };
  }

  const cars = await Car.find(filter).sort(SORTS[sort] || SORTS.newest);
  res.json({ cars });
}));

// GET /api/cars/:id
router.get('/:id', asyncHandler(async (req, res) => {
  const car = await Car.findById(req.params.id);
  if (!car) throw new HttpError(404, 'Car not found');
  res.json({ car });
}));

// POST /api/cars  (admin)
router.post('/', requireAuth, requireAdmin, asyncHandler(async (req, res) => {
  const car = await Car.create(pickCarFields(req.body));
  res.status(201).json({ car });
}));

// PUT /api/cars/:id  (admin)
router.put('/:id', requireAuth, requireAdmin, asyncHandler(async (req, res) => {
  const car = await Car.findByIdAndUpdate(req.params.id, pickCarFields(req.body), {
    new: true,
    runValidators: true,
  });
  if (!car) throw new HttpError(404, 'Car not found');
  res.json({ car });
}));

// DELETE /api/cars/:id  (admin)
router.delete('/:id', requireAuth, requireAdmin, asyncHandler(async (req, res) => {
  const upcoming = await Reservation.exists({
    car: req.params.id,
    status: { $in: ACTIVE_STATUSES },
    endDate: { $gt: new Date() },
  });
  if (upcoming) throw new HttpError(409, 'This car has upcoming reservations and cannot be deleted');

  const car = await Car.findByIdAndDelete(req.params.id);
  if (!car) throw new HttpError(404, 'Car not found');
  res.status(204).end();
}));

module.exports = router;
