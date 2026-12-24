import { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Button, Modal, Form } from 'react-bootstrap';
import { FaCreditCard, FaPlusCircle, FaTrashAlt, FaMobileAlt } from 'react-icons/fa';
import { toast } from 'react-toastify';
import '../styles/PaymentMethods.css';

const STORAGE_KEY = 'spicyyfood_payment_methods';

function PaymentMethods() {
  const [methods, setMethods] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [showModal, setShowModal] = useState(false);
  const [newMethod, setNewMethod] = useState({
    type: 'UPI',
    label: '',
    detail: '',
    expiry: '',
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(methods));
    } catch (error) {
      console.error('Failed to persist payment methods:', error);
    }
  }, [methods]);

  const handleRemove = (id) => {
    setMethods((prev) => prev.filter((m) => m.id !== id));
    toast.info('Payment method removed');
  };

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newMethod.label.trim() || !newMethod.detail.trim()) {
      toast.error('Please enter a label and card/UPI details.');
      return;
    }

    if (newMethod.type === 'Card') {
      const digits = newMethod.detail.replace(/\D/g, '');
      if (digits.length < 4) {
        toast.error('Please enter the last 4 digits of your card.');
        return;
      }
      if (newMethod.expiry.trim() && !/^(0[1-9]|1[0-2])\/\d{2}$/.test(newMethod.expiry.trim())) {
        toast.error('Expiry must use MM/YY format (e.g. 08/28).');
        return;
      }
    }

    const formattedDetail =
      newMethod.type === 'Card'
        ? `•••• •••• •••• ${newMethod.detail.replace(/\D/g, '').slice(-4)}`
        : newMethod.detail.trim();

    setMethods((prev) => [
      ...prev,
      {
        id: `pm-${Date.now()}`,
        type: newMethod.type,
        label: newMethod.label.trim(),
        detail: formattedDetail,
        expiry: newMethod.type === 'Card' ? newMethod.expiry.trim() || undefined : undefined,
      },
    ]);
    setNewMethod({ type: 'UPI', label: '', detail: '', expiry: '' });
    setShowModal(false);
    toast.success('Payment method saved');
  };

  return (
    <div className="payment-page-wrapper">
      <Container className="payment-methods-page">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <h1 className="mb-0">Payment Methods</h1>
          <Button onClick={() => setShowModal(true)} className="add-payment-btn">
            <FaPlusCircle aria-hidden="true" /> <span>Add Method</span>
          </Button>
        </div>

        <div className="payment-methods-box">
          {methods.length === 0 ? (
            <div className="text-center py-4">
              <p className="fw-semibold mb-1">No saved cards or UPI IDs needed</p>
              <p className="text-muted small mb-3">
                You can always pay by Cash, UPI QR, or Card directly at your table or pickup
                counter without saving anything here.
              </p>
              <div className="d-flex justify-content-center gap-2 flex-wrap">
                <Button variant="primary" size="sm" onClick={() => setShowModal(true)}>
                  <FaPlusCircle aria-hidden="true" /> Add Optional Shortcut
                </Button>
                <Button as="a" href="/#menu-explorer" variant="outline-secondary" size="sm">
                  Back to Menu
                </Button>
              </div>
            </div>
          ) : (
            <Row className="g-4">
              {methods.map((method) => (
                <Col key={method.id} md={6}>
                  <Card className={`payment-card h-100 ${method.type === 'UPI' ? 'upi-card' : 'bank-card'}`}>
                    <Card.Body className="d-flex flex-column justify-content-between">
                      <div>
                        <Card.Title className="d-flex align-items-center gap-2">
                          {method.type === 'UPI' ? (
                            <FaMobileAlt aria-hidden="true" />
                          ) : (
                            <FaCreditCard aria-hidden="true" />
                          )}
                          <span>{method.label}</span>
                        </Card.Title>
                        <div className="card-number my-2">{method.detail}</div>
                        {method.expiry && (
                          <div className="card-expiry">Expires: {method.expiry}</div>
                        )}
                      </div>
                      <div className="mt-3">
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={() => handleRemove(method.id)}
                        >
                          <FaTrashAlt className="me-1" aria-hidden="true" /> Remove
                        </Button>
                      </div>
                    </Card.Body>
                  </Card>
                </Col>
              ))}
            </Row>
          )}
        </div>
      </Container>

      <Modal show={showModal} onHide={() => setShowModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Add Payment Method</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleAdd}>
          <Modal.Body>
            <Form.Group controlId="pmType" className="mb-3">
              <Form.Label>Method Type</Form.Label>
              <Form.Select
                name="type"
                value={newMethod.type}
                onChange={(e) => setNewMethod((p) => ({ ...p, type: e.target.value }))}
              >
                <option value="UPI">UPI</option>
                <option value="Card">Debit / Credit Card</option>
              </Form.Select>
            </Form.Group>
            <Form.Group controlId="pmLabel" className="mb-3">
              <Form.Label>Label</Form.Label>
              <Form.Control
                name="label"
                type="text"
                autoComplete="off"
                placeholder={newMethod.type === 'UPI' ? 'e.g. GPay Personal…' : 'e.g. HDFC Visa…'}
                value={newMethod.label}
                onChange={(e) => setNewMethod((p) => ({ ...p, label: e.target.value }))}
                required
              />
            </Form.Group>
            <Form.Group controlId="pmDetail" className="mb-3">
              <Form.Label>{newMethod.type === 'UPI' ? 'UPI ID' : 'Last 4 Digits'}</Form.Label>
              <Form.Control
                name="detail"
                type="text"
                autoComplete="off"
                inputMode={newMethod.type === 'Card' ? 'numeric' : 'text'}
                placeholder={newMethod.type === 'UPI' ? 'name@bank…' : '4242…'}
                maxLength={newMethod.type === 'Card' ? 4 : 60}
                value={newMethod.detail}
                onChange={(e) => setNewMethod((p) => ({ ...p, detail: e.target.value }))}
                required
              />
            </Form.Group>
            {newMethod.type === 'Card' && (
              <Form.Group controlId="pmExpiry">
                <Form.Label>Expiry (MM/YY)</Form.Label>
                <Form.Control
                  name="expiry"
                  type="text"
                  autoComplete="off"
                  placeholder="08/28…"
                  maxLength={5}
                  value={newMethod.expiry}
                  onChange={(e) => setNewMethod((p) => ({ ...p, expiry: e.target.value }))}
                />
              </Form.Group>
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Method
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
}

export default PaymentMethods;
