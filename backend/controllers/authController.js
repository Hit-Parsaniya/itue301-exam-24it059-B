const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

function createHttpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function getJwtSecret() {
  if (!process.env.JWT_SECRET) {
    throw createHttpError(500, 'JWT_SECRET is not configured');
  }

  return process.env.JWT_SECRET;
}

function createToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    getJwtSecret(),
    { expiresIn: '1h' },
  );
}

function toSafeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function register(req, res, next) {
  try {
    const { name, email, password, phone } = req.body || {};

    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof email !== 'string' ||
      !isValidEmail(email.trim()) ||
      typeof password !== 'string' ||
      !password ||
      typeof phone !== 'string' ||
      !/^\d{10}$/.test(phone)
    ) {
      throw createHttpError(
        400,
        'Provide a name, valid email, password, and 10-digit phone number',
      );
    }

    getJwtSecret();
    const user = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      phone,
      role: 'patient',
    });

    return res.status(201).json({
      success: true,
      data: {
        user: toSafeUser(user),
        token: createToken(user),
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== 'string' ||
      !isValidEmail(email.trim()) ||
      typeof password !== 'string' ||
      !password
    ) {
      throw createHttpError(400, 'Provide a valid email and password');
    }

    getJwtSecret();
    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select('+password');

    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw createHttpError(401, 'Invalid email or password');
    }

    return res.status(200).json({
      success: true,
      data: {
        user: toSafeUser(user),
        token: createToken(user),
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { register, login };
