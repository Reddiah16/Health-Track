import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/useAuth';
import { Player } from '@lottiefiles/react-lottie-player';
import doctorAnimation from '../animations/Doctor.json';

const LandingPage = () => {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="landing-modern">
      {/* Animated Medical Background */}
      <div className="medical-background">
        <div className="floating-icon plus-1">+</div>
        <div className="floating-icon plus-2">+</div>
        <div className="floating-icon plus-3">+</div>
        <div className="floating-icon plus-4">+</div>
        <div className="floating-icon cross-1">✚</div>
        <div className="floating-icon cross-2">✚</div>
        <div className="floating-icon cross-3">×</div>
        <div className="floating-icon cross-4">×</div>
        <div className="floating-icon cross-5">◆</div>
        <div className="floating-icon cross-6">◇</div>
      </div>

      {/* Navigation - Pill Shape */}
      <nav className={`nav-pill ${scrolled ? 'scrolled' : ''}`}>
        <div className="nav-pill-container">
          <div className="nav-brand-modern">
            <span className="logo-modern">+</span>
            <h2>HealthTrack</h2>
          </div>
          <div className="nav-actions-modern">
            {user ? (
              <Link to="/dashboard" className="btn-modern-primary">Dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="btn-modern-ghost">Login</Link>
                <Link to="/register" className="btn-modern-primary">Get Started</Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section with Lottie */}
      <section className="hero-modern">
        <div className="container-modern">
          <div className="hero-grid">
            <div className="hero-text">
              <h1 className="hero-title-modern">
                Track Your Health
                <span className="text-blue"> Symptoms</span>
              </h1>
              
              <p className="hero-description">
                A simple, secure way to monitor your symptoms and understand your health patterns over time.
              </p>

              <div className="hero-buttons">
                {user ? (
                  <Link to="/dashboard" className="btn-modern-primary btn-modern-large">
                    Open Dashboard
                  </Link>
                ) : (
                  <>
                    <Link to="/register" className="btn-modern-primary btn-modern-large">
                      Start Tracking
                    </Link>
                    <a href="#features" className="btn-modern-outline btn-modern-large">
                      Learn More
                    </a>
                  </>
                )}
              </div>
            </div>

            <div className="hero-animation">
              <div className="animation-wrapper">
                <Player
                  autoplay
                  loop
                  src={doctorAnimation}
                  style={{ width: '100%', height: '100%' }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="features-modern">
        <div className="container-modern">
          <div className="features-grid-modern">
            <div className="feature-modern">
              <div className="feature-icon-modern">📊</div>
              <h3>Visualize Trends</h3>
              <p>Track symptom patterns with clean charts showing severity changes over the past 30 days.</p>
            </div>

            <div className="feature-modern">
              <div className="feature-icon-modern">📝</div>
              <h3>Quick Logging</h3>
              <p>Log symptoms in seconds with an intuitive interface. Rate severity from 1 to 10.</p>
            </div>

            <div className="feature-modern">
              <div className="feature-icon-modern">🔒</div>
              <h3>Private & Secure</h3>
              <p>Your health data is encrypted and accessible only to you. Full privacy guaranteed.</p>
            </div>

            <div className="feature-modern">
              <div className="feature-icon-modern">📱</div>
              <h3>Access Anywhere</h3>
              <p>Use on any device. Your symptoms and history sync automatically across platforms.</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="how-works-modern">
        <div className="container-modern">
          <h2 className="section-heading-modern">How It Works</h2>
          
          <div className="steps-modern">
            <div className="step-modern">
              <div className="step-num">1</div>
              <h3>Create Account</h3>
              <p>Sign up with your email in under a minute.</p>
            </div>

            <div className="step-modern">
              <div className="step-num">2</div>
              <h3>Log Symptoms</h3>
              <p>Record symptoms with description and severity.</p>
            </div>

            <div className="step-modern">
              <div className="step-num">3</div>
              <h3>Track Progress</h3>
              <p>View trends and patterns in your health data.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      {!user && (
        <section className="cta-modern">
          <div className="container-modern">
            <div className="cta-box">
              <h2>Ready to Start Tracking?</h2>
              <p>Take control of your health journey today.</p>
              <Link to="/register" className="btn-modern-primary btn-modern-large">
                Create Free Account
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="footer-modern">
        <div className="container-modern">
          <div className="footer-content-modern">
            <div className="footer-brand-modern">
              <div className="logo-footer">
                <span className="logo-modern">🏥</span>
                <h3>HealthTrack</h3>
              </div>
              <p>Your personal health tracking companion</p>
            </div>
            <div className="footer-copy">
              <p>&copy; 2026 HealthTrack. All rights reserved.</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
