const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const appointmentEvents = require('../events/appointmentEvents');

const ALLOWED_NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

const findAppointmentByIdOrNo = async (idOrNo) => {
  if (mongoose.Types.ObjectId.isValid(idOrNo)) {
    return Appointment.findById(idOrNo);
  }
  return Appointment.findOne({ appointmentNo: idOrNo });
};

// POST /api/v1/appointments
const createAppointment = async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType } = req.body;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found.' });
    }

    if (!doctor.isAvailable) {
      return res.status(400).json({
        message: 'Selected doctor is currently unavailable for appointments.',
      });
    }

    // Check slot clash for active (non-cancelled) appointments
    const existingSlot = await Appointment.findOne({
      doctorId,
      date,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existingSlot) {
      return res.status(409).json({
        message: 'This time slot is already booked for the selected doctor.',
      });
    }

    // Calculate fee on the backend; ignore any fee submitted by the client
    const calculatedFee =
      visitType === 'Video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const randomDigits = Math.floor(100 + Math.random() * 900);
    const appointmentNo = `MS${Date.now()}${randomDigits}`;

    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user._id,
      doctorId: doctor._id,
      date,
      timeSlot,
      visitType,
      fee: calculatedFee,
      status: 'booked',
    });

    await appointment.populate('doctorId', 'name specialization consultationFee');

    // Emit background reminder event without blocking the HTTP response
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      message: 'Appointment booked successfully.',
      appointment,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/appointments/my
const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user._id })
      .populate('doctorId', 'name specialization consultationFee')
      .sort({ date: -1, createdAt: -1 });

    return res.status(200).json({ appointments });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/appointments (for Doctor Panel)
const getAllAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find()
      .populate('doctorId', 'name specialization consultationFee')
      .populate('patientId', 'name email phone')
      .sort({ date: -1, timeSlot: 1 });

    return res.status(200).json({ appointments });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/v1/appointments/:id/cancel
const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await findAppointmentByIdOrNo(req.params.id);

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found.' });
    }

    if (
      appointment.patientId.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({
        message: 'Forbidden. You can only cancel your own appointments.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        message: 'Only booked appointments can be cancelled.',
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization consultationFee');

    return res.status(200).json({
      message: 'Appointment cancelled successfully.',
      appointment,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/v1/appointments/:id/status
const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ message: 'Target status is required.' });
    }

    const appointment = await findAppointmentByIdOrNo(req.params.id);
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found.' });
    }

    const expectedNextStatus = ALLOWED_NEXT_STATUS[appointment.status];
    if (!expectedNextStatus || expectedNextStatus !== status) {
      return res.status(400).json({
        message: `Invalid status transition from '${appointment.status}' to '${status}'.`,
      });
    }

    appointment.status = status;
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization consultationFee');
    await appointment.populate('patientId', 'name email phone');

    return res.status(200).json({
      message: 'Appointment status updated successfully.',
      appointment,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createAppointment,
  getMyAppointments,
  getAllAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
