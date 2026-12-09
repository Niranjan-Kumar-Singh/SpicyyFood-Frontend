import { Link } from 'react-router-dom';
import '../styles/NotFound.css';

function NotFound() {
  return (
    <div className="not-found-container">
      <h1 className="not-found-title tabular-nums">404</h1>
      <p className="not-found-text">
        We couldn&rsquo;t find that page. Jump straight back to the kitchen or check your orders.
      </p>
      <div className="d-flex flex-wrap justify-content-center gap-2">
        <Link to="/" className="not-found-btn">
          Back to Menu
        </Link>
        <Link to="/search" className="btn btn-outline-secondary">
          Search Dishes
        </Link>
        <Link to="/orders" className="btn btn-outline-secondary">
          My Orders
        </Link>
      </div>
    </div>
  );
}

export default NotFound;
