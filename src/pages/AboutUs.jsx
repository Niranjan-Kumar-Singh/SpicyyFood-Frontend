import { Container, Row, Col, Image } from 'react-bootstrap';
import Tilt3DCard from '../components/Tilt3DCard';
import RestaurantImage from '../assets/images/restaurantImage.jpg';
import ChefImage from '../assets/images/myPhoto.jpg';
import '../styles/AboutUs.css';

const AboutUs = () => {
  return (
    <Container className="about-us-container">
      <Row className="mb-5">
        <Col>
          <h1 className="text-center">About SpicyyFood</h1>
          <p className="lead text-center">
            Crafted in Kolkata with bold Indian spices, wood-fired classics, and warm hospitality.
          </p>
        </Col>
      </Row>

      <Row className="align-items-center mb-5 g-4">
        <Col md={6}>
          <h2>Our Story</h2>
          <p>
            SpicyyFood began with a simple kitchen promise: cook every plate to order using freshly
            roasted whole spices, crisp local produce, and zero shortcuts.
          </p>
          <p>
            Whether you join us for dine-in around a lively table or schedule a timed takeaway
            pickup on your way home, every meal leaves our pass piping hot.
          </p>
        </Col>
        <Col md={6}>
          <Tilt3DCard maxTilt={5}>
            <Image
              src={RestaurantImage}
              alt="SpicyyFood dining room"
              width={560}
              height={380}
              fluid
              className="rounded-4 shadow"
            />
          </Tilt3DCard>
        </Col>
      </Row>

      <Row className="align-items-center mb-5 g-4">
        <Col md={6} className="order-2 order-md-1">
          <Tilt3DCard maxTilt={5}>
            <Image
              src={ChefImage}
              alt="SpicyyFood founder and culinary lead"
              width={560}
              height={380}
              fluid
              className="rounded-4 shadow"
            />
          </Tilt3DCard>
        </Col>
        <Col md={6} className="order-1 order-md-2">
          <h2>Behind the Kitchen</h2>
          <p>
            Led by founder Niranjan Kumar Singh and our culinary team in Salt Lake, our kitchen
            pairs traditional tandoor craft with modern street-food favorites—from smoky kebabs
            and spiced burgers to stone-baked pizzas and artisan coffee.
          </p>
          <p>
            Every recipe is tested for dine-in presentation and takeaway durability so textures
            stay crisp from our counter to your table.
          </p>
        </Col>
      </Row>

      <Row>
        <Col>
          <div className="about-mission-card text-center">
            <h2>Our Mission</h2>
            <p className="mb-0">
              Serve honest, flavor-forward food with transparent pricing, fast kitchen turnaround,
              and an effortless ordering experience.
            </p>
          </div>
        </Col>
      </Row>
    </Container>
  );
};

export default AboutUs;
