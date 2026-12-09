import { Routes, Route } from 'react-router-dom';
import AdminDashboard from './AdminDashboard';
import UserManagement from './UserManagement';
import OrderManagement from './OrderManagement';
import ItemManagement from './ItemManagement';
import CategoryManagement from './CategoryManagement';
import SupportInquiries from './SupportInquiries';

const AdminRoutes = () => (
    <div className="admin-content-wrapper">
        <Routes>
            <Route path="/" element={<AdminDashboard />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="orders" element={<OrderManagement />} />
            <Route path="items" element={<ItemManagement />} />
            <Route path="categories" element={<CategoryManagement />} />
            <Route path="inquiries" element={<SupportInquiries />} />
        </Routes>
    </div>
);

export default AdminRoutes;
