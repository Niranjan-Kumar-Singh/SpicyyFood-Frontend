import { useEffect, useState } from 'react';
import { Button, Form, Table, Modal, Spinner } from 'react-bootstrap';
import { toast } from 'react-toastify';
import api from './api';
import { resolveImageUrl, FALLBACK_DISH_IMAGE } from '../utils/media';
import './styles.css';

const CategoryManagement = () => {
  const [categories, setCategories] = useState([]);
  const [newCategory, setNewCategory] = useState({ name: '', image: null });
  const [editCategory, setEditCategory] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(true);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    setListLoading(true);
    try {
      const res = await api.get('/categories');
      setCategories(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Error loading categories:', err);
      toast.error('Failed to load categories.');
    } finally {
      setListLoading(false);
    }
  };

  const handleAddCategory = async () => {
    if (!newCategory.name.trim() || !newCategory.image) {
      toast.error('Category name and image are required.');
      return;
    }

    const formData = new FormData();
    formData.append('name', newCategory.name.trim());
    formData.append('image', newCategory.image);

    setLoading(true);
    try {
      await api.post('/categories', formData);
      toast.success('Category added!');
      setNewCategory({ name: '', image: null });
      fetchCategories();
      setShowModal(false);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error adding category.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateCategory = async () => {
    if (!editCategory || !editCategory.name.trim()) {
      toast.error('Category name is required.');
      return;
    }

    const formData = new FormData();
    formData.append('name', editCategory.name.trim());
    if (editCategory.newImage) formData.append('image', editCategory.newImage);

    setLoading(true);
    try {
      await api.put(`/categories/${editCategory._id}`, formData);
      toast.success('Category updated!');
      setEditCategory(null);
      fetchCategories();
      setShowModal(false);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error updating category.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCategory = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/categories/${deleteTarget._id}`);
      toast.success('Category deleted!');
      fetchCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Cannot delete category.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const openModal = (category = null) => {
    if (category) {
      setEditCategory({ ...category, newImage: null });
    } else {
      setNewCategory({ name: '', image: null });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditCategory(null);
    setNewCategory({ name: '', image: null });
  };

  const handleModalSubmit = (e) => {
    e.preventDefault();
    if (editCategory) handleUpdateCategory();
    else handleAddCategory();
  };

  return (
    <div className="admin-shell">
      <div className="admin-dashboard">
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
          <h1 className="mb-0">Manage Categories</h1>
          <Button onClick={() => openModal()} variant="primary" size="sm">
            Add New Category
          </Button>
        </div>

        <div className="table-container">
          {listLoading ? (
            <div className="text-center py-4">
              <Spinner animation="border" role="status" />
            </div>
          ) : categories.length === 0 ? (
            <div className="empty-section-state">No categories created yet.</div>
          ) : (
            <Table striped bordered hover responsive>
              <thead>
                <tr>
                  <th>Image</th>
                  <th>Name</th>
                  <th>Items</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((category) => (
                  <tr key={category._id}>
                    <td>
                      <img
                        src={resolveImageUrl(category.image, { width: 100 })}
                        alt={category.name}
                        width={50}
                        height={50}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_DISH_IMAGE;
                        }}
                      />
                    </td>
                    <td className="fw-semibold">{category.name}</td>
                    <td className="tabular-nums">{category.items?.length ?? 0}</td>
                    <td>
                      <div className="d-flex justify-content-center gap-2">
                        <button
                          type="button"
                          className="admin-action-btn"
                          onClick={() => openModal(category)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="admin-action-btn danger"
                          onClick={() => setDeleteTarget(category)}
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
            <Modal.Title>{editCategory ? 'Edit Category' : 'Add New Category'}</Modal.Title>
          </Modal.Header>
          <Form onSubmit={handleModalSubmit}>
            <Modal.Body>
              <Form.Group controlId="categoryName">
                <Form.Label>Category Name</Form.Label>
                <Form.Control
                  type="text"
                  name="name"
                  value={editCategory ? editCategory.name : newCategory.name}
                  onChange={(e) =>
                    editCategory
                      ? setEditCategory({ ...editCategory, name: e.target.value })
                      : setNewCategory((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Enter category name…"
                  required
                />
              </Form.Group>

              <Form.Group controlId="categoryImage" className="mt-3">
                <Form.Label>Category Image</Form.Label>
                {editCategory?.image && !editCategory.newImage && (
                  <div className="mb-2">
                    <img
                      src={resolveImageUrl(editCategory.image, { width: 120 })}
                      alt={editCategory.name}
                      width={64}
                      height={64}
                      className="admin-modal-preview"
                    />
                  </div>
                )}
                <Form.Control
                  type="file"
                  name="image"
                  accept="image/*"
                  onChange={(e) =>
                    editCategory
                      ? setEditCategory({ ...editCategory, newImage: e.target.files[0] })
                      : setNewCategory((prev) => ({ ...prev, image: e.target.files[0] }))
                  }
                />
              </Form.Group>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={closeModal}>
                Close
              </Button>
              <Button variant="primary" type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <Spinner animation="border" variant="light" size="sm" className="me-2" />
                    {editCategory ? 'Updating…' : 'Adding…'}
                  </>
                ) : editCategory ? (
                  'Update Category'
                ) : (
                  'Add Category'
                )}
              </Button>
            </Modal.Footer>
          </Form>
        </Modal>

        <Modal show={Boolean(deleteTarget)} onHide={() => setDeleteTarget(null)} centered>
          <Modal.Header closeButton>
            <Modal.Title>Delete Category</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            Delete category <strong>{deleteTarget?.name}</strong>? Categories with active items
            cannot be deleted.
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteCategory}>
              Delete
            </Button>
          </Modal.Footer>
        </Modal>
      </div>
    </div>
  );
};

export default CategoryManagement;
