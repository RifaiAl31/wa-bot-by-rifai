// .pauseacara ID — nonaktifkan sementara pengiriman (data tetap tersimpan).
const manager = require('../../lib/eventManager')
const V = require('../../lib/eventValidator')

module.exports = {
  name: 'pauseacara',
  command: ['pauseacara'],
  category: 'acara',
  emoji: '⏸️',
  desc: 'Jeda pengiriman otomatis sebuah acara (hanya pembuat/owner)',
  usage: '<ID>',
  run: async ({ sender, isOwner, args, prefix, reply }) => {
    const id = String(args[0] || '').trim().toUpperCase()
    if (!V.isValidEventId(id)) return reply(`ID acara tidak valid. Contoh: ${prefix}pauseacara ACR-0001`)
    const res = manager.pause({ sender, isOwner }, id)
    if (res.error) return reply(`⚠️ ${res.error}`)
    return reply(res.unchanged
      ? `Acara ${id} memang sudah dijeda.`
      : `⏸️ Acara ${id} — *${res.event.title}* — dijeda. Data dan riwayat tetap tersimpan.`)
  }
}
