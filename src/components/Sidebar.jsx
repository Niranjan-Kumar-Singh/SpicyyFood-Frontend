import PropTypes from 'prop-types';
import { Offcanvas } from 'react-bootstrap';
import SidebarContent from './SidebarContent';
import { FaUserCircle } from 'react-icons/fa';
import { useUser } from '../context/UserContext';
import '../styles/Sidebar.css';

function Sidebar({ show, handleClose }) {
  const { user } = useUser();
  const isLoggedIn = Boolean(user);

  return (
    <Offcanvas
      show={show}
      onHide={handleClose}
      placement="start"
      className="mobile-offcanvas"
    >
      <Offcanvas.Header closeButton className="sidebar-header">
        <Offcanvas.Title className="sidebar-title">
          <FaUserCircle size={32} aria-hidden="true" className="user-icon" />
          <div>
            <span className="d-block">{isLoggedIn && user?.name ? user.name : 'Guest'}</span>
            {user?.isAdmin && <small className="sidebar-role-badge">Administrator</small>}
          </div>
        </Offcanvas.Title>
      </Offcanvas.Header>
      <Offcanvas.Body className="sidebar-body">
        <SidebarContent
          handleClose={handleClose}
          isLoggedIn={isLoggedIn}
          isAdmin={Boolean(user?.isAdmin)}
        />
      </Offcanvas.Body>
    </Offcanvas>
  );
}

Sidebar.propTypes = {
  show: PropTypes.bool.isRequired,
  handleClose: PropTypes.func.isRequired,
};

export default Sidebar;
