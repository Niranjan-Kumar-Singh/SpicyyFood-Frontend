import { Link } from 'react-router-dom';
import '../styles/NotFound.css';

function NotFound() {
  return (
    <div className="not-found-container">
      <h1 className="not-found-title tabular-nums">404</h1>
      <p className="not-found-text">
        We couldn&rsquo;t find the page you&rsquo;re looking for. Let&rsquo;s get you back to the
        menu.
      </p>
      <Link to="/" className="not-found-btn">
        Take Me Home
      </Link>
    </div>
  );
}

export default NotFound;
