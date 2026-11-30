// .lanjutacara ID — aktifkan kembali pengiriman otomatis.
const manager = require('../../lib/eventManager')
const V = require('../../lib/eventValidator')

module.exports = {
  name: 'lanjutacara',
  command: ['lanjutacara'],
  category: 'acara',
  emoji: '▶️',
  desc: 'Lanjutkan pengiriman otomatis sebuah acara (hanya pembuat/owner)',
  usage: '<ID>',
  run: async ({ sender, isOwner, args, prefix, reply }) => {
    const id = String(args[0] || '').trim().toUpperCase()
    if (!V.isValidEventId(id)) return reply(`ID acara tidak valid. Contoh: ${prefix}lanjutacara ACR-0001`)
    const res = manager.resume({ sender, isOwner }, id)
    if (res.error) return reply(`⚠️ ${res.error}`)
    return reply(res.unchanged
      ? `Acara ${id} memang sudah aktif.`
      : `▶️ Acara ${id} — *${res.event.title}* — aktif kembali.`)
  }
}
