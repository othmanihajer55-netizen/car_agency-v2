import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';
import { PICKUP_LOCATIONS } from '../constants.js';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Logo />
            <p className="muted small">Premium cars. Flexible rentals. Your journey, your way.</p>
          </div>
          <div>
            <h4>Company</h4>
            <ul>
              <li><a href="/#about">About</a></li>
              <li><a href="/#services">Services</a></li>
            </ul>
          </div>
          <div id="locations">
            <h4>Locations</h4>
            <ul>
              {PICKUP_LOCATIONS.map((location) => <li key={location}>{location}</li>)}
            </ul>
          </div>
          <div>
            <h4>Support</h4>
            <ul>
              <li>24/7 customer support</li>
              <li><Link to="/cars">Browse cars</Link></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Roadify. All rights reserved.</span>
          <span>Rent. Drive. Discover.</span>
        </div>
      </div>
    </footer>
  );
}
