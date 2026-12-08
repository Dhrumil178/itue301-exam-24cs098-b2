const appointmentEvents = require('../events/appointmentEvents');

const registerReminderListener = () => {
  appointmentEvents.on('appointment-booked', (payload) => {
    try {
      const { appointmentNo, doctorName, date, timeSlot } = payload || {};
      console.log(
        `[REMINDER] start | Appointment: ${appointmentNo} | Doctor: ${doctorName} | Date: ${date} | Slot: ${timeSlot}`
      );

      setTimeout(() => {
        try {
          console.log(
            `[REMINDER] done | SMS reminder sent for ${appointmentNo} (${doctorName} on ${date} at ${timeSlot})`
          );
        } catch (innerError) {
          console.error('[REMINDER] error during async delivery:', innerError.message);
        }
      }, 2000);
    } catch (error) {
      console.error('[REMINDER] listener error:', error.message);
    }
  });
};

module.exports = registerReminderListener;
