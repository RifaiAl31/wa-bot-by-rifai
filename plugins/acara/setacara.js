// .setacara — buka formulir Rich HTML pembuatan acara mingguan.
const wizard = require('../../lib/eventWizard')

module.exports = {
  name: 'setacara',
  command: ['setacara'],
  category: 'acara',
  emoji: '📅',
  desc: 'Buat acara mingguan + pengumuman otomatis (formulir Rich HTML)',
  usage: '',
  run: async (ctx) => {
    await wizard.startCreate(ctx)
  }
}
