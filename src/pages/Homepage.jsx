import { useEffect, useMemo, useState } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { Row, Col, Container, Button } from 'react-bootstrap';
import {
  FaAward,
  FaLeaf,
  FaSmile,
  FaClock,
  FaArrowRight,
  FaStar,
  FaFire,
  FaUtensils,
  FaSearch,
  FaTimes,
} from 'react-icons/fa';
import CategoryCard from '../components/CategoryCard';
import BestSellingCard from '../components/BestSellingCard';
import DishQuickViewModal from '../components/DishQuickViewModal';
import RevealOnScroll from '../components/RevealOnScroll';
import Tilt3DCard from '../components/Tilt3DCard';
import { SkeletonCard, SkeletonCategoryChip, SkeletonCategoryCard } from '../components/SkeletonLoader';
import heroFounderImage from '../assets/images/hero/hero-image.jpg';
import tandooriFriedImage from '../assets/images/Chicken/Tandoori Fried.jpg';

const FEATURED_PIZZA_CHIP =
  'https://res.cloudinary.com/dfvqaqvn4/image/upload/v1741851450/pmhdmo3mfnaxkt6z1ibw.png';

function getKitchenHoursStatus() {
  const now = new Date();
  const hour = now.getHours();
  const isOpen = hour >= 11 && hour < 23;
  return {
    isOpen,
    label: isOpen ? 'Open Now · 11 AM – 11 PM' : 'Closed · Opens Today at 11 AM',
  };
}
import apiClient from '../api/client';
import { usePreferences } from '../context/PreferencesContext';
import { formatPrice } from '../utils/format';
import { resolveImageUrl, FALLBACK_DISH_IMAGE } from '../utils/media';
import '../styles/Homepage.css';

function Home() {
  const [categories, setCategories] = useState([]);
  const [allItems, setAllItems] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingItems, setLoadingItems] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [activeFilter, setActiveFilter] = useState('all');
  const [menuQuery, setMenuQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(8);
  const [quickViewItem, setQuickViewItem] = useState(null);

  const location = useLocation();
  const navigate = useNavigate();
  const { preferences } = usePreferences();

  useEffect(() => {
    let active = true;

    const loadHomeData = async () => {
      const [catRes, itemRes] = await Promise.allSettled([
        apiClient.get('/categories/names'),
        apiClient.get('/items'),
      ]);

      if (!active) return;

      if (catRes.status === 'fulfilled' && Array.isArray(catRes.value.data)) {
        setCategories(catRes.value.data);
      }
      setLoadingCategories(false);

      if (itemRes.status === 'fulfilled' && Array.isArray(itemRes.value.data)) {
        setAllItems(itemRes.value.data);
      }
      setLoadingItems(false);
    };

    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (location.hash === '#categories' || location.hash === '#menu-explorer') {
      const targetId = location.hash.slice(1);
      const section = document.getElementById(targetId);
      if (section) {
        section.scrollIntoView({ behavior: 'smooth' });
      }
    }
    // Handle programmatic scroll from MobileBottomNav when navigating from another page
    if (location.state?.scrollTo) {
      const el = document.getElementById(location.state.scrollTo);
      if (el) {
        // Small delay to let the page paint first
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 120);
      }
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
    if (flagged.length >= 3) return flagged.slice(0, 3);

    const seenCats = new Set();
    const diverse = [];
    for (const item of allItems) {
      const cat = item.categoryId?._id || item.categoryId || item._id;
      if (!seenCats.has(cat)) {
        seenCats.add(cat);
        diverse.push(item);
      }
      if (diverse.length === 3) break;
    }
    return diverse;
  }, [allItems]);

  const selectedCategoryObj = categories.find((c) => (c._id || c.id) === selectedCategory);
  const kitchenStatus = getKitchenHoursStatus();

  return (
    <Container fluid className="main-content">
      {/* Editorial Bento Hero (Restoring Founder Hero Photo + Food Preview) */}
      <section className="hero-bento">
        <Row className="align-items-center g-4">
          <Col lg={7}>
            <div className="hero-pill-row">
              <span className="hero-live-pill">
                <span
                  className={`live-dot ${kitchenStatus.isOpen ? '' : 'is-closed'}`}
                  aria-hidden="true"
                />
                {kitchenStatus.label}
              </span>
              <span className="hero-rating-pill tabular-nums">
                <FaStar aria-hidden="true" /> 4.8 · Salt Lake, Kolkata
              </span>
            </div>

            <h1 className="hero-heading">
              Crafted with <span className="hero-highlight">Bold Spices</span>, Served Piping Hot.
            </h1>

            <p className="hero-lead">
              Order straight from your table or schedule a timed takeaway—hand-tossed pizzas,
              charcoal kebabs, crispy starters, and house brews made fresh to order.
            </p>

            <div className="hero-actions">
              <Button href="#menu-explorer" variant="primary" size="lg" className="hero-primary-btn">
                Order Now <FaArrowRight aria-hidden="true" />
              </Button>
              <Button as={Link} to="/orders" variant="outline-secondary" size="lg">
                Track My Orders
              </Button>
            </div>

            <div className="hero-metrics">
              <div className="hero-metric-item">
                <strong className="tabular-nums">{allItems.length || '200'}+</strong>
                <span>Fresh Dishes</span>
              </div>
              <div className="hero-metric-divider" />
              <div className="hero-metric-item">
                <strong className="tabular-nums">{categories.length || '8'}</strong>
                <span>Kitchen Stations</span>
              </div>
              <div className="hero-metric-divider" />
              <div className="hero-metric-item">
                <strong>Dine-In</strong>
                <span>&amp; Takeaway</span>
              </div>
            </div>
          </Col>

          <Col lg={5}>
            <div className="hero-visual-stack">
              <div className="hero-ambient-card" aria-hidden="true" />
              <Tilt3DCard maxTilt={6}>
                <div className="hero-portrait-card">
                  <img
                    src={heroFounderImage}
                    alt="Founder welcome at SpicyyFood"
                    width={520}
                    height={420}
                    className="hero-portrait-img"
                  />
                  <div className="hero-portrait-caption">
                    <FaFire aria-hidden="true" />
                    <span>Chef &amp; Founder&rsquo;s Kitchen Welcome</span>
                  </div>
                </div>
              </Tilt3DCard>

              <button
                type="button"
                className="hero-floating-dish float-3d"
                onClick={() => navigate('/search?q=Pizza')}
              >
                <img
                  src={resolveImageUrl(FEATURED_PIZZA_CHIP, { width: 120 })}
                  alt="BBQ Chicken Pizza"
                  width={56}
                  height={56}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = FALLBACK_DISH_IMAGE;
                  }}
                />
                <div>
                  <div className="floating-dish-title">Wood-Fired Specials</div>
                  <div className="floating-dish-sub">Explore Pizza &amp; Grills &rarr;</div>
                </div>
              </button>
            </div>
          </Col>
        </Row>
      </section>

      {/* Mobile & Tablet Swipeable Category Story Strip */}
      <RevealOnScroll>
        <section id="categories" className="home-section anchor-offset">
        <div className="section-header-inline">
          <div>
            <h2>What Are You Craving?</h2>
            <p>Tap a category to filter dishes instantly, or open its full menu</p>
          </div>
          {selectedCategory !== 'all' && selectedCategoryObj && (
            <Link
              to={`/category/${selectedCategoryObj._id || selectedCategoryObj.id}`}
              className="section-action-link"
            >
              Open {selectedCategoryObj.name} Page &rarr;
            </Link>
          )}
        </div>

        {loadingCategories ? (
          <>
            {/* Shimmer skeleton: story rail chips */}
            <div className="category-story-rail">
              <SkeletonCategoryChip count={7} />
            </div>
            {/* Shimmer skeleton: desktop category grid */}
            <Row className="g-3 mt-2 d-none d-md-flex">
              {Array.from({ length: 8 }).map((_, i) => (
                <Col key={i} md={3}>
                  <SkeletonCategoryCard count={1} />
                </Col>
              ))}
            </Row>
          </>
        ) : (
          <>
            {/* App-style horizontal category story rail */}
            <div className="category-story-rail" role="tablist" aria-label="Filter menu by category">
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'all'}
                className={`category-story-chip ${selectedCategory === 'all' ? 'active' : ''}`}
                onClick={() => {
                  setSelectedCategory('all');
                  setVisibleCount(8);
                }}
              >
                <span className="story-all-badge">
                  <FaUtensils aria-hidden="true" />
                </span>
                <span>All Menu</span>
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
                      setVisibleCount(8);
                    }}
                  >
                    <img
                      src={resolveImageUrl(category.image, { width: 110 })}
                      alt={category.name}
                      width={56}
                      height={56}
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

            {/* Category Showcase Grid (Desktop/Tablet quick jump) */}
            <Row className="g-3 mt-2 d-none d-md-flex">
              {categories.map((category, idx) => {
                const catId = category._id || category.id;
                return (
                  <Col key={catId} md={3}>
                    <RevealOnScroll delay={Math.min((idx % 4) * 55, 165)} className="h-100">
                      <Link to={`/category/${catId}`} className="category-card-link h-100">
                        <CategoryCard category={category} />
                      </Link>
                    </RevealOnScroll>
                  </Col>
                );
              })}
            </Row>
          </>
        )}
      </section>
      </RevealOnScroll>

      {/* Interactive Menu Explorer */}
      <RevealOnScroll>
        <section id="menu-explorer" className="home-section anchor-offset">
          <div className="section-header-inline mb-3">
            <div>
              <h2>
                {selectedCategoryObj ? `${selectedCategoryObj.name} Menu` : 'Popular Dishes'}
              </h2>
              <p className="tabular-nums">
                Showing {Math.min(visibleCount, filteredMenu.length)} of {filteredMenu.length} dishes
                &middot; Tap + for 1-tap cart or tap card for details
              </p>
            </div>

            <div className="menu-controls-wrap">
              <div className="menu-inline-search">
                <FaSearch className="menu-inline-search-icon" aria-hidden="true" />
                <input
                  type="search"
                  className="menu-inline-search-input"
                  value={menuQuery}
                  onChange={(e) => {
                    setMenuQuery(e.target.value);
                    setVisibleCount(8);
                  }}
                  placeholder="Quick filter dishes…"
                  aria-label="Filter visible menu dishes by name"
                />
                {menuQuery && (
                  <button
                    type="button"
                    className="menu-inline-search-clear"
                    onClick={() => setMenuQuery('')}
                    aria-label="Clear dish filter"
                  >
                    <FaTimes aria-hidden="true" />
                  </button>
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
                      setVisibleCount(8);
                    }}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loadingItems ? (
            <Row className="g-3 g-md-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Col key={i} xs={6} md={4} lg={3}>
                  <SkeletonCard count={1} />
                </Col>
              ))}
            </Row>
          ) : filteredMenu.length > 0 ? (
            <>
              <Row className="g-3 g-md-4">
                {filteredMenu.slice(0, visibleCount).map((item, idx) => (
                  <Col key={item._id || item.id} xs={6} md={4} lg={3}>
                    <RevealOnScroll delay={Math.min((idx % 4) * 50, 150)} className="h-100">
                      <BestSellingCard item={item} onQuickView={setQuickViewItem} />
                    </RevealOnScroll>
                  </Col>
                ))}
              </Row>

              {visibleCount < filteredMenu.length && (
                <div className="text-center mt-4">
                  <Button
                    variant="outline-primary"
                    onClick={() => setVisibleCount((prev) => prev + 8)}
                  >
                    Load More Dishes ({filteredMenu.length - visibleCount} remaining)
                  </Button>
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
      </RevealOnScroll>

      {/* Chef's Specials */}
      {specialOffers.length > 0 && (
        <RevealOnScroll>
          <section className="home-section special-offers">
            <div className="section-header-inline mb-3">
              <div>
                <h2>Chef&rsquo;s Specials</h2>
                <p>Cross-kitchen favorites picked for your table</p>
              </div>
            </div>
            <Row className="g-3 g-md-4">
              {specialOffers.map((offer, idx) => (
                <Col key={offer._id || offer.id || idx} xs={12} md={4}>
                  <RevealOnScroll delay={idx * 70} className="h-100">
                    <Tilt3DCard className="h-100" maxTilt={5}>
                      <div
                        className="offer-card"
                        onClick={() => setQuickViewItem(offer)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') setQuickViewItem(offer);
                        }}
                      >
                        <img
                          src={resolveImageUrl(offer.image, { width: 400 })}
                          alt={offer.name}
                          width={360}
                          height={190}
                          loading="lazy"
                          className="offer-thumb"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = FALLBACK_DISH_IMAGE;
                          }}
                        />
                        <div className="offer-body">
                          <span className="offer-tag">Chef&rsquo;s Pick</span>
                          <h3 className="offer-title">{offer.name}</h3>
                          <p className="offer-description">{offer.description}</p>
                          <div className="offer-footer">
                            <span className="highlighted-price tabular-nums">
                              {formatPrice(offer.price, preferences.currency)}
                            </span>
                            <span className="offer-cta-text">Quick View &rarr;</span>
                          </div>
                        </div>
                      </div>
                    </Tilt3DCard>
                  </RevealOnScroll>
                </Col>
              ))}
            </Row>
          </section>
        </RevealOnScroll>
      )}

      {/* Why Choose Us Section */}
      <RevealOnScroll>
        <section className="home-section why-choose-us">
          <Row className="align-items-center g-4">
            <Col md={6}>
              <Tilt3DCard maxTilt={5}>
                <img
                  src={tandooriFriedImage}
                  alt="Signature spiced tandoori dish"
                  width={600}
                  height={380}
                  className="img-fluid why-choose-us-img"
                  loading="lazy"
                />
              </Tilt3DCard>
            </Col>
            <Col md={6}>
              <span className="hero-live-pill mb-2">The SpicyyFood Standard</span>
              <h2>Crafted With Care, Served Piping Hot</h2>
              <p>
                Every dish is prepared fresh when you order, balancing roasted whole spices with
                locally sourced produce.
              </p>
              <ul className="why-list">
                <li>
                  <FaAward className="why-icon" aria-hidden="true" />
                  <span>Experienced culinary team specializing in Indian &amp; fusion classics</span>
                </li>
                <li>
                  <FaLeaf className="why-icon" aria-hidden="true" />
                  <span>Fresh daily produce and zero artificial preservatives</span>
                </li>
                <li>
                  <FaSmile className="why-icon" aria-hidden="true" />
                  <span>Seamless dine-in table service and timed takeaway pickup</span>
                </li>
                <li>
                  <FaClock className="why-icon" aria-hidden="true" />
                  <span>Fast kitchen turnaround with live order status updates</span>
                </li>
              </ul>
              <Button href="#menu-explorer" variant="primary" size="lg">
                Explore Full Menu
              </Button>
            </Col>
          </Row>
        </section>
      </RevealOnScroll>

      {/* Customer Testimonials */}
      <RevealOnScroll>
        <section className="home-section testimonials-section">
          <div className="section-header-inline mb-3">
            <div>
              <h2>What Diners Say</h2>
              <p>Real feedback from our regulars</p>
            </div>
          </div>
          <Row className="g-3 g-md-4">
            {[
              {
                id: 1,
                quote:
                  'The Tandoori Chicken and BBQ Pizza hit the table steaming hot. Easily our weekend go-to spot.',
                author: 'Aarav Chatterjee',
              },
              {
                id: 2,
                quote:
                  'Takeaway pickup was ready right on time, and the Chicken Kebab Burger kept its crunch.',
                author: 'Meera Nair',
              },
              {
                id: 3,
                quote:
                  'Great balance of spice and comfort food—pair the Cortado with French Vanilla Bean.',
                author: 'Rohan Dasgupta',
              },
            ].map((testimonial, idx) => (
              <Col key={testimonial.id} xs={12} md={4}>
                <RevealOnScroll delay={idx * 70} className="h-100">
                  <Tilt3DCard className="h-100" maxTilt={4}>
                    <div className="testimonial-card h-100">
                      <p className="testimonial-quote">&ldquo;{testimonial.quote}&rdquo;</p>
                      <small className="testimonial-author">&mdash; {testimonial.author}</small>
                    </div>
                  </Tilt3DCard>
                </RevealOnScroll>
              </Col>
            ))}
          </Row>
        </section>
      </RevealOnScroll>

      <DishQuickViewModal
        item={quickViewItem}
        show={Boolean(quickViewItem)}
        onHide={() => setQuickViewItem(null)}
      />
    </Container>
  );
}

export default Home;
