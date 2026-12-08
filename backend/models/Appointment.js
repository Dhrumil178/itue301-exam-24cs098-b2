const mongoose = require('mongoose');

const ALLOWED_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Patient ID is required'],
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: [true, 'Doctor ID is required'],
    },
    date: {
      type: String,
      required: [true, 'Appointment date is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'],
    },
    timeSlot: {
      type: String,
      required: [true, 'Time slot is required'],
      enum: {
        values: ALLOWED_TIME_SLOTS,
        message: 'Invalid time slot selected',
      },
    },
    visitType: {
      type: String,
      required: [true, 'Visit type is required'],
      enum: {
        values: ['In-person', 'Video'],
        message: 'Visit type must be In-person or Video',
      },
    },
    fee: {
      type: Number,
      required: [true, 'Fee is required'],
    },
    status: {
      type: String,
      enum: ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'],
      default: 'booked',
    },
  },
  {
    timestamps: true,
  }
);

appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 });
appointmentSchema.index({ patientId: 1, date: -1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
