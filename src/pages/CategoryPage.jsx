import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Form } from 'react-bootstrap';
import apiClient from '../api/client';
import ItemCard from '../components/ItemCard';
import { SkeletonCard } from '../components/SkeletonLoader';
import '../styles/CategoryPage.css';

const CategoryPage = () => {
  const { categoryId } = useParams();
  const [category, setCategory] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('default');
  const [vegOnly, setVegOnly] = useState(false);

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
    let list = vegOnly ? items.filter((item) => item.isVeg !== false) : [...items];
    if (sortBy === 'price-asc') {
      list.sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => (b.price || 0) - (a.price || 0));
    } else if (sortBy === 'name') {
      list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }
    return list;
  }, [items, sortBy, vegOnly]);

  return (
    <div className="category-page">
      {loading ? (
        <div className="item-cards-container">
          <SkeletonCard count={8} />
        </div>
      ) : category ? (
        <>
          <div className="category-header">
            <div>
              <Link to="/#categories" className="category-back-link">
                &larr; All Categories
              </Link>
              <h1>{category.name}</h1>
              <p className="category-subtitle tabular-nums">
                {visibleItems.length} dish{visibleItems.length === 1 ? '' : 'es'} available
              </p>
            </div>

            <div className="category-controls">
              <Form.Check
                type="switch"
                id="vegOnlySwitch"
                label="Veg only"
                checked={vegOnly}
                onChange={(e) => setVegOnly(e.target.checked)}
              />
              <Form.Select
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
                <ItemCard key={item._id} item={item} />
              ))}
            </div>
          ) : (
            <div className="empty-section-state">
              No dishes found matching your current filter.
            </div>
          )}
        </>
      ) : (
        <div className="empty-section-state">
          <h2>Category not found</h2>
          <Link to="/">Return to menu</Link>
        </div>
      )}
    </div>
  );
};

export default CategoryPage;
