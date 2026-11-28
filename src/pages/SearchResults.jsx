import { useEffect, useMemo, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Spinner } from 'react-bootstrap';
import apiClient from '../api/client';
import ItemCard from '../components/ItemCard';
import '../styles/SearchResults.css';

const SearchResults = () => {
  const location = useLocation();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const query = useMemo(() => {
    const params = new URLSearchParams(location.search);
    return (params.get('q') || '').trim();
  }, [location.search]);

  useEffect(() => {
    let active = true;
    const fetchItems = async () => {
      if (!query || query.length < 2) {
        setItems([]);
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setError('');
        const response = await apiClient.get('/items', { params: { q: query } });
        if (active) {
          const all = Array.isArray(response.data) ? response.data : [];
          const normalized = query.toLowerCase();
          const filtered = all.filter((item) => {
            const name = (item.name || '').toLowerCase();
            const desc = (item.description || '').toLowerCase();
            return name.includes(normalized) || desc.includes(normalized);
          });
          setItems(filtered);
        }
      } catch (err) {
        console.error('Failed to fetch items:', err);
        if (active) setError('Unable to load items right now. Please try again.');
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchItems();
    return () => {
      active = false;
    };
  }, [query]);

  return (
    <div className="search-results-page">
      <h1>Search Results</h1>
      {query ? (
        <p className="search-subtitle tabular-nums">
          Showing {items.length} result{items.length === 1 ? '' : 's'} for{' '}
          <span className="search-query">&ldquo;{query}&rdquo;</span>
        </p>
      ) : (
        <p className="search-subtitle">Type something in the search bar to explore the menu.</p>
      )}

      {loading ? (
        <div className="search-loading text-center">
          <Spinner animation="border" variant="primary" role="status" />
        </div>
      ) : error ? (
        <div className="search-empty">{error}</div>
      ) : query && query.length < 2 ? (
        <div className="search-empty">Type at least 2 characters to search.</div>
      ) : query && items.length > 0 ? (
        <div className="search-results-grid">
          {items.map((item) => (
            <ItemCard key={item._id} item={item} />
          ))}
        </div>
      ) : query ? (
        <div className="search-empty">
          No dishes found. Try searching another keyword or{' '}
          <Link to="/#categories">browse all categories</Link>.
        </div>
      ) : null}
    </div>
  );
};

export default SearchResults;
