import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';

const MyAppointmentsPage = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');
  const [visitTypeFilter, setVisitTypeFilter] = useState('all');

  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await apiClient.get('/appointments/my');
        setAppointments(res.data.appointments || []);
      } catch (err) {
        if (err.response?.status === 401) {
          logout();
          navigate('/');
          return;
        }
        setError(err.response?.data?.message || 'Failed to load appointments.');
      } finally {
        setLoading(false);
      }
    };

    fetchAppointments();
  }, [logout, navigate]);

  const handleCancel = async (appointmentNo) => {
    setError('');
    setActionMessage('');
    try {
      const res = await apiClient.patch(`/appointments/${appointmentNo}/cancel`);
      const updated = res.data.appointment;
      setAppointments((prev) =>
        prev.map((item) => (item.appointmentNo === appointmentNo ? updated : item))
      );
      setActionMessage(`Appointment ${appointmentNo} has been cancelled.`);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.response?.data?.message || 'Failed to cancel appointment.');
    }
  };

  // Combined client-side filtering
  const filteredAppointments = appointments.filter((appt) => {
    const matchesStatus = statusFilter === 'all' || appt.status === statusFilter;
    const matchesVisitType = visitTypeFilter === 'all' || appt.visitType === visitTypeFilter;
    return matchesStatus && matchesVisitType;
  });

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>My Appointments</h1>
          <p className="page-subtitle">
            Track your upcoming and past clinic or video consultations.
          </p>
        </div>
        <Link to="/book" className="btn btn-primary">
          + Book New Appointment
        </Link>
      </div>

      <div className="filter-bar card">
        <div className="filter-group">
          <label htmlFor="statusFilter">Filter by Status</label>
          <select
            id="statusFilter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="booked">Booked</option>
            <option value="checked-in">Checked-in</option>
            <option value="in-consultation">In-consultation</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="visitTypeFilter">Filter by Visit Type</label>
          <select
            id="visitTypeFilter"
            value={visitTypeFilter}
            onChange={(e) => setVisitTypeFilter(e.target.value)}
          >
            <option value="all">All Visit Types</option>
            <option value="In-person">In-person</option>
            <option value="Video">Video</option>
          </select>
        </div>

        <div className="filter-summary">
          Showing <strong>{filteredAppointments.length}</strong> of{' '}
          <strong>{appointments.length}</strong> appointments
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {actionMessage && <div className="alert alert-success">{actionMessage}</div>}

      {loading ? (
        <div className="loading-state">
          <div className="spinner" />
          <p>Loading your appointments...</p>
        </div>
      ) : filteredAppointments.length === 0 ? (
        <div className="empty-state card">
          <h3>No appointments found</h3>
          <p>
            {appointments.length === 0
              ? 'You have not booked any appointments yet.'
              : 'Try adjusting your status or visit-type filters.'}
          </p>
          {appointments.length === 0 && (
            <Link to="/book" className="btn btn-primary">
              Book Your First Appointment
            </Link>
          )}
        </div>
      ) : (
        <div className="appointments-grid">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorId?.name || 'Doctor'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default MyAppointmentsPage;
