import PropTypes from 'prop-types';

function VegBadge({ isVeg = true, spiceLevel }) {
  return (
    <span className="dish-meta-pills">
      <span
        className={`veg-indicator ${isVeg ? 'veg' : 'non-veg'}`}
        title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
        aria-label={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
      >
        <span className="veg-dot" />
      </span>
      {spiceLevel && (
        <span className={`spice-pill spice-${spiceLevel}`}>
          {spiceLevel}
        </span>
      )}
    </span>
  );
}

VegBadge.propTypes = {
  isVeg: PropTypes.bool,
  spiceLevel: PropTypes.string,
};

export default VegBadge;
