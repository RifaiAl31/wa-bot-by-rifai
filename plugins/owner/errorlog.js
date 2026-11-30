// owner/errorlog — lihat / kirim / hapus log error (logs/error.js)
const fs = require('fs')
const el = require('../../lib/errorlog')

module.exports = {
  name: 'errorlog',
  command: ['error', 'errorlog', 'cekerrorlog', 'logerror'],
  category: 'owner',
  desc: 'Lihat log error fitur (file error.js) untuk disalin ke AI',
  usage: '[file | clear]',
  owner: true,
  run: async ({ sock, msg, from, args, reply }) => {
    const sub = (args[0] || '').toLowerCase()
    if (sub === 'clear' || sub === 'hapus') return reply(el.clear() ? '✅ Log error dihapus.' : '❌ Gagal menghapus log error.')
    const txt = el.read()
    if (!txt || txt.split('\n/*').length <= 2) return reply('✅ Belum ada error tercatat.')
    if (sub === 'file' || txt.length > 3500) {
      return sock.sendMessage(from, { document: fs.readFileSync(el.FILE), fileName: 'error.js', mimetype: 'text/javascript', caption: `Log error (${(txt.length / 1024).toFixed(1)} KB). Salin lalu tanyakan ke AI.` }, { quoted: msg })
    }
    return reply(txt)
  }
}
