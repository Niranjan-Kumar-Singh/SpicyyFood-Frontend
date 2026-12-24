import { useEffect, useState } from 'react';
import { Button, Form, Table, Modal, Spinner } from 'react-bootstrap';
import { toast } from 'react-toastify';
import api from './api';
import { formatPrice } from '../utils/format';
import { resolveImageUrl, FALLBACK_DISH_IMAGE } from '../utils/media';
import { usePreferences } from '../context/PreferencesContext';
import './styles.css';

const EMPTY_ITEM = {
  name: '',
  description: '',
  price: '',
  image: null,
  categoryId: '',
  isBestSeller: false,
  isSpecial: false,
  isVeg: true,
  spiceLevel: 'medium',
};

const ItemManagement = () => {
  const [items, setItems] = useState([]);
  const [newItem, setNewItem] = useState(EMPTY_ITEM);
  const [editItem, setEditItem] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);
  const [categories, setCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredCategory, setFilteredCategory] = useState('');
  const { preferences } = usePreferences();

  useEffect(() => {
    fetchItems();
    fetchCategories();
  }, []);

  const fetchItems = async () => {
    setListLoading(true);
    try {
      const res = await api.get('/items');
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      toast.error('Failed to fetch items.');
      console.error('Error fetching items:', error);
    } finally {
      setListLoading(false);
    }
  };

  const handleToggleAvailability = async (item) => {
    const nextAvailable = item.isAvailable === false;
    setTogglingId(item._id);
    try {
      await api.put(`/items/${item._id}`, { isAvailable: nextAvailable });
      setItems((prev) =>
        prev.map((i) => (i._id === item._id ? { ...i, isAvailable: nextAvailable } : i))
      );
      toast.success(`${item.name} marked ${nextAvailable ? 'In Stock' : 'Sold Out'}`);
    } catch {
      toast.error('Could not update availability.');
    } finally {
      setTogglingId(null);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories');
      setCategories(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const filterItems = () => {
    return items.filter((item) => {
      const itemCategoryId = item.categoryId?._id || item.categoryId;
      const matchesSearch = (item.name || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = !filteredCategory || itemCategoryId === filteredCategory;
      return matchesSearch && matchesCategory;
    });
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setNewItem((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setNewItem((prev) => ({ ...prev, image: file }));
  };

  const openModal = (item = null) => {
    setEditItem(item);
    setNewItem(
      item
        ? {
            name: item.name || '',
            description: item.description || '',
            price: item.price ?? '',
            image: null,
            categoryId: item.categoryId?._id || item.categoryId || '',
            isBestSeller: Boolean(item.isBestSeller),
            isSpecial: Boolean(item.isSpecial),
            isVeg: item.isVeg !== false,
            spiceLevel: item.spiceLevel || 'medium',
          }
        : EMPTY_ITEM
    );
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditItem(null);
    setNewItem(EMPTY_ITEM);
  };

  const handleAddItem = async () => {
    if (!newItem.name || !newItem.price || !newItem.image || !newItem.categoryId) {
      toast.error('Name, category, price, and image are required.');
      return;
    }

    const formData = new FormData();
    Object.entries(newItem).forEach(([key, val]) => {
      if (val !== null && val !== undefined) formData.append(key, val);
    });

    setLoading(true);
    try {
      await api.post('/items', formData);
      toast.success('Item added successfully!');
      fetchItems();
      closeModal();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error adding item.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateItem = async () => {
    if (!editItem || !String(newItem.name || '').trim() || !newItem.price || !newItem.categoryId) {
      toast.error('Name, category, and price are required.');
      return;
    }

    const formData = new FormData();
    Object.entries(newItem).forEach(([key, val]) => {
      if (key === 'image' && !val) return;
      if (val !== null && val !== undefined) formData.append(key, val);
    });

    setLoading(true);
    try {
      await api.put(`/items/${editItem._id}`, formData);
      toast.success('Item updated successfully!');
      fetchItems();
      closeModal();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error updating item.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteItem = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/items/${deleteTarget._id}`);
      toast.success('Item deleted.');
      fetchItems();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error deleting item.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleModalSubmit = (e) => {
    e.preventDefault();
    if (editItem) handleUpdateItem();
    else handleAddItem();
  };

  const visibleItems = filterItems();

  return (
    <div className="admin-shell">
      <div className="admin-dashboard">
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
          <h1 className="mb-0">Manage Menu Items</h1>
          <Button variant="primary" size="sm" onClick={() => openModal()}>
            Add New Item
          </Button>
        </div>

        <div className="admin-filter-bar mb-3">
          <Form.Control
            id="adminItemSearch"
            name="itemSearch"
            type="search"
            autoComplete="off"
            aria-label="Search menu items"
            placeholder="Search items…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <Form.Select
            id="adminItemCategoryFilter"
            name="categoryFilter"
            aria-label="Filter items by category"
            value={filteredCategory}
            onChange={(e) => setFilteredCategory(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((category) => (
              <option key={category._id} value={category._id}>
                {category.name}
              </option>
            ))}
          </Form.Select>
        </div>

        <div className="table-container">
          {listLoading ? (
            <div className="text-center py-4">
              <Spinner animation="border" role="status" />
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="empty-section-state">No menu items match the current filter.</div>
          ) : (
            <Table striped bordered hover responsive>
              <thead>
                <tr>
                  <th>Image</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th className="text-end">Price</th>
                  <th>Tags</th>
                  <th>Stock</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleItems.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <img
                        src={resolveImageUrl(item.image, { width: 100 })}
                        alt={item.name}
                        width={50}
                        height={50}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_DISH_IMAGE;
                        }}
                      />
                    </td>
                    <td>
                      <div className="fw-semibold">{item.name}</div>
                      {item.description && (
                        <div className="admin-item-desc">{item.description}</div>
                      )}
                    </td>
                    <td>{item.categoryId?.name || 'Uncategorized'}</td>
                    <td className="tabular-nums text-end text-nowrap fw-semibold">
                      {formatPrice(item.price, preferences.currency)}
                    </td>
                    <td>
                      <small>
                        {item.isVeg !== false ? 'Veg' : 'Non-Veg'} &middot; {item.spiceLevel || 'medium'}
                        {item.isBestSeller ? ' · Best Seller' : ''}
                        {item.isSpecial ? ' · Special' : ''}
                      </small>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`admin-action-btn ${item.isAvailable !== false ? 'success' : 'danger'}`}
                        disabled={togglingId === item._id}
                        onClick={() => handleToggleAvailability(item)}
                      >
                        {item.isAvailable !== false ? 'In Stock' : 'Sold Out'}
                      </button>
                    </td>
                    <td>
                      <div className="d-flex justify-content-center gap-2">
                        <button
                          type="button"
                          className="admin-action-btn"
                          onClick={() => openModal(item)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="admin-action-btn danger"
                          onClick={() => setDeleteTarget(item)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </div>

        <Modal show={showModal} onHide={closeModal} centered>
          <Modal.Header closeButton>
            <Modal.Title>{editItem ? 'Edit Item' : 'Add New Item'}</Modal.Title>
          </Modal.Header>
          <Form onSubmit={handleModalSubmit}>
            <Modal.Body>
              <Form.Group controlId="itemName" className="mb-3">
                <Form.Label>Name</Form.Label>
                <Form.Control
                  type="text"
                  name="name"
                  value={newItem.name}
                  onChange={handleInputChange}
                  placeholder="Enter item name…"
                  required
                />
              </Form.Group>
              <Form.Group controlId="itemCategory" className="mb-3">
                <Form.Label>Category</Form.Label>
                <Form.Select
                  name="categoryId"
                  value={newItem.categoryId}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Select Category</option>
                  {categories.map((category) => (
                    <option key={category._id} value={category._id}>
                      {category.name}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
              <Form.Group controlId="itemDescription" className="mb-3">
                <Form.Label>Description</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  name="description"
                  value={newItem.description}
                  onChange={handleInputChange}
                  placeholder="Enter item description…"
                />
              </Form.Group>
              <Form.Group controlId="itemPrice" className="mb-3">
                <Form.Label>Price (INR)</Form.Label>
                <Form.Control
                  type="number"
                  min="1"
                  step="0.01"
                  name="price"
                  value={newItem.price}
                  onChange={handleInputChange}
                  placeholder="Enter item price…"
                  required
                />
              </Form.Group>
              <Form.Group controlId="itemSpice" className="mb-3">
                <Form.Label>Spice Level</Form.Label>
                <Form.Select
                  name="spiceLevel"
                  value={newItem.spiceLevel}
                  onChange={handleInputChange}
                >
                  <option value="mild">Mild</option>
                  <option value="medium">Medium</option>
                  <option value="hot">Hot</option>
                </Form.Select>
              </Form.Group>
              <div className="d-flex flex-wrap gap-3 mb-3">
                <Form.Check
                  id="itemIsVeg"
                  type="checkbox"
                  name="isVeg"
                  label="Vegetarian"
                  checked={newItem.isVeg}
                  onChange={handleInputChange}
                />
                <Form.Check
                  id="itemBestSeller"
                  type="checkbox"
                  name="isBestSeller"
                  label="Best Seller"
                  checked={newItem.isBestSeller}
                  onChange={handleInputChange}
                />
                <Form.Check
                  id="itemSpecial"
                  type="checkbox"
                  name="isSpecial"
                  label="Chef Special"
                  checked={newItem.isSpecial}
                  onChange={handleInputChange}
                />
              </div>
              <Form.Group controlId="itemImage">
                <Form.Label>Image</Form.Label>
                {editItem?.image && !(newItem.image instanceof File) && (
                  <div className="mb-2">
                    <img
                      src={resolveImageUrl(editItem.image, { width: 120 })}
                      alt={editItem.name}
                      width={64}
                      height={64}
                      className="admin-modal-preview"
                    />
                  </div>
                )}
                <Form.Control type="file" name="image" accept="image/*" onChange={handleFileChange} />
              </Form.Group>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={closeModal}>
                Close
              </Button>
              <Button variant="primary" type="submit" disabled={loading}>
                {loading ? <Spinner animation="border" size="sm" /> : editItem ? 'Update Item' : 'Add Item'}
              </Button>
            </Modal.Footer>
          </Form>
        </Modal>

        <Modal show={Boolean(deleteTarget)} onHide={() => setDeleteTarget(null)} centered>
          <Modal.Header closeButton>
            <Modal.Title>Delete Menu Item</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            Delete <strong>{deleteTarget?.name}</strong> from the menu?
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteItem}>
              Delete
            </Button>
          </Modal.Footer>
        </Modal>
      </div>
    </div>
  );
};

export default ItemManagement;
