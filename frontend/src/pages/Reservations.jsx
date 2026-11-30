import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import { formatDate, money } from '../utils/format.js';

const CANCELLABLE = ['pending', 'confirmed'];

export default function Reservations() {
  const { state } = useLocation();
  const [reservations, setReservations] = useState(null);
  const [error, setError] = useState('');

  const load = () =>
    api('/reservations/mine')
      .then((data) => setReservations(data.reservations))
      .catch((err) => setError(err.message));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cancel = async (reservation) => {
    if (!window.confirm('Cancel this reservation?')) return;
    setError('');
    try {
      await api(`/reservations/${reservation.id}/cancel`, { method: 'PATCH' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container page">
      <p className="eyebrow">Your account</p>
      <h1>My trips</h1>

      {state?.booked && <div className="notice">Your booking is confirmed. Enjoy the drive!</div>}
      {error && <p className="error">{error}</p>}
      {!reservations && !error && <p className="muted">Loading…</p>}

      {reservations?.length === 0 && (
        <div className="card empty-state">
          <p>You have no reservations yet.</p>
          <Link to="/cars" className="btn btn-primary">Browse cars</Link>
        </div>
      )}

      {reservations?.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Car</th>
                <th>Pick-up</th>
                <th>Drop-off</th>
                <th>Days</th>
                <th>Total</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {reservations.map((r) => (
                <tr key={r.id}>
                  <td>{r.car ? `${r.car.brand} ${r.car.model}` : 'Car removed'}</td>
                  <td>{formatDate(r.startDate)}</td>
                  <td>{formatDate(r.endDate)}</td>
                  <td>{r.days}</td>
                  <td>{money(r.totalPrice)}</td>
                  <td><StatusBadge status={r.status} /></td>
                  <td>
                    {CANCELLABLE.includes(r.status) && (
                      <button className="btn btn-danger btn-small" onClick={() => cancel(r)}>Cancel</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
