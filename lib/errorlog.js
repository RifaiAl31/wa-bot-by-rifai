// lib/errorlog.js — semua error fitur dicatat ke logs/error.js (teks rapi, siap disalin ke AI). Lihat lewat .error, hapus lewat .error clear
const fs = require('fs')
const path = require('path')

const FILE = path.join(__dirname, '..', 'logs', 'error.js')
const MAX = 200 * 1024
const HEAD = '/* LOG ERROR LUXURY — salin blok di bawah ini lalu tanyakan ke AI.\n   Hapus lewat perintah: .error clear */\n'

const stamp = () => new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false })

function log(label, err, extra = {}) {
  try { require('./console.js').error(label, err, extra) } catch {} // tampil rapi di console
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true })
    const stack = String(err?.stack || err?.message || err).replace(/\*\//g, '* /')
    const info = Object.entries(extra).filter(([, v]) => v).map(([k, v]) => `${k}: ${String(v).slice(0, 200).replace(/\*\//g, '* /')}`).join('\n')
    const block = `\n/* ──────────── ${stamp()} WIB ────────────\nFitur   : ${label}\n${info ? `${info}\n` : ''}Error   :\n${stack}\n*/\n`
    let cur = ''
    try { cur = fs.readFileSync(FILE, 'utf8') } catch {}
    if (!cur) cur = HEAD
    cur += block
    if (cur.length > MAX) cur = HEAD + cur.slice(cur.length - MAX + HEAD.length).replace(/^[\s\S]*?(?=\n\/\* ─)/, '')
    fs.writeFileSync(FILE, cur)
  } catch {}
}

function read() { try { return fs.readFileSync(FILE, 'utf8') } catch { return '' } }
function clear() { try { fs.writeFileSync(FILE, HEAD); return true } catch { return false } }

let installed = false
function install() {
  if (installed) return
  installed = true
  process.on('unhandledRejection', (e) => log('unhandledRejection', e))
  process.on('uncaughtException', (e) => log('uncaughtException', e))
}

module.exports = { log, read, clear, install, FILE }
