import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { FaSearch } from 'react-icons/fa';
import apiClient from '../api/client';
import BestSellingCard from '../components/BestSellingCard';
import DishQuickViewModal from '../components/DishQuickViewModal';
import { SkeletonCard } from '../components/SkeletonLoader';
import '../styles/SearchResults.css';

const POPULAR_TERMS = ['BBQ Chicken', 'Galouti Kebab', 'Paneer Tikka', 'Cold Brew', 'Schezwan'];

const SearchResults = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [quickViewItem, setQuickViewItem] = useState(null);

  const query = useMemo(() => {
    const params = new URLSearchParams(location.search);
    return (params.get('q') || '').trim();
  }, [location.search]);

  const [draftQuery, setDraftQuery] = useState(query);
  useEffect(() => {
    setDraftQuery(query);
  }, [query]);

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

  const filteredItems = useMemo(() => {
    if (activeFilter === 'veg') return items.filter((i) => i.isVeg !== false);
    if (activeFilter === 'non-veg') return items.filter((i) => i.isVeg === false);
    if (activeFilter === 'spicy') return items.filter((i) => i.spiceLevel === 'hot');
    if (activeFilter === 'under-200') return items.filter((i) => Number(i.price || 0) <= 200);
    return items;
  }, [items, activeFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const cleaned = draftQuery.trim();
    if (!cleaned) return;
    navigate(`/search?q=${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="search-results-page">
      <div className="search-page-header">
        <div>
          <h1>Search Dishes</h1>
          {query ? (
            <p className="search-subtitle tabular-nums">
              Showing {filteredItems.length} result{filteredItems.length === 1 ? '' : 's'} for{' '}
              <span className="search-query">&ldquo;{query}&rdquo;</span>
            </p>
          ) : (
            <p className="search-subtitle">Search any dish, spice level, or cuisine across our kitchen.</p>
          )}
        </div>

        <form className="search-page-form" onSubmit={handleSearchSubmit}>
          <input
            id="search-page-input"
            name="q"
            type="search"
            autoComplete="off"
            value={draftQuery}
            onChange={(e) => setDraftQuery(e.target.value)}
            placeholder="Search biryani, pizza, coffee…"
            aria-label="Search menu dishes"
            className="form-control"
          />
          <button type="submit" className="btn btn-primary">
            <FaSearch aria-hidden="true" /> Search
          </button>
        </form>
      </div>

      <div className="search-suggestions-row">
        {POPULAR_TERMS.map((term) => (
          <button
            key={term}
            type="button"
            className={`filter-pill ${query.toLowerCase() === term.toLowerCase() ? 'active' : ''}`}
            onClick={() => navigate(`/search?q=${encodeURIComponent(term)}`)}
          >
            {term}
          </button>
        ))}
      </div>

      {query.length >= 2 && items.length > 0 && (
        <div className="menu-filter-pills mb-3" role="group" aria-label="Filter search results">
          {[
            { id: 'all', label: 'All' },
            { id: 'veg', label: 'Veg' },
            { id: 'non-veg', label: 'Non-Veg' },
            { id: 'spicy', label: 'Spicy' },
            { id: 'under-200', label: 'Under ₹200' },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              className={`filter-pill ${activeFilter === pill.id ? 'active' : ''}`}
              onClick={() => setActiveFilter(pill.id)}
            >
              {pill.label}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="search-results-grid">
          <SkeletonCard count={6} />
        </div>
      ) : error ? (
        <div className="search-empty">{error}</div>
      ) : query && query.length < 2 ? (
        <div className="search-empty">Type at least 2 characters to search.</div>
      ) : query && filteredItems.length > 0 ? (
        <div className="search-results-grid">
          {filteredItems.map((item) => (
            <BestSellingCard key={item._id} item={item} onQuickView={setQuickViewItem} />
          ))}
        </div>
      ) : query ? (
        <div className="search-empty">
          No dishes found matching that filter. Try another keyword or{' '}
          <Link to="/#categories">browse all categories</Link>.
        </div>
      ) : null}

      <DishQuickViewModal
        item={quickViewItem}
        show={Boolean(quickViewItem)}
        onHide={() => setQuickViewItem(null)}
      />
    </div>
  );
};

export default SearchResults;
