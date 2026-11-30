// Hook wizard acara: menangani jawaban formulir sebelum router perintah.
// Return false untuk pesan di luar sesi supaya perintah lain tetap berjalan.
const wizard = require('../../lib/eventWizard')

module.exports = {
  name: 'event-wizard',
  hook: true,
  passive: async ({ sock, msg, from, sender, body, prefix }) => {
    try {
      return await wizard.handle({ sock, msg, from, sender, body, prefix })
    } catch (err) {
      console.log('[EVENTS] wizard error:', err.message)
      return false
    }
  }
}
