// .vv — buka media sekali-lihat (foto / video / suara). Balas pesan sekali-lihat lalu ketik .vv
// Nama perintah bisa diganti lewat .setvvcmd <nama>. Alias lama (.rvo, .vo, .viewonce, dst.) tetap jalan.
// Semua orang bisa pakai: hasil muncul di chat tempat perintah dipakai (grup tetap di grup).
const vo = require('../../lib/viewonce')

module.exports = {
  name: 'vv',
  command: vo.BUILTIN,
  category: 'tools',
  desc: 'Buka foto/video/suara sekali-lihat, hasil muncul di chat asal (balas pesannya)',
  usage: '(balas pesan sekali-lihat)',
  run: async ({ sock, msg, command, config }) => {
    await vo.runVV({ sock, msg, config, cmdName: command === 'vv' ? vo.vvName() : command })
  }
}
