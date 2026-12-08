const { randomInt } = require('node:crypto');

function generateAppointmentNo() {
  return `MS${Date.now()}${randomInt(100000, 1000000)}`;
}

module.exports = generateAppointmentNo;
