const Doctor = require('../models/Doctor');
const doctorCache = require('../config/doctorCache');

const DOCTORS_CACHE_KEY = 'doctors:all';

function createHttpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function isObjectId(value) {
  return typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
}

function toPublicDoctor(doctor) {
  return {
    id: doctor._id.toString(),
    name: doctor.name,
    specialization: doctor.specialization,
    consultationFee: doctor.consultationFee,
    isAvailable: doctor.isAvailable,
  };
}

async function getDoctors(req, res, next) {
  try {
    const cachedDoctors = doctorCache.get(DOCTORS_CACHE_KEY);
    if (cachedDoctors !== undefined) {
      res.set('X-Cache', 'HIT');
      return res.json({
        success: true,
        data: { doctors: cachedDoctors },
      });
    }

    res.set('X-Cache', 'MISS');
    const doctors = await Doctor.find()
      .select('_id name specialization consultationFee isAvailable')
      .sort({ name: 1 });
    const publicDoctors = doctors.map(toPublicDoctor);
    doctorCache.set(DOCTORS_CACHE_KEY, publicDoctors);

    return res.json({
      success: true,
      data: { doctors: publicDoctors },
    });
  } catch (error) {
    return next(error);
  }
}

async function updateAvailability(req, res, next) {
  try {
    if (!isObjectId(req.params.id)) {
      throw createHttpError(400, 'Doctor id must be a valid MongoDB ObjectId');
    }

    const body = req.body;
    if (
      !body ||
      typeof body !== 'object' ||
      Array.isArray(body) ||
      Object.keys(body).length !== 1 ||
      typeof body.isAvailable !== 'boolean'
    ) {
      throw createHttpError(400, 'Provide only a boolean isAvailable value');
    }

    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      throw createHttpError(404, 'Doctor not found');
    }

    if (!doctor.userId || doctor.userId.toString() !== req.user.id) {
      throw createHttpError(403, 'You can only update your own doctor profile');
    }

    doctor.isAvailable = body.isAvailable;
    await doctor.save();
    doctorCache.del(DOCTORS_CACHE_KEY);

    return res.json({
      success: true,
      data: { doctor: toPublicDoctor(doctor) },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getDoctors, updateAvailability };
