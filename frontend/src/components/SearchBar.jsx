import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PICKUP_LOCATIONS } from '../constants.js';
import { addDays } from '../utils/format.js';

// Hero search form: sends the chosen dates to the cars page, which filters by availability.
export default function SearchBar() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    pickup: PICKUP_LOCATIONS[0],
    startDate: addDays(1),
    endDate: addDays(4),
  });
  const [error, setError] = useState('');

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = (e) => {
    e.preventDefault();
    if (new Date(form.endDate) <= new Date(form.startDate)) {
      setError('Drop-off must be after pick-up.');
      return;
    }
    setError('');
    navigate(`/cars?${new URLSearchParams(form)}`);
  };

  return (
    <form className="search-card" onSubmit={onSubmit}>
      <h3>Find Your Perfect Car</h3>
      <label className="field">
        Pick-up location
        <select name="pickup" value={form.pickup} onChange={onChange}>
          {PICKUP_LOCATIONS.map((location) => <option key={location}>{location}</option>)}
        </select>
      </label>
      <div className="grid-2">
        <label className="field">
          Pick-up date
          <input type="date" name="startDate" value={form.startDate} min={addDays(0)} onChange={onChange} />
        </label>
        <label className="field">
          Drop-off date
          <input type="date" name="endDate" value={form.endDate} min={form.startDate} onChange={onChange} />
        </label>
      </div>
      {error && <p className="error small">{error}</p>}
      <button type="submit" className="btn btn-primary btn-block">Search Cars →</button>
    </form>
  );
}
