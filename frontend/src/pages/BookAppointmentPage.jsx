import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

const getTodayISO = () => {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;
};

const BookAppointmentPage = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('In-person');

  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successData, setSuccessData] = useState(null);

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        setLoadingDoctors(true);
        const res = await apiClient.get('/doctors');
        const list = res.data.doctors || [];
        setDoctors(list);
        const firstAvailable = list.find((doc) => doc.isAvailable);
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
        } else if (list.length > 0) {
          setDoctorId(list[0]._id);
        }
      } catch (err) {
        if (err.response?.status === 401) {
          logout();
          navigate('/');
          return;
        }
        setError('Failed to load doctors. Please refresh the page.');
      } finally {
        setLoadingDoctors(false);
      }
    };

    fetchDoctors();
  }, [logout, navigate]);

  // Calculate payable fee during render (not stored in separate state)
  const selectedDoctor = doctors.find((doc) => doc._id === doctorId) || null;
  const payableFee = selectedDoctor
    ? visitType === 'Video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessData(null);

    if (!selectedDoctor) {
      setError('Please select a doctor.');
      return;
    }

    if (!selectedDoctor.isAvailable) {
      setError('Selected doctor is currently unavailable. Please choose another doctor.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.post('/appointments', {
        doctorId,
        date,
        timeSlot,
        visitType,
      });
      setSuccessData(res.data.appointment);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.response?.data?.message || 'Unable to book appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Book an Appointment</h1>
          <p className="page-subtitle">
            Select an available specialist, choose your preferred slot, and confirm your visit.
          </p>
        </div>
        <Link to="/my-appointments" className="btn btn-outline">
          View My Appointments
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {successData && (
        <div className="alert alert-success">
          <div>
            <strong>Appointment Confirmed!</strong> Reference:{' '}
            <code>{successData.appointmentNo}</code> with {successData.doctorId?.name} on{' '}
            {successData.date} at {successData.timeSlot} (Fee: ₹{successData.fee}).
          </div>
          <Link to="/my-appointments" className="btn btn-primary btn-sm">
            Go to My Appointments
          </Link>
        </div>
      )}

      <div className="booking-grid">
        <form onSubmit={handleSubmit} className="card form-stack">
          <div className="form-group">
            <label htmlFor="doctorId">Select Doctor</label>
            {loadingDoctors ? (
              <div className="loading-inline">Loading doctors...</div>
            ) : (
              <select
                id="doctorId"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                required
              >
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id} disabled={!doc.isAvailable}>
                    {doc.name} — {doc.specialization} (₹{doc.consultationFee}){' '}
                    {!doc.isAvailable ? '[Unavailable]' : ''}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="date">Appointment Date</label>
              <input
                id="date"
                type="date"
                min={getTodayISO()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="visitType">Visit Type</label>
              <select
                id="visitType"
                value={visitType}
                onChange={(e) => setVisitType(e.target.value)}
              >
                <option value="In-person">In-person Consultation</option>
                <option value="Video">Video Consultation (20% Off)</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="timeSlot">Time Slot</label>
            <select
              id="timeSlot"
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              required
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
            <div className="slot-pills">
              {TIME_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  className={`slot-pill ${timeSlot === slot ? 'selected' : ''}`}
                  onClick={() => setTimeSlot(slot)}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={submitting || loadingDoctors || !selectedDoctor?.isAvailable}
          >
            {submitting ? 'Booking Appointment...' : `Confirm Booking (₹${payableFee})`}
          </button>
        </form>

        <aside className="card summary-card">
          <h3>Booking Summary</h3>
          {selectedDoctor ? (
            <div className="summary-body">
              <div className="summary-row">
                <span>Doctor</span>
                <strong>{selectedDoctor.name}</strong>
              </div>
              <div className="summary-row">
                <span>Specialization</span>
                <span>{selectedDoctor.specialization}</span>
              </div>
              <div className="summary-row">
                <span>Availability</span>
                <span
                  className={`status-badge ${
                    selectedDoctor.isAvailable ? 'status-booked' : 'status-cancelled'
                  }`}
                >
                  {selectedDoctor.isAvailable ? 'Available' : 'Unavailable'}
                </span>
              </div>
              <div className="summary-row">
                <span>Date &amp; Time</span>
                <span>
                  {date} at {timeSlot}
                </span>
              </div>
              <div className="summary-row">
                <span>Visit Type</span>
                <span>{visitType}</span>
              </div>
              <hr className="divider" />
              <div className="summary-row">
                <span>Standard Fee</span>
                <span>₹{selectedDoctor.consultationFee}</span>
              </div>
              {visitType === 'Video' && (
                <div className="summary-row discount-row">
                  <span>Video Discount (20%)</span>
                  <span>-₹{selectedDoctor.consultationFee - payableFee}</span>
                </div>
              )}
              <div className="summary-total">
                <span>Payable Fee</span>
                <span className="total-amount">₹{payableFee}</span>
              </div>
            </div>
          ) : (
            <p className="muted-text">Select a doctor to view fee details.</p>
          )}
        </aside>
      </div>
    </div>
  );
};

export default BookAppointmentPage;
