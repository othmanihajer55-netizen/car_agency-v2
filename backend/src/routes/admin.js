const router = require('express').Router();
const User = require('../models/User');
const Car = require('../models/Car');
const Reservation = require('../models/Reservation');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { HttpError, asyncHandler } = require('../utils/errors');
const { ACTIVE_STATUSES } = require('../utils/booking');
const { ROLES } = require('../utils/constants');

// Every route in this file requires an admin.
router.use(requireAuth, requireAdmin);

// GET /api/admin/stats
router.get('/stats', asyncHandler(async (req, res) => {
  const [cars, availableCars, users, activeReservations, revenue] = await Promise.all([
    Car.countDocuments(),
    Car.countDocuments({ status: 'available' }),
    User.countDocuments(),
    Reservation.countDocuments({ status: { $in: ACTIVE_STATUSES }, endDate: { $gt: new Date() } }),
    Reservation.aggregate([
      { $match: { status: { $in: ['confirmed', 'completed'] } } },
      { $group: { _id: null, total: { $sum: '$totalPrice' } } },
    ]),
  ]);
  res.json({
    cars,
    availableCars,
    users,
    activeReservations,
    revenue: revenue[0]?.total || 0,
  });
}));

// GET /api/admin/users
router.get('/users', asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json({ users });
}));

// PATCH /api/admin/users/:id/role
router.patch('/users/:id/role', asyncHandler(async (req, res) => {
  const { role } = req.body || {};
  if (!ROLES.includes(role)) throw new HttpError(400, 'Role must be "user" or "admin"');
  if (req.params.id === String(req.user._id) && role !== 'admin') {
    throw new HttpError(400, 'You cannot remove your own admin role');
  }

  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
  if (!user) throw new HttpError(404, 'User not found');
  res.json({ user });
}));

module.exports = router;
