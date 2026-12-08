const cors = require('cors');
const express = require('express');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const errorHandler = require('./middleware/errorHandler');
const requestLogger = require('./middleware/requestLogger');
const registerReminderListener = require('./listeners/reminderListener');

const app = express();
const port = Number(process.env.PORT) || 5000;

app.use(requestLogger);
app.use(cors({ exposedHeaders: ['X-Cache'] }));
app.use(express.json());

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/doctors', doctorRoutes);
app.use('/api/v1/appointments', appointmentRoutes);

app.get('/api/v1/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use((req, res, next) => {
  const error = new Error('Route not found');
  error.status = 404;
  next(error);
});

app.use(errorHandler);

async function startServer() {
  try {
    await connectDB();
    registerReminderListener();
    app.listen(port, () => {
      console.log(`MediSlot API listening on port ${port}`);
    });
  } catch (error) {
    console.error(`MediSlot API startup failed: ${error.message}`);
    process.exitCode = 1;
  }
}

startServer();
