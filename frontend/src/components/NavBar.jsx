import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NavBar = () => {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (!user) return null;

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand" onClick={() => navigate(role === 'doctor' ? '/doctor' : '/book')}>
          <span className="brand-icon">+</span>
          <div>
            <span className="brand-title">MediSlot</span>
            <span className="brand-subtitle">Clinic Portal</span>
          </div>
        </div>

        <nav className="nav-links">
          {role === 'patient' && (
            <>
              <NavLink
                to="/book"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                Book Appointment
              </NavLink>
              <NavLink
                to="/my-appointments"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                My Appointments
              </NavLink>
            </>
          )}

          {role === 'doctor' && (
            <NavLink
              to="/doctor"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Doctor Panel
            </NavLink>
          )}
        </nav>

        <div className="nav-user">
          <div className="user-pill">
            <span className="user-name">{user.name}</span>
            <span className={`role-badge role-${role}`}>{role}</span>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>
    </header>
  );
};

export default NavBar;
