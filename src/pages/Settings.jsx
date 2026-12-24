import { Form, Button, Container, Row, Col, Card } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { usePreferences } from '../context/PreferencesContext';
import '../styles/Settings.css';

function Settings() {
  const { preferences, updatePreferences } = usePreferences();

  const handleSaveSettings = (e) => {
    e.preventDefault();
    toast.success('Preferences saved for this browser.');
  };

  return (
    <Container className="settings-page">
      <h1 className="text-center mb-4">Settings</h1>

      <Form onSubmit={handleSaveSettings}>
        <Row className="g-4">
          <Col md={6}>
            <Card className="p-4 h-100">
              <h2 className="h4 mb-3">Appearance &amp; Display</h2>
              <Form.Group controlId="darkMode" className="mb-3">
                <Form.Check
                  type="switch"
                  label="Enable Dark Mode"
                  checked={preferences.darkMode}
                  onChange={(e) => updatePreferences({ darkMode: e.target.checked })}
                />
              </Form.Group>

              <Form.Group controlId="currency" className="mb-3">
                <Form.Label>Display Currency</Form.Label>
                <Form.Select
                  name="currency"
                  value={preferences.currency}
                  onChange={(e) => updatePreferences({ currency: e.target.value })}
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                </Form.Select>
              </Form.Group>
            </Card>
          </Col>

          <Col md={6}>
            <Card className="p-4 h-100">
              <h2 className="h4 mb-3">Order &amp; Payment Preferences</h2>
              <Form.Group controlId="defaultPaymentMethod" className="mb-3">
                <Form.Label>Default Checkout Payment</Form.Label>
                <Form.Select
                  name="defaultPaymentMethod"
                  value={preferences.defaultPaymentMethod}
                  onChange={(e) => updatePreferences({ defaultPaymentMethod: e.target.value })}
                >
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="Online">Online</option>
                </Form.Select>
              </Form.Group>

              <div className="small text-muted">
                Want to update your password or phone number?{' '}
                <Link to="/account">Go to My Account</Link>.
              </div>
            </Card>
          </Col>

          <Col md={12}>
            <Card className="p-4">
              <h2 className="h4 mb-3">Notification Preferences</h2>
              <Row className="g-2">
                <Col sm={4}>
                  <Form.Check
                    id="emailNotifications"
                    type="checkbox"
                    label="Order updates (Email)"
                    checked={preferences.emailNotifications}
                    onChange={(e) =>
                      updatePreferences({ emailNotifications: e.target.checked })
                    }
                  />
                </Col>
                <Col sm={4}>
                  <Form.Check
                    id="smsNotifications"
                    type="checkbox"
                    label="Offers & promos (SMS)"
                    checked={preferences.smsNotifications}
                    onChange={(e) =>
                      updatePreferences({ smsNotifications: e.target.checked })
                    }
                  />
                </Col>
                <Col sm={4}>
                  <Form.Check
                    id="pushNotifications"
                    type="checkbox"
                    label="In-app order alerts"
                    checked={preferences.pushNotifications}
                    onChange={(e) =>
                      updatePreferences({ pushNotifications: e.target.checked })
                    }
                  />
                </Col>
              </Row>
            </Card>
          </Col>
        </Row>

        <div className="text-center mt-4">
          <Button type="submit" className="save-settings-btn">
            Save Preferences
          </Button>
        </div>
      </Form>
    </Container>
  );
}

export default Settings;
