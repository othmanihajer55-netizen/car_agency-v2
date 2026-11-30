import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  CAR_STATUSES,
  CATEGORIES,
  FUELS,
  RESERVATION_STATUSES,
  ROLES,
  TRANSMISSIONS,
} from '../constants.js';
import { formatDate, money } from '../utils/format.js';

const TABS = [
  ['overview', 'Overview'],
  ['cars', 'Cars'],
  ['reservations', 'Reservations'],
  ['users', 'Users'],
];

export default function Admin() {
  const [tab, setTab] = useState('overview');

  return (
    <div className="container page">
      <p className="eyebrow">Admin</p>
      <h1>Dashboard</h1>

      <div className="tabs">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            className={`tab ${tab === key ? 'active' : ''}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && <Overview />}
      {tab === 'cars' && <CarsManager />}
      {tab === 'reservations' && <ReservationsManager />}
      {tab === 'users' && <UsersManager />}
    </div>
  );
}

// Loads a resource and returns a reload function to call after changes.
function useApi(path) {
  const [state, setState] = useState({ data: null, error: '' });
  const reload = useCallback(() => {
    api(path)
      .then((data) => setState({ data, error: '' }))
      .catch((err) => setState({ data: null, error: err.message }));
  }, [path]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { ...state, reload };
}

function Overview() {
  const { data, error } = useApi('/admin/stats');
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Loading…</p>;

  const cards = [
    ['Revenue', money(data.revenue)],
    ['Active reservations', data.activeReservations],
    ['Cars in fleet', data.cars],
    ['Available now', data.availableCars],
    ['Registered users', data.users],
  ];

  return (
    <div className="stat-grid">
      {cards.map(([label, value]) => (
        <div className="card stat" key={label}>
          <span className="muted small">{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}

function CarsManager() {
  const { data, error, reload } = useApi('/cars');
  const [editing, setEditing] = useState(null); // null = closed, {} = new car, car = edit
  const [actionError, setActionError] = useState('');

  const remove = async (car) => {
    if (!window.confirm(`Delete ${car.brand} ${car.model}?`)) return;
    setActionError('');
    try {
      await api(`/cars/${car.id}`, { method: 'DELETE' });
      reload();
    } catch (err) {
      setActionError(err.message);
    }
  };

  return (
    <section>
      <div className="toolbar">
        <h2>Fleet</h2>
        <button className="btn btn-primary" onClick={() => setEditing({})}>+ Add car</button>
      </div>

      {(error || actionError) && <p className="error">{error || actionError}</p>}
      {!data && !error && <p className="muted">Loading…</p>}

      {data && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Car</th>
                <th>Category</th>
                <th>Price / day</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.cars.map((car) => (
                <tr key={car.id}>
                  <td>{car.brand} {car.model} <span className="muted small">{car.year}</span></td>
                  <td>{car.category}</td>
                  <td>{money(car.pricePerDay)}</td>
                  <td><StatusBadge status={car.status} /></td>
                  <td>
                    <div className="row-actions">
                      <button className="btn btn-ghost btn-small" onClick={() => setEditing(car)}>Edit</button>
                      <button className="btn btn-danger btn-small" onClick={() => remove(car)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <CarForm
          car={editing.id ? editing : null}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
    </section>
  );
}

const EMPTY_CAR = {
  brand: '',
  model: '',
  year: 2025,
  category: 'SUV',
  pricePerDay: 80,
  seats: 5,
  doors: 4,
  transmission: 'Auto',
  fuel: 'Petrol',
  color: '#3fd6c6',
  image: '',
  description: '',
  status: 'available',
};

const CAR_FIELDS = Object.keys(EMPTY_CAR);

function CarForm({ car, onClose, onSaved }) {
  const [form, setForm] = useState(car ? { ...EMPTY_CAR, ...car } : EMPTY_CAR);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const onChange = (e) => {
    const { name, value, type } = e.target;
    setForm((current) => ({ ...current, [name]: type === 'number' ? Number(value) : value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    const body = Object.fromEntries(CAR_FIELDS.map((key) => [key, form[key]]));
    try {
      await api(car ? `/cars/${car.id}` : '/cars', { method: car ? 'PUT' : 'POST', body });
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const select = (name, options) => (
    <select name={name} value={form[name]} onChange={onChange}>
      {options.map((option) => <option key={option} value={option}>{option}</option>)}
    </select>
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="card modal" onClick={(e) => e.stopPropagation()} onSubmit={onSubmit}>
        <div className="toolbar">
          <h2>{car ? 'Edit car' : 'Add car'}</h2>
          <button type="button" className="btn btn-ghost btn-small" onClick={onClose}>Close</button>
        </div>

        <div className="form-grid">
          <label className="field">Brand<input name="brand" value={form.brand} onChange={onChange} required /></label>
          <label className="field">Model<input name="model" value={form.model} onChange={onChange} required /></label>
          <label className="field">Year<input type="number" name="year" value={form.year} onChange={onChange} min={2000} max={2100} required /></label>
          <label className="field">Price per day ($)<input type="number" name="pricePerDay" value={form.pricePerDay} onChange={onChange} min={1} required /></label>
          <label className="field">Category{select('category', CATEGORIES)}</label>
          <label className="field">Status{select('status', CAR_STATUSES)}</label>
          <label className="field">Transmission{select('transmission', TRANSMISSIONS)}</label>
          <label className="field">Fuel{select('fuel', FUELS)}</label>
          <label className="field">Seats<input type="number" name="seats" value={form.seats} onChange={onChange} min={1} max={9} /></label>
          <label className="field">Doors<input type="number" name="doors" value={form.doors} onChange={onChange} min={2} max={5} /></label>
          <label className="field">Placeholder colour<input type="color" name="color" value={form.color} onChange={onChange} /></label>
          <label className="field full">
            Photo (path in public/ or image URL)
            <input name="image" value={form.image} onChange={onChange} placeholder="https://images.unsplash.com/..." />
          </label>
          <label className="field full">
            Description
            <textarea name="description" rows={3} value={form.description} onChange={onChange} maxLength={500} />
          </label>
        </div>

        {error && <p className="error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save car'}</button>
        </div>
      </form>
    </div>
  );
}

function ReservationsManager() {
  const { data, error, reload } = useApi('/reservations');
  const [actionError, setActionError] = useState('');

  const changeStatus = async (reservation, status) => {
    setActionError('');
    try {
      await api(`/reservations/${reservation.id}/status`, { method: 'PATCH', body: { status } });
      reload();
    } catch (err) {
      setActionError(err.message);
    }
  };

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Loading…</p>;

  return (
    <section>
      <h2>All reservations</h2>
      {actionError && <p className="error">{actionError}</p>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Customer</th>
              <th>Car</th>
              <th>Dates</th>
              <th>Total</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {data.reservations.map((r) => (
              <tr key={r.id}>
                <td>
                  {r.user?.name || 'Deleted user'}
                  <div className="muted small">{r.user?.email}</div>
                </td>
                <td>{r.car ? `${r.car.brand} ${r.car.model}` : 'Car removed'}</td>
                <td>{formatDate(r.startDate)} → {formatDate(r.endDate)}</td>
                <td>{money(r.totalPrice)}</td>
                <td>
                  <select
                    className="select-inline"
                    value={r.status}
                    onChange={(e) => changeStatus(r, e.target.value)}
                  >
                    {RESERVATION_STATUSES.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
            {data.reservations.length === 0 && (
              <tr><td colSpan={5} className="muted">No reservations yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function UsersManager() {
  const { data, error, reload } = useApi('/admin/users');
  const [actionError, setActionError] = useState('');

  const changeRole = async (user, role) => {
    setActionError('');
    try {
      await api(`/admin/users/${user.id}/role`, { method: 'PATCH', body: { role } });
      reload();
    } catch (err) {
      setActionError(err.message);
    }
  };

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Loading…</p>;

  return (
    <section>
      <h2>Users</h2>
      {actionError && <p className="error">{actionError}</p>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Joined</th>
              <th>Role</th>
            </tr>
          </thead>
          <tbody>
            {data.users.map((user) => (
              <tr key={user.id}>
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td>{formatDate(user.createdAt)}</td>
                <td>
                  <select
                    className="select-inline"
                    value={user.role}
                    onChange={(e) => changeRole(user, e.target.value)}
                  >
                    {ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
