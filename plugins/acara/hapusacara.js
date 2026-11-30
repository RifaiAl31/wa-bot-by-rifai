// .hapusacara ID — konfirmasi dua langkah sebelum menghapus.
const manager = require('../../lib/eventManager')
const V = require('../../lib/eventValidator')

const pending = new Map() // "senderKey|ID" -> expiry
const TTL = 2 * 60 * 1000
const pk = (sender, id) => `${manager.identityOf(sender)}|${id}`

module.exports = {
  name: 'hapusacara',
  command: ['hapusacara'],
  category: 'acara',
  emoji: '🗑️',
  desc: 'Hapus acara (hanya pembuat/owner, perlu konfirmasi)',
  usage: '<ID> [confirm]',
  run: async ({ sender, isOwner, args, prefix, reply }) => {
    const id = String(args[0] || '').trim().toUpperCase()
    if (!V.isValidEventId(id)) return reply(`ID acara tidak valid. Contoh: ${prefix}hapusacara ACR-0001`)
    const event = manager.detail(id)
    if (!event) return reply(`Acara ${id} tidak ditemukan.`)
    if (!manager.canManage(event, { sender, isOwner })) {
      return reply('Hanya pembuat acara atau owner yang bisa menghapus acara ini.')
    }
    const key = pk(sender, id)
    const confirm = String(args[1] || '').toLowerCase() === 'confirm'
    if (!confirm) {
      pending.set(key, Date.now() + TTL)
      return reply([
        `⚠️ Yakin hapus acara ${id} — *${event.title}*?`,
        `Kirim \`${prefix}hapusacara ${id} confirm\` dalam 2 menit untuk melanjutkan.`
      ].join('\n'))
    }
    if (!pending.get(key) || Date.now() > pending.get(key)) {
      pending.delete(key)
      return reply('Konfirmasi kedaluwarsa. Ulangi dari awal.')
    }
    pending.delete(key)
    const res = manager.remove({ sender, isOwner }, id)
    if (res.error) return reply(`⚠️ ${res.error}`)
    await reply(`✅ Acara ${id} dihapus. Riwayat pengirimannya juga dibersihkan.`)
  }
}
