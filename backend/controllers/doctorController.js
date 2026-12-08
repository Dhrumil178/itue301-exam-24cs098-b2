const Doctor = require('../models/Doctor');
const { doctorCache, DOCTORS_CACHE_KEY } = require('../utils/cache');

// GET /api/v1/doctors
const getDoctors = async (req, res, next) => {
  try {
    const cachedDoctors = doctorCache.get(DOCTORS_CACHE_KEY);

    if (cachedDoctors) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({ doctors: cachedDoctors });
    }

    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    doctorCache.set(DOCTORS_CACHE_KEY, doctors);

    res.set('X-Cache', 'MISS');
    return res.status(200).json({ doctors });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/v1/doctors/:id
const updateDoctor = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isAvailable, consultationFee } = req.body;

    const updateFields = {};
    if (typeof isAvailable === 'boolean') {
      updateFields.isAvailable = isAvailable;
    }
    if (consultationFee !== undefined) {
      updateFields.consultationFee = consultationFee;
    }

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({
        message: 'Provide isAvailable or consultationFee to update.',
      });
    }

    const doctor = await Doctor.findByIdAndUpdate(id, updateFields, {
      new: true,
      runValidators: true,
    });

    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found.' });
    }

    // Invalidate doctors cache when availability or details change
    doctorCache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      message: 'Doctor updated successfully.',
      doctor,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDoctors,
  updateDoctor,
};
