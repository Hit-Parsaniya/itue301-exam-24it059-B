const assert = require('node:assert/strict');
const test = require('node:test');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const doctorCache = require('../config/doctorCache');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const errorHandler = require('../middleware/errorHandler');
const validateAppointment = require('../middleware/validateAppointment');
const authController = require('../controllers/authController');

test('only User, Doctor and Appointment Mongoose models are registered', () => {
  assert.deepEqual(mongoose.modelNames().sort(), [
    'Appointment',
    'Doctor',
    'User',
  ]);
});

test('password save hook hashes password before persistence', async () => {
  const user = new User({
    name: 'Test Patient',
    email: 'PATIENT@EXAMPLE.COM',
    password: 'plain-secret',
    phone: '1234567890',
  });
  const saveHooks = User.schema.s.hooks._pres.get('save') || [];
  const hashPasswordHook = saveHooks.find(
    (hook) => hook.fn.name === 'hashPassword',
  );

  assert.ok(hashPasswordHook);
  await hashPasswordHook.fn.call(user);
  assert.notEqual(user.password, 'plain-secret');
  assert.equal(await bcrypt.compare('plain-secret', user.password), true);
  assert.equal(user.email, 'patient@example.com');
  assert.equal(User.schema.path('password').options.select, false);
});

test('registration forces patient role and authentication issues safe one-hour JWTs', async () => {
  const previousSecret = process.env.JWT_SECRET;
  const originalCreate = User.create;
  const originalFindOne = User.findOne;
  process.env.JWT_SECRET = 'auth-controller-test-secret';
  const userId = '64b000000000000000000001';
  const createdAt = new Date();
  const persisted = {};
  const user = {
    _id: { toString: () => userId },
    name: 'Test Patient',
    email: 'patient@example.test',
    phone: '1234567890',
    role: 'patient',
    createdAt,
    updatedAt: createdAt,
  };
  const send = async (handler, body) => {
    let statusCode = 200;
    let payload;
    const response = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(value) {
        payload = value;
        return this;
      },
    };
    await handler({ body }, response, (error) => {
      throw error;
    });
    return { statusCode, payload };
  };

  try {
    User.create = async (data) => {
      Object.assign(persisted, data);
      return user;
    };
    const registration = await send(authController.register, {
      name: user.name,
      email: user.email,
      password: 'patient-secret',
      phone: user.phone,
      role: 'admin',
    });
    const registrationClaims = jwt.verify(
      registration.payload.data.token,
      process.env.JWT_SECRET,
    );

    assert.equal(registration.statusCode, 201);
    assert.equal(persisted.role, 'patient');
    assert.equal(registration.payload.data.user.role, 'patient');
    assert.equal('password' in registration.payload.data.user, false);
    assert.equal(registrationClaims.exp - registrationClaims.iat, 3600);

    const doctorPasswordHash = await bcrypt.hash('doctor-secret', 4);
    User.findOne = () => ({
      select: async () => ({
        ...user,
        role: 'doctor',
        password: doctorPasswordHash,
      }),
    });
    const login = await send(authController.login, {
      email: user.email,
      password: 'doctor-secret',
    });
    const loginClaims = jwt.verify(
      login.payload.data.token,
      process.env.JWT_SECRET,
    );

    assert.equal(login.statusCode, 200);
    assert.equal(login.payload.data.user.role, 'doctor');
    assert.equal('password' in login.payload.data.user, false);
    assert.equal(loginClaims.exp - loginClaims.iat, 3600);
  } finally {
    User.create = originalCreate;
    User.findOne = originalFindOne;
    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  }
});

test('Mongoose schemas reject invalid user, doctor and appointment fields', async () => {
  const invalidUser = new User({
    name: '',
    email: 'not-an-email',
    password: 'secret',
    phone: '123',
  });
  const invalidDoctor = new Doctor({
    name: 'Test Doctor',
    specialization: 'General Medicine',
    consultationFee: 99,
  });
  const invalidAppointment = new Appointment({
    appointmentNo: 'MS-TEST',
    date: new Date(),
    timeSlot: '13:00',
    visitType: 'in-person',
    fee: 100,
  });

  await assert.rejects(invalidUser.validate(), { name: 'ValidationError' });
  await assert.rejects(invalidDoctor.validate(), { name: 'ValidationError' });
  await assert.rejects(invalidAppointment.validate(), {
    name: 'ValidationError',
  });
});

test('appointment schema declares doctor-slot and patient-date indexes', () => {
  const indexes = Appointment.schema.indexes();
  const doctorSlotIndex = indexes.find(([keys]) =>
    Object.hasOwn(keys, 'doctorId'),
  );
  const patientDateIndex = indexes.find(([keys]) =>
    Object.hasOwn(keys, 'patientId'),
  );

  assert.deepEqual(doctorSlotIndex[0], {
    doctorId: 1,
    date: 1,
    timeSlot: 1,
  });
  assert.equal(doctorSlotIndex[1].unique, true);
  assert.deepEqual(patientDateIndex[0], { patientId: 1, date: -1 });
});

test('appointment validation normalizes future dates to UTC midnight', async () => {
  const futureDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const request = {
    body: {
      doctorId: '64b000000000000000000001',
      date: futureDate,
      timeSlot: '09:30',
      visitType: 'video',
    },
  };
  let validationError;

  validateAppointment(request, {}, (error) => {
    validationError = error;
  });

  assert.equal(validationError, undefined);
  assert.equal(request.appointmentInput.date.toISOString(), `${futureDate}T00:00:00.000Z`);

  const invalidRequest = {
    body: {
      doctorId: '64b000000000000000000001',
      date: 'not-a-date',
      timeSlot: '09:30',
      visitType: 'video',
    },
  };
  validateAppointment(invalidRequest, {}, (error) => {
    validationError = error;
  });
  assert.equal(validationError.status, 400);
});

test('JWT guard attaches id and role and rejects invalid credentials', () => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'core-test-secret';
  const token = jwt.sign(
    { id: '64b000000000000000000001', role: 'patient' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' },
  );
  const request = {
    get: () => `Bearer ${token}`,
  };
  let guardError;

  authGuard(request, {}, (error) => {
    guardError = error;
  });

  assert.equal(guardError, undefined);
  assert.deepEqual(request.user, {
    id: '64b000000000000000000001',
    role: 'patient',
  });

  authGuard({ get: () => 'Bearer invalid' }, {}, (error) => {
    guardError = error;
  });
  assert.equal(guardError.status, 401);

  if (previousSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = previousSecret;
  }
});

test('authorize rejects disallowed roles and allows an allowed role', () => {
  let result;
  const next = (error) => {
    result = error;
  };

  authorize('doctor')({ user: { role: 'patient' } }, {}, next);
  assert.equal(result.status, 403);

  result = undefined;
  authorize('doctor')({ user: { role: 'doctor' } }, {}, next);
  assert.equal(result, undefined);
});

test('duplicate-key errors return a structured HTTP 409', () => {
  let statusCode;
  let payload;
  const response = {
    headersSent: false,
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      payload = body;
      return this;
    },
  };

  errorHandler({ code: 11000 }, {}, response, (error) => {
    throw error;
  });

  assert.equal(statusCode, 409);
  assert.deepEqual(payload, {
    success: false,
    error: { message: 'A record with that value already exists' },
  });
});

test('doctor cache uses a 60-second default TTL', () => {
  assert.equal(doctorCache.options.stdTTL, 60);
});
