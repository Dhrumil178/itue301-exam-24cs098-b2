import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

const LoginPage = () => {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (token) {
      navigate(role === 'doctor' ? '/doctor' : '/book', { replace: true });
    }
  }, [token, role, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (mode === 'login') {
        const res = await apiClient.post('/auth/login', { email, password });
        login(res.data.user, res.data.token);
        navigate(res.data.user.role === 'doctor' ? '/doctor' : '/book');
      } else {
        const res = await apiClient.post('/auth/register', {
          name,
          email,
          password,
          phone,
        });
        setSuccess('Account created! Redirecting...');
        login(res.data.user, res.data.token);
        navigate('/book');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail, demoPassword) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="auth-layout">
      <div className="auth-hero">
        <div className="hero-badge">CHARUSAT Clinic Healthcare</div>
        <h1>
          <span className="brand-icon-lg">+</span> MediSlot
        </h1>
        <p className="hero-subtitle">
          Smart Clinic Appointment Booking &amp; Doctor Queue Management System.
        </p>
        <ul className="hero-features">
          <li>Real-time doctor availability &amp; slot conflict prevention</li>
          <li>In-person &amp; Video consultations (20% Video discount)</li>
          <li>Instant booking confirmation with automated reminders</li>
          <li>Role-based Patient &amp; Doctor clinical dashboards</li>
        </ul>

        <div className="demo-box">
          <p className="demo-title">Quick Demo Credentials</p>
          <div className="demo-actions">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => fillDemo('patient@medislot.com', 'password123')}
            >
              Use Patient Demo
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => fillDemo('doctor@medislot.com', 'password123')}
            >
              Use Doctor Demo
            </button>
          </div>
        </div>
      </div>

      <div className="auth-card">
        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
              setSuccess('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
              setSuccess('');
            }}
          >
            Patient Register
          </button>
        </div>

        <h2>{mode === 'login' ? 'Welcome back' : 'Create Patient Account'}</h2>
        <p className="auth-desc">
          {mode === 'login'
            ? 'Sign in with your MediSlot credentials to manage appointments.'
            : 'Register as a new patient to book clinic or video consultations.'}
        </p>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit} className="form-stack">
          {mode === 'register' && (
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aarav Patel"
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              required
            />
          </div>

          {mode === 'register' && (
            <div className="form-group">
              <label htmlFor="phone">Phone Number (10 digits)</label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                pattern="\d{10}"
                title="Enter a valid 10-digit phone number"
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              minLength={6}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In to MediSlot'
              : 'Register & Continue'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
