const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];
const VISIT_TYPES = ['in-person', 'video'];
const DATE_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2}))?$/;

function createValidationError(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function normalizeAppointmentDate(value) {
  if (typeof value !== 'string') {
    throw createValidationError('Date must be an ISO date or timestamp');
  }

  const match = DATE_PATTERN.exec(value);
  if (!match) {
    throw createValidationError('Date must be an ISO date or timestamp');
  }

  const dayStart = new Date(`${match[1]}-${match[2]}-${match[3]}T00:00:00.000Z`);
  if (
    Number.isNaN(dayStart.getTime()) ||
    dayStart.toISOString().slice(0, 10) !== `${match[1]}-${match[2]}-${match[3]}`
  ) {
    throw createValidationError('Date is invalid');
  }

  const parsedDate = new Date(value);
  if (Number.isNaN(parsedDate.getTime())) {
    throw createValidationError('Date is invalid');
  }

  const normalizedDate = new Date(
    Date.UTC(
      parsedDate.getUTCFullYear(),
      parsedDate.getUTCMonth(),
      parsedDate.getUTCDate(),
    ),
  );
  const todayUtc = new Date();
  todayUtc.setUTCHours(0, 0, 0, 0);

  if (normalizedDate < todayUtc) {
    throw createValidationError('Appointment date cannot be in the past');
  }

  return normalizedDate;
}

function validateAppointment(req, res, next) {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw createValidationError('Request body must be a JSON object');
    }

    if (
      typeof body.doctorId !== 'string' ||
      !/^[a-f\d]{24}$/i.test(body.doctorId)
    ) {
      throw createValidationError('doctorId must be a valid MongoDB ObjectId');
    }

    const appointmentDate = normalizeAppointmentDate(body.date);

    if (!TIME_SLOTS.includes(body.timeSlot)) {
      throw createValidationError('timeSlot is not an allowed appointment slot');
    }

    if (!VISIT_TYPES.includes(body.visitType)) {
      throw createValidationError('visitType must be in-person or video');
    }

    req.appointmentInput = {
      doctorId: body.doctorId,
      date: appointmentDate,
      timeSlot: body.timeSlot,
      visitType: body.visitType,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = validateAppointment;
