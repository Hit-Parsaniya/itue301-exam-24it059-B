const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const appointmentEvents = require('../events/appointmentEvents');
const generateAppointmentNo = require('../utils/generateAppointmentNo');

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

function createHttpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function isObjectId(value) {
  return typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
}

function assertAppointmentId(id) {
  if (!isObjectId(id)) {
    throw createHttpError(400, 'Appointment id must be a valid MongoDB ObjectId');
  }
}

function assertPatientOwnsAppointment(appointment, patientId) {
  if (appointment.patientId.toString() !== patientId) {
    throw createHttpError(403, 'You can only access your own appointments');
  }
}

async function createAppointment(req, res, next) {
  try {
    const { doctorId, date, timeSlot, visitType } = req.appointmentInput;
    const doctor = await Doctor.findById(doctorId);

    if (!doctor) {
      throw createHttpError(404, 'Doctor not found');
    }

    if (!doctor.isAvailable) {
      throw createHttpError(409, 'Doctor is not currently available');
    }

    const existingAppointment = await Appointment.findOne({
      doctorId,
      date,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existingAppointment) {
      throw createHttpError(409, 'This appointment slot is already booked');
    }

    const fee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointment = await Appointment.create({
      appointmentNo: generateAppointmentNo(),
      patientId: req.user.id,
      doctorId,
      date,
      timeSlot,
      visitType,
      fee,
    });

    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      data: { appointment },
    });
  } catch (error) {
    return next(error);
  }
}

async function getMyAppointments(req, res, next) {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1 })
      .populate('doctorId', 'name specialization');

    return res.json({
      success: true,
      data: { appointments },
    });
  } catch (error) {
    return next(error);
  }
}

async function getDoctorAppointments(req, res, next) {
  try {
    const doctor = await Doctor.findOne({ userId: req.user.id }).select(
      '_id name specialization consultationFee isAvailable',
    );

    if (!doctor) {
      throw createHttpError(403, 'Your account is not linked to a doctor profile');
    }

    const appointments = await Appointment.find({ doctorId: doctor._id })
      .sort({ date: 1, timeSlot: 1 })
      .populate('patientId', 'name');

    return res.json({
      success: true,
      data: {
        doctor: {
          id: doctor._id.toString(),
          name: doctor.name,
          specialization: doctor.specialization,
          consultationFee: doctor.consultationFee,
          isAvailable: doctor.isAvailable,
        },
        appointments,
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function cancelAppointment(req, res, next) {
  try {
    assertAppointmentId(req.params.id);

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      throw createHttpError(404, 'Appointment not found');
    }

    assertPatientOwnsAppointment(appointment, req.user.id);
    if (appointment.status !== 'booked') {
      throw createHttpError(400, 'Only booked appointments can be cancelled');
    }

    const cancelledAppointment = await Appointment.findOneAndUpdate(
      {
        _id: req.params.id,
        patientId: req.user.id,
        status: 'booked',
      },
      { $set: { status: 'cancelled' } },
      { new: true, runValidators: true },
    );

    if (!cancelledAppointment) {
      const currentAppointment = await Appointment.findById(req.params.id);
      if (!currentAppointment) {
        throw createHttpError(404, 'Appointment not found');
      }

      assertPatientOwnsAppointment(currentAppointment, req.user.id);
      throw createHttpError(400, 'Only booked appointments can be cancelled');
    }

    return res.json({
      success: true,
      data: { appointment: cancelledAppointment },
    });
  } catch (error) {
    return next(error);
  }
}

async function updateAppointmentStatus(req, res, next) {
  try {
    assertAppointmentId(req.params.id);

    const nextStatus = req.body && req.body.status;
    if (typeof nextStatus !== 'string') {
      throw createHttpError(400, 'Provide the next appointment status');
    }

    const doctor = await Doctor.findOne({ userId: req.user.id }).select('_id');
    if (!doctor) {
      throw createHttpError(403, 'Your account is not linked to a doctor profile');
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      throw createHttpError(404, 'Appointment not found');
    }

    if (appointment.doctorId.toString() !== doctor._id.toString()) {
      throw createHttpError(403, 'You can only update appointments assigned to you');
    }

    if (NEXT_STATUS[appointment.status] !== nextStatus) {
      throw createHttpError(400, 'Appointment status must move forward one step');
    }

    const updatedAppointment = await Appointment.findOneAndUpdate(
      {
        _id: req.params.id,
        doctorId: doctor._id,
        status: appointment.status,
      },
      { $set: { status: nextStatus } },
      { new: true, runValidators: true },
    );

    if (!updatedAppointment) {
      throw createHttpError(400, 'Appointment status changed; reload and try again');
    }

    return res.json({
      success: true,
      data: { appointment: updatedAppointment },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createAppointment,
  getMyAppointments,
  getDoctorAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
