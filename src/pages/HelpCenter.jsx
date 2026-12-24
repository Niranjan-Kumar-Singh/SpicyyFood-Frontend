import { useMemo, useState } from 'react';
import { Container, Accordion, Form } from 'react-bootstrap';
import { FaQuestionCircle, FaEnvelope, FaPhone } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import '../styles/HelpCenter.css';

const FAQS = [
  {
    id: '0',
    question: 'How do I track or cancel my order?',
    answer:
      'Open "My Orders" from the navigation menu to see live status updates (Placed, Preparing, Ready, Served). Orders still in Placed status can be canceled directly from your order card.',
  },
  {
    id: '1',
    question: 'What is the difference between Dine-In and Takeaway at checkout?',
    answer:
      'For Dine-In, enter your table number so our kitchen brings your meal straight to your table. For Takeaway, select your preferred pickup time and collect from the counter without waiting.',
  },
  {
    id: '2',
    question: 'How can I update my password or profile details?',
    answer:
      'Go to My Account while signed in. You can update your name, email, phone number, or set a new password (at least 8 characters with uppercase, lowercase, number, and symbol).',
  },
  {
    id: '3',
    question: 'Which payment methods do you accept?',
    answer:
      'SpicyyFood supports Cash, Card, UPI, and Online payment methods at checkout. You can also manage saved cards and UPI IDs under Payment Methods.',
  },
  {
    id: '4',
    question: 'How do I contact customer support?',
    answer:
      'Use our Contact Us form or email support@spicyyfood.com for urgent order queries.',
  },
];

function HelpCenter() {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return FAQS;
    return FAQS.filter(
      (item) =>
        item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  return (
    <Container className="help-center">
      <h1 className="text-center mb-3">Help Center</h1>
      <p className="text-center text-muted mb-4">
        Answers to common questions about ordering, dine-in service, and your account.
      </p>

      <Form className="search-bar mb-4" onSubmit={(e) => e.preventDefault()}>
        <Form.Label htmlFor="helpSearch" className="visually-hidden">
          Search help articles
        </Form.Label>
        <Form.Control
          id="helpSearch"
          name="helpSearch"
          type="search"
          autoComplete="off"
          placeholder="Search help topics…"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="search-input"
        />
      </Form>

      <h2 className="mb-3">Frequently Asked Questions</h2>
      {filteredFaqs.length > 0 ? (
        <Accordion>
          {filteredFaqs.map((faq) => (
            <Accordion.Item key={faq.id} eventKey={faq.id}>
              <Accordion.Header>
                <FaQuestionCircle className="me-2 flex-shrink-0" aria-hidden="true" />
                <span>{faq.question}</span>
              </Accordion.Header>
              <Accordion.Body>{faq.answer}</Accordion.Body>
            </Accordion.Item>
          ))}
        </Accordion>
      ) : (
        <div className="empty-section-state">
          No FAQs matched &ldquo;{searchQuery}&rdquo;. Try another keyword or{' '}
          <Link to="/contact">send us a message</Link>.
        </div>
      )}

      <div className="contact-info mt-4">
        <h2 className="h4 mb-2">Need Further Assistance?</h2>
        <p className="mb-2">Reach our support desk directly:</p>
        <p className="mb-1">
          <FaEnvelope className="me-2" aria-hidden="true" />
          Email: <a href="mailto:support@spicyyfood.com">support@spicyyfood.com</a>
        </p>
        <p className="mb-0">
          <FaPhone className="me-2" aria-hidden="true" />
          Phone: +91 98765 43210
        </p>
      </div>
    </Container>
  );
}

export default HelpCenter;
