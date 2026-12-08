const appointmentEvents = require('../events/appointmentEvents');

let registered = false;

function registerReminderListener() {
  if (registered) {
    return;
  }

  appointmentEvents.on('appointment-booked', async (appointment) => {
    try {
      const { appointmentNo, doctorName, date, timeSlot } = appointment;
      const appointmentDate =
        date instanceof Date ? date.toISOString() : String(date);

      console.log(
        `[REMINDER] start ${new Date().toISOString()} appointmentNo=${appointmentNo} doctor=${doctorName} date=${appointmentDate} timeSlot=${timeSlot}`,
      );

      await new Promise((resolve) => setTimeout(resolve, 2000));

      console.log(
        `[REMINDER] done ${new Date().toISOString()} appointmentNo=${appointmentNo}`,
      );
    } catch (error) {
      console.error('[REMINDER] failed to process appointment reminder:', error);
    }
  });

  registered = true;
}

module.exports = registerReminderListener;
