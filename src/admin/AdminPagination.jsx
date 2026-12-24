import PropTypes from 'prop-types';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';

function AdminPagination({ page, totalPages, total, limit, loading, onPageChange }) {
  if (!total || total <= limit) {
    return null;
  }
  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <nav
      className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3"
      aria-label="Pagination"
    >
      <span className="small text-muted tabular-nums">
        Showing {start}–{end} of {total}
      </span>
      <div className="d-flex align-items-center gap-2">
        <button
          type="button"
          className="admin-action-btn"
          disabled={loading || page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <FaChevronLeft aria-hidden="true" /> Prev
        </button>
        <span className="small fw-semibold tabular-nums">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          className="admin-action-btn"
          disabled={loading || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          Next <FaChevronRight aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

AdminPagination.propTypes = {
  page: PropTypes.number.isRequired,
  totalPages: PropTypes.number.isRequired,
  total: PropTypes.number.isRequired,
  limit: PropTypes.number.isRequired,
  loading: PropTypes.bool,
  onPageChange: PropTypes.func.isRequired,
};

AdminPagination.defaultProps = {
  loading: false,
};

export default AdminPagination;
