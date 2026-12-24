import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Form } from 'react-bootstrap';
import { FaSearch, FaTimes } from 'react-icons/fa';
import apiClient from '../api/client';
import BestSellingCard from '../components/BestSellingCard';
import DishQuickViewModal from '../components/DishQuickViewModal';
import { SkeletonCard } from '../components/SkeletonLoader';
import { resolveImageUrl } from '../utils/media';
import '../styles/CategoryPage.css';

const CategoryPage = () => {
  const { categoryId } = useParams();
  const [category, setCategory] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('default');
  const [dietFilter, setDietFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [quickViewItem, setQuickViewItem] = useState(null);

  useEffect(() => {
    let active = true;
    const fetchCategoryData = async () => {
      if (!categoryId) return;
      try {
        setLoading(true);
        const [categoryResponse, itemsResponse] = await Promise.all([
          apiClient.get(`/categories/${categoryId}`),
          apiClient.get(`/items/category/${categoryId}`),
        ]);
        if (!active) return;
        setCategory(categoryResponse.data);
        setItems(Array.isArray(itemsResponse.data) ? itemsResponse.data : []);
      } catch (error) {
        console.error('Error fetching category data:', error);
        if (active) setCategory(null);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchCategoryData();
    return () => {
      active = false;
    };
  }, [categoryId]);

  const visibleItems = useMemo(() => {
    let list = [...items];
    if (dietFilter === 'veg') {
      list = list.filter((item) => item.isVeg !== false);
    } else if (dietFilter === 'non-veg') {
      list = list.filter((item) => item.isVeg === false);
    } else if (dietFilter === 'spicy') {
      list = list.filter((item) => item.spiceLevel === 'hot');
    }

    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (item) =>
          (item.name || '').toLowerCase().includes(q) ||
          (item.description || '').toLowerCase().includes(q)
      );
    }

    if (sortBy === 'price-asc') {
      list.sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => (b.price || 0) - (a.price || 0));
    } else if (sortBy === 'name') {
      list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }
    return list;
  }, [items, sortBy, dietFilter, query]);

  return (
    <div className="category-page">
      {loading ? (
        <div className="item-cards-container">
          <SkeletonCard count={8} />
        </div>
      ) : category ? (
        <>
          <div className="category-hero-banner">
            {category.image && (
              <div className="category-hero-media" aria-hidden="true">
                <img src={resolveImageUrl(category.image, { width: 900 })} alt="" />
              </div>
            )}
            <div className="category-hero-content">
              <Link to="/#categories" className="category-back-link editorial-link">
                &larr; All Categories
              </Link>
              <h1>{category.name}</h1>
              <p className="category-subtitle tabular-nums">
                {visibleItems.length} dish{visibleItems.length === 1 ? '' : 'es'} freshly available
              </p>
            </div>
          </div>

          <div className="category-toolbar">
            <div className="menu-filter-pills" role="group" aria-label="Filter dishes">
              {[
                { id: 'all', label: 'All' },
                { id: 'veg', label: 'Veg' },
                { id: 'non-veg', label: 'Non-Veg' },
                { id: 'spicy', label: 'Spicy' },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  className={`filter-pill ${dietFilter === pill.id ? 'active' : ''}`}
                  onClick={() => setDietFilter(pill.id)}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            <div className="category-controls">
              <div className="menu-inline-search">
                <FaSearch className="menu-inline-search-icon" aria-hidden="true" />
                <input
                  id="category-filter-search"
                  name="categoryQuery"
                  type="search"
                  autoComplete="off"
                  className="menu-inline-search-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Filter ${category.name}…`}
                  aria-label={`Filter dishes in ${category.name}`}
                />
                {query && (
                  <button
                    type="button"
                    className="menu-inline-search-clear"
                    onClick={() => setQuery('')}
                    aria-label="Clear filter"
                  >
                    <FaTimes aria-hidden="true" />
                  </button>
                )}
              </div>

              <Form.Select
                id="category-sort-select"
                name="sortBy"
                aria-label="Sort dishes"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="category-sort-select"
              >
                <option value="default">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="name">Name: A to Z</option>
              </Form.Select>
            </div>
          </div>

          {visibleItems.length > 0 ? (
            <div className="item-cards-container">
              {visibleItems.map((item) => (
                <BestSellingCard key={item._id} item={item} onQuickView={setQuickViewItem} />
              ))}
            </div>
          ) : (
            <div className="empty-section-state">
              No dishes found matching your current filter.{' '}
              <button
                type="button"
                className="btn btn-link p-0 align-baseline"
                onClick={() => {
                  setDietFilter('all');
                  setQuery('');
                }}
              >
                Reset filters
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="empty-section-state">
          <h2>Category not found</h2>
          <Link to="/">Return to menu</Link>
        </div>
      )}

      <DishQuickViewModal
        item={quickViewItem}
        show={Boolean(quickViewItem)}
        onHide={() => setQuickViewItem(null)}
      />
    </div>
  );
};

export default CategoryPage;
