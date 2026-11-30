// Adaptor: membaca settings.js (global.*) dan menyusunnya jadi objek config yang dipakai seluruh kode bot.
// Ubah pengaturan di settings.js, bukan di sini.
require('./lib/polyfill')
require('./settings')
require('./lib/integrity').check() // yang dikunci HANYA auto join Saluran & Grup (lib/autojoin.js); nomor owner bebas diganti di settings.js

const g = global
// global bawaan yang dipakai banyak fitur hasil porting (engine/vanxone/vanxone) sebagai variabel telanjang
if (typeof g.wait === 'undefined') g.wait = '⏳ _Tunggu sebentar..._'
if (typeof g.eror === 'undefined') g.eror = '🚩 Terjadi kesalahan, coba lagi nanti.'
if (typeof g.wm === 'undefined') g.wm = String(g.botname || 'LUXURY')
const digits = (x) => String(x || '').replace(/\D/g, '')
const normPhone = (x) => {
  let raw = String(x || '')
  const at = raw.indexOf('@')
  if (at >= 0) raw = raw.slice(0, at)
  raw = raw.split(':')[0]
  let d = digits(raw)
  if (!d) return ''
  if (d.startsWith('0') && d.length >= 9) d = '62' + d.slice(1)
  return (d.length >= 8 && d.length <= 15) ? d : ''
}
const envOwners = [process.env.OWNER_NUMBER, process.env.OWNER_NUMBERS, process.env.OWNERS]
  .filter(Boolean).join(',').split(/[\s,;]+/).map(normPhone).filter(Boolean)

const botName = String(g.botname || 'LUXURY')
const ownerName = String(g.ownername || botName)
// owner = env OWNER_NUMBER(S) + nomor utama (global.ownernumber) + owner tambahan (global.owner)
const owners = [...new Set([
  ...envOwners,
  ...[].concat(g.ownernumber || [], g.owner || []).map(normPhone).filter(Boolean)
])]
Object.defineProperty(g, 'owner', { value: owners, writable: false, configurable: false, enumerable: true })
const ownerNumber = owners[0] || ''

const defaults = {
  error: { fitur: 'Terjadi kesalahan pada fitur ini. Coba lagi nanti.' },
  only: {
    group: 'Fitur ini hanya bisa dipakai di grup.',
    owner: 'Fitur ini hanya untuk owner.',
    admin: 'Fitur ini hanya untuk admin grup.',
    badmin: 'Jadikan bot sebagai admin grup dulu.'
  }
}
const mess = {
  error: { ...defaults.error, ...(g.mess?.error || {}) },
  only: { ...defaults.only, ...(g.mess?.only || {}) }
}

module.exports = {
  botName,
  ownerName,
  ownerNumber,
  ownerNumbers: owners,
  prefix: g.prefix || '.',
  sessionDir: g.sessionName || 'session',
  stickerPack: g.packname || g.botname || 'LUXURY',
  stickerAuthor: String(g.author || 'LUXURY').replace(/\s+/g, ' ').trim(),

  menuMedia: g.thumbnailvid || g.menuMedia || '',
  menuAudio: g.music || '',
  footer: g.footer || '',
  richMode: g.richMode !== false,
  richHints: g.richHints !== false,
  newsletter: { jid: g.channel || '', name: g.channeln || '' },

  downloader: g.downloader || {},
  antilink: g.antilink || { maxWarn: 3 },
  warnLimit: g.warnLimit ?? 3,
  ai: g.ai || {},
  weather: g.weather || { name: 'Jakarta, Indonesia', lat: -6.2088, lon: 106.8456 },

  links: {
    wa: ownerNumber ? `wa.me/${ownerNumber}` : '',
    tg: g.tele ? `t.me/${String(g.tele).replace(/^@/, '')}` : '',
    ig: g.ig ? `instagram.com/${String(g.ig).replace(/^@/, '')}` : '',
    channel: g.saluran || '',
    group: g.wagc || ''
  },
  mess
}
