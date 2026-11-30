// .daftaracara — tampilkan seluruh acara terdaftar.
const manager = require('../../lib/eventManager')
const R = require('../../lib/eventRenderer')

module.exports = {
  name: 'daftaracara',
  command: ['daftaracara'],
  category: 'acara',
  emoji: '📆',
  desc: 'Daftar semua acara beserta jadwal berikutnya',
  usage: '',
  run: async ({ sock, from, msg, prefix }) => {
    const events = manager.list()
    await R.sendCard(sock, from, R.listCard(events), R.listText(events, Date.now(), prefix), { quoted: msg })
  }
}
