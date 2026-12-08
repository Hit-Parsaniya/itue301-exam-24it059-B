const path = require('path');
const mongoose = require('mongoose');

require('dotenv').config({
  path: path.resolve(__dirname, '../.env'),
  quiet: true,
});

async function connectDB() {
  const { MONGO_URI } = process.env;

  if (!MONGO_URI) {
    const error = new Error('MONGO_URI is not configured in backend/.env');
    console.error(`MongoDB connection failed: ${error.message}`);
    throw error;
  }

  try {
    await mongoose.connect(MONGO_URI);
    console.log('MongoDB Atlas connected successfully');
  } catch (error) {
    console.error('MongoDB Atlas connection failed:', error.message);
    throw error;
  }
}

module.exports = connectDB;
