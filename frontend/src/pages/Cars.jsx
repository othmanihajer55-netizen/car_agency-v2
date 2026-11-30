import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import CarCard from '../components/CarCard.jsx';
import { api } from '../api.js';
import { CATEGORIES } from '../constants.js';
import { formatDate } from '../utils/format.js';

const SORTS = [
  ['newest', 'Newest'],
  ['price-asc', 'Price: low to high'],
  ['price-desc', 'Price: high to low'],
];

export default function Cars() {
  const [params, setParams] = useSearchParams();
  const [cars, setCars] = useState(null);
  const [error, setError] = useState('');
  const [searchText, setSearchText] = useState(params.get('search') || '');

  const category = params.get('category') || 'All';
  const sort = params.get('sort') || 'newest';
  const startDate = params.get('startDate');
  const endDate = params.get('endDate');

  // Changes several URL parameters at once; a null/empty value removes the parameter.
  const updateParams = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    setParams(next);
  };

  useEffect(() => {
    const query = new URLSearchParams();
    ['category', 'search', 'sort', 'startDate', 'endDate'].forEach((key) => {
      const value = params.get(key);
      if (value && value !== 'All') query.set(key, value);
    });

    setCars(null);
    setError('');
    api(`/cars?${query}`, { auth: false })
      .then((data) => setCars(data.cars))
      .catch((err) => setError(err.message));
  }, [params]);

  // Keep the chosen dates and pick-up location when opening a car.
  const detailQuery = new URLSearchParams();
  ['startDate', 'endDate', 'pickup'].forEach((key) => {
    const value = params.get(key);
    if (value) detailQuery.set(key, value);
  });

  const onSearch = (e) => {
    e.preventDefault();
    updateParams({ search: searchText.trim() });
  };

  return (
    <div className="container page">
      <p className="eyebrow">Explore</p>
      <h1>Our fleet</h1>
      {startDate && endDate && (
        <p className="muted">
          Showing cars available from {formatDate(startDate)} to {formatDate(endDate)}.{' '}
          <button className="link-btn" onClick={() => updateParams({ startDate: null, endDate: null })}>
            Clear dates
          </button>
        </p>
      )}

      <div className="toolbar">
        <form className="search-inline" onSubmit={onSearch}>
          <input
            type="search"
            placeholder="Search brand or model"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
          <button className="btn btn-ghost" type="submit">Search</button>
        </form>
        <select className="select" value={sort} onChange={(e) => updateParams({ sort: e.target.value })}>
          {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>

      <div className="chips">
        {['All', ...CATEGORIES].map((name) => (
          <button
            key={name}
            className={`chip ${category === name ? 'active' : ''}`}
            onClick={() => updateParams({ category: name })}
          >
            {name}
          </button>
        ))}
      </div>

      {error && <p className="error">{error}</p>}
      {!cars && !error && <p className="muted">Loading cars…</p>}
      {cars?.length === 0 && (
        <div className="card empty-state"><p>No cars match these filters.</p></div>
      )}
      {cars?.length > 0 && (
        <div className="grid-cars">
          {cars.map((car) => (
            <CarCard key={car.id} car={car} query={detailQuery.toString()} />
          ))}
        </div>
      )}
    </div>
  );
}
