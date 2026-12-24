import { useEffect, useState } from 'react';
import { Container, Row, Col, Form, Button, Card } from 'react-bootstrap';
import { FaEnvelope, FaPhoneAlt, FaMapMarkerAlt, FaClock } from 'react-icons/fa';
import { toast } from 'react-toastify';
import apiClient from '../api/client';
import { useUser } from '../context/UserContext';
import '../styles/Contact.css';

const Contact = () => {
  const { user } = useUser();
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        name: prev.name || user.name || '',
        email: prev.email || user.email || '',
      }));
    }
  }, [user]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiClient.post('/support/contact', formData);
      toast.success(res.data?.message || 'Thank you for contacting us!');
      setFormData({ name: '', email: '', message: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to send your message right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container className="contact-container">
      <div className="text-center mb-4">
        <h1>Get in Touch</h1>
        <p className="contact-subtitle">
          Questions about catering, table reservations, or an active order? Write to us anytime.
        </p>
      </div>

      <Row className="g-4">
        <Col md={7}>
          <Card className="contact-card p-4">
            <h2 className="mb-4">Send a Message</h2>
            <Form onSubmit={handleSubmit}>
              <Form.Group controlId="formName" className="mb-3">
                <Form.Label>Name</Form.Label>
                <Form.Control
                  type="text"
                  name="name"
                  autoComplete="name"
                  placeholder="Enter your name…"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="form-input"
                />
              </Form.Group>
              <Form.Group controlId="formEmail" className="mb-3">
                <Form.Label>Email</Form.Label>
                <Form.Control
                  type="email"
                  name="email"
                  autoComplete="email"
                  spellCheck={false}
                  placeholder="you@example.com…"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="form-input"
                />
              </Form.Group>
              <Form.Group controlId="formMessage" className="mb-3">
                <Form.Label>Message</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={5}
                  name="message"
                  maxLength={2000}
                  placeholder="How can we help?…"
                  value={formData.message}
                  onChange={handleChange}
                  required
                  className="form-input"
                />
                {formData.message.length >= 1600 && (
                  <div className="small text-muted text-end tabular-nums mt-1">
                    {formData.message.length}/2000
                  </div>
                )}
              </Form.Group>
              <Button
                variant="primary"
                type="submit"
                className="w-100 contact-submit-btn"
                disabled={submitting}
              >
                {submitting ? 'Sending…' : 'Send Message'}
              </Button>
            </Form>
          </Card>
        </Col>

        <Col md={5}>
          <Card className="contact-info-card p-4 h-100">
            <h2 className="mb-4">Reach Us At</h2>
            <div className="contact-detail mb-3">
              <FaEnvelope className="icon" aria-hidden="true" />
              <div>
                <strong>Email</strong>
                <div>support@spicyyfood.com</div>
              </div>
            </div>
            <div className="contact-detail mb-3">
              <FaPhoneAlt className="icon" aria-hidden="true" />
              <div>
                <strong>Phone</strong>
                <div>+91 98765 43210</div>
              </div>
            </div>
            <div className="contact-detail mb-3">
              <FaMapMarkerAlt className="icon" aria-hidden="true" />
              <div>
                <strong>Restaurant Address</strong>
                <div>123 Salt Lake, Sector V, Kolkata, WB 700091</div>
              </div>
            </div>
            <div className="contact-detail">
              <FaClock className="icon" aria-hidden="true" />
              <div>
                <strong>Opening Hours</strong>
                <div>Daily: 11:00 AM – 11:00 PM</div>
              </div>
            </div>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Contact;
