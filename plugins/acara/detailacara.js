// .detailacara ID — tampilkan seluruh konfigurasi acara.
const storage = require('../../lib/eventStorage')
const V = require('../../lib/eventValidator')
const R = require('../../lib/eventRenderer')

module.exports = {
  name: 'detailacara',
  command: ['detailacara'],
  category: 'acara',
  emoji: '📄',
  desc: 'Detail lengkap sebuah acara',
  usage: '<ID>',
  run: async ({ sock, from, msg, args, prefix, reply }) => {
    const id = String(args[0] || '').trim().toUpperCase()
    if (!V.isValidEventId(id)) return reply(`ID acara tidak valid. Contoh: ${prefix}detailacara ACR-0001`)
    const event = storage.get(id)
    if (!event) return reply(`Acara ${id} tidak ditemukan.`)
    await R.sendCard(sock, from, R.detailCard(event), R.detailText(event, Date.now(), prefix), { quoted: msg })
  }
}
