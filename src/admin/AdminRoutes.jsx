import { Routes, Route, NavLink, Navigate } from 'react-router-dom';
import {
  FaChartBar,
  FaClipboardList,
  FaUtensils,
  FaLayerGroup,
  FaUsers,
  FaEnvelope,
} from 'react-icons/fa';
import AdminDashboard from './AdminDashboard';
import UserManagement from './UserManagement';
import OrderManagement from './OrderManagement';
import ItemManagement from './ItemManagement';
import CategoryManagement from './CategoryManagement';
import SupportInquiries from './SupportInquiries';
import './styles.css';

const ADMIN_TABS = [
  { to: '/admin', label: 'Overview', icon: FaChartBar, end: true },
  { to: '/admin/orders', label: 'Orders', icon: FaClipboardList },
  { to: '/admin/items', label: 'Menu', icon: FaUtensils },
  { to: '/admin/categories', label: 'Categories', icon: FaLayerGroup },
  { to: '/admin/users', label: 'Users', icon: FaUsers },
  { to: '/admin/inquiries', label: 'Inquiries', icon: FaEnvelope },
];

const AdminRoutes = () => (
  <div className="admin-content-wrapper">
    <nav className="admin-subnav" aria-label="Admin sections">
      {ADMIN_TABS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => `admin-subnav-tab ${isActive ? 'active' : ''}`}
        >
          <Icon aria-hidden="true" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
    <Routes>
      <Route path="/" element={<AdminDashboard />} />
      <Route path="users" element={<UserManagement />} />
      <Route path="orders" element={<OrderManagement />} />
      <Route path="items" element={<ItemManagement />} />
      <Route path="categories" element={<CategoryManagement />} />
      <Route path="inquiries" element={<SupportInquiries />} />
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  </div>
);

export default AdminRoutes;
