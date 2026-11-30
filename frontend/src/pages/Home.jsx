import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SearchBar from '../components/SearchBar.jsx';
import CarCard from '../components/CarCard.jsx';
import CarImage from '../components/CarImage.jsx';
import { api } from '../api.js';

const FEATURES = [
  { title: 'Best Price Guarantee', text: 'Get the best rates every time.' },
  { title: 'Flexible Bookings', text: 'Modify or cancel anytime.' },
  { title: 'Wide Range of Cars', text: 'From economy to luxury vehicles.' },
  { title: '24/7 Customer Support', text: "We're here to help you anytime." },
];

const STATS = [
  ['10,000+', 'Happy Customers'],
  ['150+', 'Locations Worldwide'],
  ['5,000+', 'Cars in Fleet'],
  ['4.9/5', 'Customer Rating'],
];

export default function Home() {
  const [cars, setCars] = useState(null);

  useEffect(() => {
    api('/cars', { auth: false })
      .then((data) => setCars(data.cars.slice(0, 4)))
      .catch(() => setCars([]));
  }, []);

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <h1>
              <span className="hero-title-white">FREE ROADS.</span>
              <span className="hero-title-accent">GREAT CHOICES.</span>
            </h1>
            <p className="lead">
              Premium cars. Flexible rentals.
              <br />
              Your journey, your way.
            </p>
            <SearchBar />
          </div>
          <div className="hero-visual">
            <CarImage large src="https://images.unsplash.com/photo-1731325624695-2ed0dcd73871?auto=format&fit=crop&fm=jpg&q=85&w=1800" color="#2a3440" label="Featured car" />
          </div>
        </div>

        <div className="container">
          <div className="feature-strip" id="services">
            {FEATURES.map((feature) => (
              <div className="feature" key={feature.title}>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">Explore</p>
              <h2>Popular Choices</h2>
            </div>
            <Link to="/cars" className="link-arrow">View all cars →</Link>
          </div>
          {cars === null && <p className="muted">Loading cars…</p>}
          {cars?.length === 0 && <p className="muted">Our fleet is being updated. Check back soon.</p>}
          {cars?.length > 0 && (
            <div className="grid-cars">
              {cars.map((car) => <CarCard key={car.id} car={car} />)}
            </div>
          )}
        </div>
      </section>

      <section className="section" id="about">
        <div className="container split">
          <div>
            <p className="eyebrow">Why choose Roadify?</p>
            <h2>We make it simple to hit the road.</h2>
            <ul className="checklist">
              <li>No hidden fees</li>
              <li>Easy pick-up &amp; drop-off</li>
              <li>Clean &amp; well-maintained cars</li>
              <li>Loyalty rewards &amp; exclusive deals</li>
            </ul>
          </div>
          <blockquote className="testimonial">
            <span className="quote-mark" aria-hidden="true">“</span>
            <p>Roadify made our trip unforgettable. Great car, great service, great price!</p>
            <footer>James T. · Road Trip Enthusiast</footer>
          </blockquote>
        </div>
      </section>

      <section className="container">
        <div className="rewards">
          <div className="rewards-icon" aria-hidden="true">★</div>
          <div>
            <h3>Join Roadify Rewards</h3>
            <p>Earn points, unlock perks, and enjoy exclusive member benefits.</p>
          </div>
          <Link to="/register" className="btn btn-primary">Join Now →</Link>
        </div>

        <div className="stats-bar">
          {STATS.map(([value, label]) => (
            <div key={label}>
              <strong>{value}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
