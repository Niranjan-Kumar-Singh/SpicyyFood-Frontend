import PropTypes from 'prop-types';
import '../styles/SkeletonLoader.css';

/**
 * Shimmer skeleton placeholders — drop-in while data loads.
 * Variants: 'card' (dish/best-seller), 'category-chip', 'category-card', 'text-block'
 */

export function SkeletonCard({ count = 8 }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton-card shimmer">
          <div className="skeleton-card-img shimmer-pulse" />
          <div className="skeleton-card-body">
            <div className="skeleton-line lg shimmer-pulse" />
            <div className="skeleton-line sm shimmer-pulse" />
            <div className="skeleton-card-footer">
              <div className="skeleton-line md shimmer-pulse" />
              <div className="skeleton-btn shimmer-pulse" />
            </div>
          </div>
        </div>
      ))}
    </>
  );
}

SkeletonCard.propTypes = { count: PropTypes.number };

export function SkeletonCategoryChip({ count = 7 }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton-chip shimmer-pulse" />
      ))}
    </>
  );
}

SkeletonCategoryChip.propTypes = { count: PropTypes.number };

export function SkeletonCategoryCard({ count = 8 }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton-category-card shimmer">
          <div className="skeleton-category-img shimmer-pulse" />
          <div className="skeleton-line md shimmer-pulse" style={{ margin: '10px 14px 14px' }} />
        </div>
      ))}
    </>
  );
}

SkeletonCategoryCard.propTypes = { count: PropTypes.number };

export function SkeletonOrderCard({ count = 3 }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton-order-card shimmer">
          <div className="skeleton-order-header">
            <div className="skeleton-line sm shimmer-pulse" style={{ width: '130px', marginBottom: 0 }} />
            <div className="skeleton-btn shimmer-pulse" style={{ width: '84px', height: '26px' }} />
          </div>
          <div className="skeleton-order-track shimmer-pulse" />
          <div className="skeleton-line lg shimmer-pulse" />
          <div className="skeleton-line md shimmer-pulse" />
        </div>
      ))}
    </>
  );
}

SkeletonOrderCard.propTypes = { count: PropTypes.number };
