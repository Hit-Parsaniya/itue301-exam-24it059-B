const mongoose = require('mongoose');

const connectDB = require('../config/db');
const Doctor = require('../models/Doctor');

const doctors = [
  {
    name: 'Dr. Rahul Sharma',
    specialization: 'Cardiologist',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Patel',
    specialization: 'Dermatologist',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Amit Shah',
    specialization: 'Neurologist',
    consultationFee: 1000,
    isAvailable: false,
  },
];

async function seedDoctors() {
  try {
    await connectDB();

    const result = await Doctor.bulkWrite(
      doctors.map((doctor) => ({
        updateOne: {
          filter: { name: doctor.name },
          update: { $set: doctor },
          upsert: true,
        },
      })),
    );

    console.log(
      `Doctor seed complete: ${doctors.length} doctors processed, ${result.upsertedCount} inserted`,
    );
  } catch (error) {
    console.error('Doctor seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDoctors();
