import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import CarImage from '../components/CarImage.jsx';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { PICKUP_LOCATIONS } from '../constants.js';
import { addDays, countDays, money } from '../utils/format.js';

export default function CarDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [car, setCar] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    pickup: params.get('pickup') || PICKUP_LOCATIONS[0],
    startDate: params.get('startDate') || addDays(1),
    endDate: params.get('endDate') || addDays(4),
  });

  useEffect(() => {
    api(`/cars/${id}`, { auth: false })
      .then((data) => setCar(data.car))
      .catch((err) => setLoadError(err.message));
  }, [id]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const invalidRange = new Date(form.endDate) <= new Date(form.startDate);
  const days = countDays(form.startDate, form.endDate);
  const total = car ? days * car.pricePerDay : 0;

  const onBook = async (e) => {
    e.preventDefault();
    setBookingError('');

    if (!user) {
      navigate('/login', { state: { from: location.pathname + location.search } });
      return;
    }
    if (invalidRange) {
      setBookingError('Drop-off must be after pick-up.');
      return;
    }

    setSubmitting(true);
    try {
      await api('/reservations', {
        method: 'POST',
        body: {
          carId: id,
          startDate: form.startDate,
          endDate: form.endDate,
          pickupLocation: form.pickup,
        },
      });
      navigate('/reservations', { state: { booked: true } });
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadError) {
    return (
      <div className="container page-empty">
        <p className="error">{loadError}</p>
        <Link to="/cars">Back to cars</Link>
      </div>
    );
  }
  if (!car) return <div className="container page-empty muted">Loading…</div>;

  const unavailable = car.status !== 'available';
  const buttonLabel = unavailable
    ? 'Currently unavailable'
    : submitting
      ? 'Booking…'
      : user
        ? 'Confirm booking'
        : 'Sign in to book';

  return (
    <div className="container page">
      <Link to="/cars" className="back-link">← Back to cars</Link>

      <div className="detail-grid">
        <div>
          <div className="card detail-media">
            <CarImage large src={car.image} color={car.color} label={`${car.brand} ${car.model}`} />
          </div>
          <div className="card detail-info">
            <p className="eyebrow">{car.category}</p>
            <h1 className="car-title">
              {car.brand} {car.model} <span className="muted year">{car.year}</span>
            </h1>
            <ul className="specs specs-lg">
              <li>{car.seats} seats</li>
              <li>{car.doors} doors</li>
              <li>{car.transmission}</li>
              <li>{car.fuel}</li>
            </ul>
            <p className="muted">{car.description || 'No description yet.'}</p>
          </div>
        </div>

        <form className="card booking-card" onSubmit={onBook}>
          <h2>Book this car</h2>
          <p className="price-line"><strong>{money(car.pricePerDay)}</strong> / day</p>

          <label className="field">
            Pick-up location
            <select name="pickup" value={form.pickup} onChange={onChange}>
              {PICKUP_LOCATIONS.map((location) => <option key={location}>{location}</option>)}
            </select>
          </label>
          <label className="field">
            Pick-up date
            <input type="date" name="startDate" value={form.startDate} min={addDays(0)} onChange={onChange} />
          </label>
          <label className="field">
            Drop-off date
            <input type="date" name="endDate" value={form.endDate} min={form.startDate} onChange={onChange} />
          </label>

          <div className="summary">
            <span className="muted">{invalidRange ? 'Check your dates' : `${days} day${days > 1 ? 's' : ''}`}</span>
            <strong>{money(total)}</strong>
          </div>

          {bookingError && <p className="error">{bookingError}</p>}
          <button className="btn btn-primary btn-block" disabled={unavailable || submitting}>
            {buttonLabel}
          </button>
        </form>
      </div>
    </div>
  );
}
