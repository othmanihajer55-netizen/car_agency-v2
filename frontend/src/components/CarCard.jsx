import { Link } from 'react-router-dom';
import CarImage from './CarImage.jsx';
import { money } from '../utils/format.js';

export default function CarCard({ car, query = '' }) {
  return (
    <Link to={`/cars/${car.id}${query ? `?${query}` : ''}`} className="card car-card">
      <div className="car-card-media">
        <CarImage src={car.image} color={car.color} label={`${car.brand} ${car.model}`} />
        {car.status !== 'available' && (
          <span className="badge badge-maintenance badge-overlay">Maintenance</span>
        )}
      </div>
      <div className="car-card-body">
        <div>
          <h3>{car.brand} {car.model}</h3>
          <p className="muted small">{car.category} · {car.year}</p>
        </div>
        <ul className="specs">
          <li>{car.seats} seats</li>
          <li>{car.transmission}</li>
          <li>{car.doors} doors</li>
          <li>{car.fuel}</li>
        </ul>
        <div className="car-card-footer">
          <span className="price">{money(car.pricePerDay)} <small>/ day</small></span>
          <span className="btn btn-ghost btn-small">Details</span>
        </div>
      </div>
    </Link>
  );
}
