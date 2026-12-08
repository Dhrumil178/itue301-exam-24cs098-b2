import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

const formatDateDDMMYYYY = (isoDate) => {
  if (!isoDate || !isoDate.includes('-')) return isoDate;
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
};

const DoctorPanel = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const fetchPanelData = async () => {
      try {
        setLoading(true);
        setError('');
        const [doctorsRes, appointmentsRes] = await Promise.all([
          apiClient.get('/doctors'),
          apiClient.get('/appointments'),
        ]);
        setDoctors(doctorsRes.data.doctors || []);
        setAppointments(appointmentsRes.data.appointments || []);
      } catch (err) {
        if (err.response?.status === 401) {
          logout();
          navigate('/');
          return;
        }
        setError(err.response?.data?.message || 'Failed to load Doctor Panel data.');
      } finally {
        setLoading(false);
      }
    };

    fetchPanelData();
  }, [logout, navigate]);

  const handleToggleAvailability = async (doctor) => {
    setError('');
    setNotice('');
    try {
      const res = await apiClient.patch(`/doctors/${doctor._id}`, {
        isAvailable: !doctor.isAvailable,
      });
      const updatedDoctor = res.data.doctor;
      setDoctors((prev) => prev.map((d) => (d._id === doctor._id ? updatedDoctor : d)));
      setNotice(
        `${updatedDoctor.name} is now marked as ${
          updatedDoctor.isAvailable ? 'Available' : 'Unavailable'
        } (cache invalidated).`
      );
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.response?.data?.message || 'Failed to update doctor availability.');
    }
  };

  const handleAdvanceStatus = async (appointment) => {
    const nextStatus = NEXT_STATUS[appointment.status];
    if (!nextStatus) return;

    setError('');
    setNotice('');
    try {
      const res = await apiClient.patch(`/appointments/${appointment._id}/status`, {
        status: nextStatus,
      });
      const updated = res.data.appointment;
      setAppointments((prev) => prev.map((a) => (a._id === appointment._id ? updated : a)));
      setNotice(`Appointment ${updated.appointmentNo} moved to '${updated.status}'.`);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.response?.data?.message || 'Failed to update appointment status.');
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="loading-state">
          <div className="spinner" />
          <p>Loading Doctor Panel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Doctor &amp; Clinic Panel</h1>
          <p className="page-subtitle">
            Manage doctor availability and advance patient consultation statuses.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}

      <section className="panel-section">
        <h2 className="section-title">Doctor Availability Controls</h2>
        <div className="doctors-grid">
          {doctors.map((doc) => (
            <div key={doc._id} className="card doctor-admin-card">
              <div className="doctor-admin-info">
                <h3>{doc.name}</h3>
                <p className="muted-text">
                  {doc.specialization} • ₹{doc.consultationFee}
                </p>
              </div>
              <div className="doctor-admin-actions">
                <span
                  className={`status-badge ${
                    doc.isAvailable ? 'status-booked' : 'status-cancelled'
                  }`}
                >
                  {doc.isAvailable ? 'Available' : 'Unavailable'}
                </span>
                <button
                  type="button"
                  className={`btn btn-sm ${doc.isAvailable ? 'btn-outline' : 'btn-primary'}`}
                  onClick={() => handleToggleAvailability(doc)}
                >
                  {doc.isAvailable ? 'Set Unavailable' : 'Set Available'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel-section">
        <h2 className="section-title">Appointment Queue ({appointments.length})</h2>
        {appointments.length === 0 ? (
          <div className="card empty-state">
            <p>No appointments scheduled yet.</p>
          </div>
        ) : (
          <div className="card table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Appt No</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Date &amp; Slot</th>
                  <th>Type</th>
                  <th>Fee</th>
                  <th>Status</th>
                  <th>Workflow Action</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((appt) => {
                  const nextStatus = NEXT_STATUS[appt.status];
                  return (
                    <tr key={appt._id}>
                      <td>
                        <code>{appt.appointmentNo}</code>
                      </td>
                      <td>
                        <div>{appt.patientId?.name || 'Patient'}</div>
                        <small className="muted-text">{appt.patientId?.phone}</small>
                      </td>
                      <td>{appt.doctorId?.name || 'Doctor'}</td>
                      <td>
                        {formatDateDDMMYYYY(appt.date)} • {appt.timeSlot}
                      </td>
                      <td>
                        {appt.visitType === 'Video' ? (
                          <span className="tag-video">VIDEO</span>
                        ) : (
                          'In-person'
                        )}
                      </td>
                      <td>₹{appt.fee}</td>
                      <td>
                        <span className={`status-badge status-${appt.status}`}>{appt.status}</span>
                      </td>
                      <td>
                        {nextStatus ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleAdvanceStatus(appt)}
                          >
                            Mark {nextStatus}
                          </button>
                        ) : (
                          <span className="muted-text">No further action</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default DoctorPanel;
