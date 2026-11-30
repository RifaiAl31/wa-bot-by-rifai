// .setvvcmd — ganti nama perintah penyimpan view-once (default .vv)
const vo = require('../../lib/viewonce')

module.exports = {
  name: 'setvvcmd',
  command: ['setvvcmd', 'setvv', 'vvcommand'],
  category: 'owner',
  desc: 'Ganti nama perintah penyimpan view-once',
  usage: '<nama> | reset',
  owner: true,
  run: async ({ args, reply }) => {
    const raw = (args[0] || '').toLowerCase().replace(/^\./, '')
    const cur = vo.vvName()
    if (!raw) {
      return reply(`*VIEW-ONCE SAVER COMMAND*\n\nSaat ini: .${cur}\n\nUbah: .setvvcmd <nama>\nReset ke default: .setvvcmd reset\n\nContoh: .setvvcmd save → lalu balas view-once dengan .save untuk menyimpannya di chat itu.`)
    }
    if (raw === 'reset' || raw === 'default') {
      vo.setVvName('vv')
      return reply('✅ Perintah view-once saver dikembalikan ke *.vv*.')
    }
    if (!/^[a-z][a-z0-9]{0,24}$/.test(raw)) {
      return reply('ℹ️ *Cara pakai:* .setvvcmd <nama>\nNama harus diawali huruf, hanya huruf dan angka (maks 25 karakter). Contoh: .setvvcmd save')
    }
    vo.setVvName(raw)
    return reply(`✅ Perintah view-once saver sekarang *.${raw}*.\n\nBalas view-once dengan .${raw} untuk menyimpannya di chat itu. (.vv, .vo, .viewonce dan .rvo tetap jalan.)`)
  }
}
