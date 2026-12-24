import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Row, Col, Container } from 'react-bootstrap';
import {
  FaAward,
  FaLeaf,
  FaSmile,
  FaClock,
  FaStar,
  FaUtensils,
  FaSearch,
  FaTimes,
  FaQrcode,
  FaArrowRight,
} from 'react-icons/fa';
import BestSellingCard from '../components/BestSellingCard';
import DishQuickViewModal from '../components/DishQuickViewModal';
import { SkeletonCard, SkeletonCategoryChip } from '../components/SkeletonLoader';
import heroFounderImage from '../assets/images/hero/hero-image.jpg';
import apiClient from '../api/client';
import { usePreferences } from '../context/PreferencesContext';
import { formatPrice } from '../utils/format';
import { resolveImageUrl, FALLBACK_DISH_IMAGE } from '../utils/media';
import '../styles/Homepage.css';

function getKitchenHoursStatus() {
  const hour = new Date().getHours();
  const isOpen = hour >= 11 && hour < 23;
  return {
    isOpen,
    label: isOpen ? 'Open · 11 AM–11 PM' : 'Opens 11 AM',
  };
}

// Lightweight in-memory catalog cache so tab switching Home <-> Saved is instant
let catalogCache = {
  categories: null,
  items: null,
  fetchedAt: 0,
};
const CACHE_TTL_MS = 60 * 1000;

function Home() {
  const hasFreshCache =
    catalogCache.categories && catalogCache.items && Date.now() - catalogCache.fetchedAt < CACHE_TTL_MS;

  const [categories, setCategories] = useState(() => catalogCache.categories || []);
  const [allItems, setAllItems] = useState(() => catalogCache.items || []);
  const [loadingCategories, setLoadingCategories] = useState(() => !catalogCache.categories);
  const [loadingItems, setLoadingItems] = useState(() => !catalogCache.items);
  const [loadError, setLoadError] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [activeFilter, setActiveFilter] = useState('all');
  const [menuQuery, setMenuQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(12);
  const [quickViewItem, setQuickViewItem] = useState(null);
  const sentinelRef = useRef(null);

  const location = useLocation();
  const { preferences } = usePreferences();

  const loadHomeData = async ({ force = false } = {}) => {
    if (!force && catalogCache.categories && catalogCache.items && Date.now() - catalogCache.fetchedAt < CACHE_TTL_MS) {
      return;
    }
    setLoadError(false);
    if (force) {
      setLoadingItems(true);
      setLoadingCategories(true);
    }
    const [catRes, itemRes] = await Promise.allSettled([
      apiClient.get('/categories/names'),
      apiClient.get('/items'),
    ]);

    if (catRes.status === 'fulfilled' && Array.isArray(catRes.value.data)) {
      catalogCache = { ...catalogCache, categories: catRes.value.data, fetchedAt: Date.now() };
      setCategories(catRes.value.data);
    }
    setLoadingCategories(false);

    if (itemRes.status === 'fulfilled' && Array.isArray(itemRes.value.data)) {
      catalogCache = { ...catalogCache, items: itemRes.value.data, fetchedAt: Date.now() };
      setAllItems(itemRes.value.data);
      setLoadError(false);
    } else {
      setLoadError(true);
    }
    setLoadingItems(false);
  };

  useEffect(() => {
    if (hasFreshCache) return undefined;
    loadHomeData();
    return undefined;
  }, [hasFreshCache]);

  useEffect(() => {
    if (location.hash === '#categories' || location.hash === '#menu-explorer') {
      const section = document.getElementById(location.hash.slice(1));
      if (section) section.scrollIntoView({ behavior: 'smooth' });
    }
    if (location.state?.scrollTo) {
      const el = document.getElementById(location.state.scrollTo);
      if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 100);
    }
  }, [location]);

  const filteredMenu = useMemo(() => {
    let list = [...allItems];
    if (selectedCategory !== 'all') {
      list = list.filter((item) => (item.categoryId?._id || item.categoryId) === selectedCategory);
    }
    if (activeFilter === 'under-200') {
      list = list.filter((item) => Number(item.price || 0) <= 200);
    } else if (activeFilter === 'veg') {
      list = list.filter((item) => item.isVeg !== false);
    } else if (activeFilter === 'non-veg') {
      list = list.filter((item) => item.isVeg === false);
    } else if (activeFilter === 'spicy') {
      list = list.filter((item) => item.spiceLevel === 'hot');
    } else if (activeFilter === 'special') {
      const specials = list.filter((item) => item.isSpecial || item.isBestSeller);
      if (specials.length > 0) list = specials;
    }
    const q = menuQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (item) =>
          (item.name || '').toLowerCase().includes(q) ||
          (item.description || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [allItems, selectedCategory, activeFilter, menuQuery]);

  const specialOffers = useMemo(() => {
    if (allItems.length === 0) return [];
    const flagged = allItems.filter((item) => item.isSpecial);
    if (flagged.length >= 4) return flagged.slice(0, 4);

    const seenCats = new Set();
    const diverse = [];
    for (const item of allItems) {
      const cat = item.categoryId?._id || item.categoryId || item._id;
      if (!seenCats.has(cat)) {
        seenCats.add(cat);
        diverse.push(item);
      }
      if (diverse.length === 4) break;
    }
    return diverse;
  }, [allItems]);

  const selectedCategoryObj = categories.find((c) => (c._id || c.id) === selectedCategory);
  const kitchenStatus = getKitchenHoursStatus();
  const hasMoreItems = visibleCount < filteredMenu.length;

  // Automatic infinite scroll lazy loading (replaces manual Show More clicks)
  useEffect(() => {
    if (!hasMoreItems || loadingItems) return undefined;
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((prev) => Math.min(prev + 12, filteredMenu.length));
        }
      },
      { rootMargin: '280px 0px', threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMoreItems, loadingItems, filteredMenu.length, visibleCount]);

  return (
    <Container fluid className="main-content">
      {/* Compact Welcome & Instant Search Strip (keeps food on Screen 1!) */}
      <section className="home-hero-strip" aria-label="Kitchen welcome">
        <div className="hero-strip-row">
          <img
            src={heroFounderImage}
            alt="SpicyyFood kitchen founder"
            width={52}
            height={52}
            className="hero-avatar"
          />
          <div className="hero-strip-copy">
            <h1 className="hero-heading">Fresh tandoor, pizza &amp; grill</h1>
            <div className="hero-status-line">
              <span
                className={`live-dot ${kitchenStatus.isOpen ? '' : 'is-closed'}`}
                aria-hidden="true"
              />
              <span>{kitchenStatus.label}</span>
              <span className="hero-sep" aria-hidden="true">&middot;</span>
              <span className="hero-rating tabular-nums">
                <FaStar aria-hidden="true" /> 4.8
              </span>
              <span className="hero-sep d-none d-sm-inline" aria-hidden="true">&middot;</span>
              <span className="d-none d-sm-inline">Salt Lake, Kolkata</span>
              {preferences.lastTableNumber && (
                <span className="hero-table-chip tabular-nums">
                  <FaQrcode aria-hidden="true" /> Table {preferences.lastTableNumber}
                </span>
              )}
            </div>
          </div>

          <div className="hero-strip-actions d-none d-md-flex">
            <div className="menu-inline-search">
              <FaSearch className="menu-inline-search-icon" aria-hidden="true" />
              <input
                id="hero-menu-search"
                name="heroMenuQuery"
                type="search"
                autoComplete="off"
                className="menu-inline-search-input"
                value={menuQuery}
                onChange={(e) => {
                  setMenuQuery(e.target.value);
                  setVisibleCount(12);
                }}
                placeholder="Search biryani, pizza…"
                aria-label="Filter menu dishes by name"
              />
              {menuQuery && (
                <button
                  type="button"
                  className="menu-inline-search-clear"
                  onClick={() => setMenuQuery('')}
                  aria-label="Clear search"
                >
                  <FaTimes aria-hidden="true" />
                </button>
              )}
            </div>
            <Link to="/orders" className="btn btn-outline-secondary btn-sm text-nowrap">
              Orders <FaArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Mobile inline search synced directly to dish grid */}
        <div className="menu-inline-search d-md-none mt-2">
          <FaSearch className="menu-inline-search-icon" aria-hidden="true" />
          <input
            id="menu-inline-search"
            name="menuQuery"
            type="search"
            autoComplete="off"
            className="menu-inline-search-input"
            value={menuQuery}
            onChange={(e) => {
              setMenuQuery(e.target.value);
              setVisibleCount(12);
            }}
            placeholder="Search dishes, burgers, pizza…"
            aria-label="Filter menu dishes by name"
          />
          {menuQuery && (
            <button
              type="button"
              className="menu-inline-search-clear"
              onClick={() => setMenuQuery('')}
              aria-label="Clear search"
            >
              <FaTimes aria-hidden="true" />
            </button>
          )}
        </div>
      </section>

      {/* Single Compact Category Story Rail */}
      <section id="categories" className="home-rail-section anchor-offset" aria-label="Menu categories">
        {loadingCategories ? (
          <div className="category-story-rail">
            <SkeletonCategoryChip count={7} />
          </div>
        ) : (
          <div className="category-story-rail" role="tablist" aria-label="Filter menu by category">
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              className={`category-story-chip ${selectedCategory === 'all' ? 'active' : ''}`}
              onClick={() => {
                setSelectedCategory('all');
                setVisibleCount(12);
              }}
            >
              <span className="story-all-badge">
                <FaUtensils aria-hidden="true" />
              </span>
              <span>All</span>
            </button>

            {categories.map((category) => {
              const catId = category._id || category.id;
              const isActive = selectedCategory === catId;
              return (
                <button
                  key={catId}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`category-story-chip ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedCategory(catId);
                    setVisibleCount(12);
                  }}
                >
                  <img
                    src={resolveImageUrl(category.image, { width: 96 })}
                    alt=""
                    width={42}
                    height={42}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_DISH_IMAGE;
                    }}
                  />
                  <span>{category.name}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Primary Interactive Menu Explorer (Starts right inside Screen 1!) */}
      <section id="menu-explorer" className="home-section anchor-offset">
        <div className="menu-header-bar">
          <div className="d-flex align-items-baseline gap-2 min-w-0">
            <h2 className="menu-section-title">
              {selectedCategoryObj ? selectedCategoryObj.name : 'Popular Dishes'}
            </h2>
            <span className="menu-count-meta tabular-nums">
              {filteredMenu.length} dishes
            </span>
          </div>
          {selectedCategory !== 'all' && selectedCategoryObj && (
            <Link
              to={`/category/${selectedCategoryObj._id || selectedCategoryObj.id}`}
              className="section-action-link"
            >
              Full page &rarr;
            </Link>
          )}
        </div>

        <div className="menu-filter-pills" role="group" aria-label="Quick menu filters">
          {[
            { id: 'all', label: 'All' },
            { id: 'veg', label: 'Veg' },
            { id: 'non-veg', label: 'Non-Veg' },
            { id: 'spicy', label: 'Spicy' },
            { id: 'under-200', label: 'Under ₹200' },
            { id: 'special', label: 'Top Picks' },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              className={`filter-pill ${activeFilter === pill.id ? 'active' : ''}`}
              onClick={() => {
                setActiveFilter(pill.id);
                setVisibleCount(12);
              }}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {loadingItems ? (
          <Row className="g-2 g-sm-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <Col key={i} xs={6} md={4} lg={3}>
                <SkeletonCard count={1} />
              </Col>
            ))}
          </Row>
        ) : loadError && allItems.length === 0 ? (
          <div className="empty-section-state">
            <p className="mb-2">Could not load the menu right now. Check your connection and try again.</p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => loadHomeData({ force: true })}
            >
              Retry
            </button>
          </div>
        ) : filteredMenu.length > 0 ? (
          <>
            <Row className="g-2 g-sm-3">
              {filteredMenu.slice(0, visibleCount).map((item) => (
                <Col key={item._id || item.id} xs={6} md={4} lg={3}>
                  <BestSellingCard item={item} onQuickView={setQuickViewItem} />
                </Col>
              ))}
            </Row>

            {hasMoreItems ? (
              <div
                ref={sentinelRef}
                className="sf-scroll-sentinel"
                role="status"
                aria-live="polite"
              >
                <span className="sf-sentinel-dot" aria-hidden="true" />
                <span className="tabular-nums">
                  Loading more dishes ({filteredMenu.length - visibleCount} left)…
                </span>
                {typeof IntersectionObserver === 'undefined' && (
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm ms-2"
                    onClick={() => setVisibleCount((prev) => prev + 12)}
                  >
                    Load more
                  </button>
                )}
              </div>
            ) : (
              <div className="sf-scroll-end tabular-nums">
                Showing all {filteredMenu.length} dish{filteredMenu.length === 1 ? '' : 'es'}
              </div>
            )}
          </>
        ) : (
          <div className="empty-section-state">
            No dishes match that filter.{' '}
            <button
              type="button"
              className="btn btn-link p-0 align-baseline"
              onClick={() => {
                setSelectedCategory('all');
                setActiveFilter('all');
                setMenuQuery('');
              }}
            >
              Reset filters
            </button>
          </div>
        )}
      </section>

      {/* Compact Chef's Specials Horizontal Rail */}
      {specialOffers.length > 0 && (
        <section className="home-section">
          <div className="menu-header-bar">
            <h2 className="menu-section-title">Chef&rsquo;s Specials</h2>
            <span className="menu-count-meta">Hand-picked favorites</span>
          </div>
          <div className="specials-rail">
            {specialOffers.map((offer, idx) => (
              <div
                key={offer._id || offer.id || idx}
                className="offer-card"
                onClick={() => setQuickViewItem(offer)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setQuickViewItem(offer);
                  }
                }}
              >
                <img
                  src={resolveImageUrl(offer.image, { width: 320 })}
                  alt={offer.name}
                  width={260}
                  height={130}
                  loading="lazy"
                  className="offer-thumb"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = FALLBACK_DISH_IMAGE;
                  }}
                />
                <div className="offer-body">
                  <div className="offer-title">{offer.name}</div>
                  <div className="offer-footer">
                    <span className="highlighted-price tabular-nums">
                      {formatPrice(offer.price, preferences.currency)}
                    </span>
                    <span className="offer-cta-text">View &rarr;</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Compact 4-Item Trust Strip (replaces tall Why Choose Us brochure) */}
      <section className="home-section" aria-label="Kitchen standards">
        <div className="trust-strip">
          <div className="trust-item">
            <FaLeaf aria-hidden="true" />
            <div>
              <strong>Fresh Daily</strong>
              <span>Zero preservatives</span>
            </div>
          </div>
          <div className="trust-item">
            <FaAward aria-hidden="true" />
            <div>
              <strong>Skilled Chefs</strong>
              <span>Indian &amp; fusion classics</span>
            </div>
          </div>
          <div className="trust-item">
            <FaSmile aria-hidden="true" />
            <div>
              <strong>Dine-In &amp; Pickup</strong>
              <span>QR table ordering</span>
            </div>
          </div>
          <div className="trust-item">
            <FaClock aria-hidden="true" />
            <div>
              <strong>Live Updates</strong>
              <span>Real-time prep status</span>
            </div>
          </div>
        </div>
      </section>

      {/* Compact Diner Quotes */}
      <section className="home-section">
        <div className="menu-header-bar">
          <h2 className="menu-section-title">What Diners Say</h2>
        </div>
        <div className="testimonials-rail">
          {[
            {
              id: 1,
              quote: 'Tandoori Chicken and BBQ Pizza arrive steaming hot every time.',
              author: 'Aarav Chatterjee',
            },
            {
              id: 2,
              quote: 'Takeaway pickup was right on schedule and the burger stayed crunchy.',
              author: 'Meera Nair',
            },
            {
              id: 3,
              quote: 'Balanced spices and comfort food—pair the Cortado with French Vanilla.',
              author: 'Rohan Dasgupta',
            },
          ].map((t) => (
            <div key={t.id} className="testimonial-card">
              <p className="testimonial-quote">&ldquo;{t.quote}&rdquo;</p>
              <small className="testimonial-author">&mdash; {t.author}</small>
            </div>
          ))}
        </div>
      </section>

      <DishQuickViewModal
        item={quickViewItem}
        show={Boolean(quickViewItem)}
        onHide={() => setQuickViewItem(null)}
      />
    </Container>
  );
}

export default Home;
