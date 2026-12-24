import { Container, Row, Col, Card } from 'react-bootstrap';
import { FaShieldAlt, FaLock, FaExclamationTriangle } from 'react-icons/fa';
import '../styles/Legal.css';

function Legal() {
  return (
    <Container className="legal-page">
      <h1 className="text-center mb-4">Legal Information</h1>

      <Row className="g-4 mb-4">
        <Col md={4}>
          <Card className="legal-card h-100">
            <Card.Body>
              <FaShieldAlt className="legal-icon" aria-hidden="true" />
              <Card.Title>Terms of Service</Card.Title>
              <Card.Text>
                Rules for ordering dine-in or takeaway meals, pricing, and cancellations.
              </Card.Text>
              <Card.Link href="#terms">Read Terms</Card.Link>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="legal-card h-100">
            <Card.Body>
              <FaLock className="legal-icon" aria-hidden="true" />
              <Card.Title>Privacy Policy</Card.Title>
              <Card.Text>
                How we protect your account information, phone number, and order history.
              </Card.Text>
              <Card.Link href="#privacy">Read Policy</Card.Link>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="legal-card h-100">
            <Card.Body>
              <FaExclamationTriangle className="legal-icon" aria-hidden="true" />
              <Card.Title>Allergen Notice</Card.Title>
              <Card.Text>
                Important ingredient, spice, and allergen guidance for our kitchen dishes.
              </Card.Text>
              <Card.Link href="#disclaimer">Read Notice</Card.Link>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <section id="terms" className="legal-section">
        <h2>Terms of Service</h2>
        <p>
          By placing an order through SpicyyFood, you agree to provide accurate contact, table,
          or pickup time details so our kitchen can prepare and serve your meal promptly.
        </p>
        <p>
          Orders may be canceled from the My Orders page while their status remains Pending. Once
          kitchen preparation begins (Processing), cancellations are no longer available online.
        </p>
      </section>

      <section id="privacy" className="legal-section">
        <h2>Privacy Policy</h2>
        <p>
          We collect only the information required to manage your account, save your cart, and
          fulfill your orders (name, email, phone number, and order history). Passwords are
          securely hashed and never shared with third parties. Guest bags and saved payment
          shortcuts are stored locally in your browser via <code>localStorage</code> and never
          include full card numbers.
        </p>
      </section>

      <section id="disclaimer" className="legal-section">
        <h2>Allergen &amp; Food Disclaimer</h2>
        <p>
          Our kitchen handles dairy, gluten, tree nuts, peanuts, soy, and seafood. While we take
          care with vegetarian and spice preferences, cross-contact cannot be completely ruled out.
          Please contact staff directly for severe allergies.
        </p>
      </section>

      <section className="legal-section text-center">
        <h2>Legal Inquiries</h2>
        <p className="mb-0">
          Questions about these policies? Email{' '}
          <a href="mailto:support@spicyyfood.com">support@spicyyfood.com</a>.
        </p>
      </section>
    </Container>
  );
}

export default Legal;
