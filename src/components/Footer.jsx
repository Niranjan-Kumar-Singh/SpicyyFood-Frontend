import { useState } from 'react';
import { Container, Form, Button } from 'react-bootstrap';
import { FaFacebookF, FaInstagram, FaTwitter } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import apiClient from '../api/client';
import '../styles/Footer.css';

function Footer() {
  const [email, setEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribing(true);
    try {
      const res = await apiClient.post('/support/newsletter', { email: email.trim() });
      toast.success(res.data?.message || 'Subscribed to SpicyyFood updates!');
      setEmail('');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not subscribe right now.');
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <footer className="footer">
      <Container fluid className="footer-container">
        <div className="footer-column">
          <h4>Visit Us</h4>
          <p>123 Salt Lake, Sector V</p>
          <p>Kolkata, West Bengal 700091</p>
          <p>+91 98765 43210</p>
        </div>

        <div className="footer-column">
          <h4>Explore</h4>
          <Link to="/#menu-explorer" className="link">
            Browse Menu
          </Link>
          <Link to="/about" className="link">
            About Us
          </Link>
          <Link to="/contact" className="link">
            Contact Us
          </Link>
          <Link to="/help" className="link">
            Help Center
          </Link>
          <Link to="/legal" className="link">
            Terms &amp; Privacy
          </Link>
        </div>

        <div className="footer-column">
          <h4>Stay Connected</h4>
          <div className="social-icons">
            <a
              href="https://www.facebook.com/niranjan.singh.1419"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="SpicyyFood on Facebook"
            >
              <FaFacebookF className="icon facebook" aria-hidden="true" />
            </a>
            <a
              href="https://www.instagram.com/niranjan.ks.in/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="SpicyyFood on Instagram (@niranjan.ks.in)"
            >
              <FaInstagram className="icon instagram" aria-hidden="true" />
            </a>
            <a
              href="https://x.com/_Niranjan_Singh"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="SpicyyFood on X"
            >
              <FaTwitter className="icon twitter" aria-hidden="true" />
            </a>
          </div>
          <Form onSubmit={handleSubmit} className="newsletter-form">
            <Form.Control
              type="email"
              name="newsletterEmail"
              autoComplete="email"
              aria-label="Email address for newsletter"
              placeholder="you@example.com…"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="newsletter-input"
            />
            <Button type="submit" className="subscribe-btn" disabled={subscribing}>
              {subscribing ? 'Joining…' : 'Subscribe'}
            </Button>
          </Form>
        </div>
      </Container>

      <div className="footer-bottom">
        <span>
          &copy; {new Date().getFullYear()} SpicyyFood. Freshly cooked, served with care.
        </span>
      </div>
    </footer>
  );
}

export default Footer;
