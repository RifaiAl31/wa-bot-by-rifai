// lib/console.js — tampilan console LUXURY : banner, panel status, log chat masuk, blok error, pemformat log lama.
// Semua keluaran lewat process.stdout.write (tidak melewati console.log yang sudah dibungkus install()).
// Matikan warna: NO_COLOR=1 | matikan banner: NO_BANNER=1 | matikan log chat: global.logChat = false di settings.js
'use strict'
const path = require('path')
const util = require('util')

const ROOT = path.join(__dirname, '..')
const COLOR = !process.env.NO_COLOR
const out = (s) => process.stdout.write(s + '\n')

// ───────────────────────── warna ─────────────────────────
const rgb = (r, g, b) => (s) => (COLOR ? `\x1b[38;2;${r};${g};${b}m${s}\x1b[39m` : String(s))
const bold = (s) => (COLOR ? `\x1b[1m${s}\x1b[22m` : String(s))
const dim = (s) => (COLOR ? `\x1b[2m${s}\x1b[22m` : String(s))
const C = {
  violet: rgb(167, 139, 250), cyan: rgb(34, 211, 238), pink: rgb(244, 114, 182),
  green: rgb(74, 222, 128), yellow: rgb(250, 204, 21), red: rgb(248, 113, 113),
  orange: rgb(251, 146, 60), gray: rgb(148, 163, 184), white: rgb(241, 245, 249), blue: rgb(96, 165, 250)
}
const ANSI = /\x1b\[[0-9;]*m/g
const vlen = (s) => [...String(s).replace(ANSI, '')].length
const pad = (s, n) => s + ' '.repeat(Math.max(0, n - vlen(s)))
const cols = () => Math.max(40, Math.min(process.stdout.columns || 80, 100))
const clip = (s, n) => { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s }

// gradasi horizontal: ungu → cyan → pink
function gradAt(t) {
  const stops = [[167, 139, 250], [34, 211, 238], [244, 114, 182]]
  const x = Math.min(0.9999, Math.max(0, t)) * (stops.length - 1)
  const i = Math.floor(x), f = x - i
  return stops[i].map((v, k) => Math.round(v + (stops[i + 1][k] - v) * f))
}
function gradient(text, bolded = false) {
  if (!COLOR) return text
  const chars = [...text]
  const n = Math.max(1, chars.length - 1)
  return chars.map((ch, i) => {
    if (ch === ' ') return ch
    const [r, g, b] = gradAt(i / n)
    return `${bolded ? '\x1b[1m' : ''}\x1b[38;2;${r};${g};${b}m${ch}`
  }).join('') + '\x1b[0m'
}

// ───────────────────────── info kreator (settings.js) ─────────────────────────
function info() {
  try { require('../settings') } catch {}
  const g = global
  return {
    creator: g.consoleCreator || g.ownername || 'LUXURY',
    wa: g.consoleWA || '08138303751',
    tg: g.consoleTG || ''
  }
}

const stamp = () => new Date().toLocaleTimeString('en-GB', { hour12: false, timeZone: 'Asia/Jakarta' })
const dateStamp = () => new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false, dateStyle: 'medium', timeStyle: 'medium' }).replace(/\./g, ':')

// ───────────────────────── kotak ─────────────────────────
function box(title, rows, { color = C.violet, width } = {}) {
  const W = Math.max(44, Math.min(width || 66, cols() - 2))
  const inner = W - 2
  const head = title ? ` ${title} ` : ''
  const top = color('╭─') + (title ? color(head) : '') + color('─'.repeat(Math.max(0, inner - 1 - vlen(head))) + '╮')
  const lines = [top]
  for (const r of rows) {
    if (r === '---') { lines.push(color('├' + '─'.repeat(inner) + '┤')); continue }
    lines.push(color('│') + ' ' + pad(clip0(r, inner - 2), inner - 2) + ' ' + color('│'))
  }
  lines.push(color('╰' + '─'.repeat(inner) + '╯'))
  return lines.join('\n')
}
function clip0(s, n) { // potong teks berwarna tanpa merusak escape: kalau kepanjangan, buang warna lalu potong
  if (vlen(s) <= n) return s
  return clip(String(s).replace(ANSI, ''), n)
}
const kv = (k, v, kc = C.cyan) => `${kc('◆')} ${bold(kc(pad(k, 9)))} ${v}`

// ───────────────────────── banner ─────────────────────────
const BIG = [
  '██╗     ██╗   ██╗██╗  ██╗██╗   ██╗██████╗ ██╗   ██╗',
  '██║     ██║   ██║╚██╗██╔╝██║   ██║██╔══██╗╚██╗ ██╔╝',
  '██║     ██║   ██║ ╚███╔╝ ██║   ██║██████╔╝ ╚████╔╝ ',
  '██║     ██║   ██║ ██╔██╗ ██║   ██║██╔══██╗  ╚██╔╝  ',
  '███████╗╚██████╔╝██╔╝ ██╗╚██████╔╝██║  ██║   ██║   ',
  '╚══════╝ ╚═════╝ ╚═╝  ╚═╝ ╚═════╝ ╚═╝  ╚═╝   ╚═╝   '
]
const SMALL = (() => {
  const G = {
    l: ['█    ', '█    ', '█    ', '█    ', '█████'], u: ['█   █', '█   █', '█   █', '█   █', ' ███ '],
    x: ['█   █', ' █ █ ', '  █  ', ' █ █ ', '█   █'], r: ['████ ', '█   █', '████ ', '█  █ ', '█   █'],
    y: ['█   █', ' █ █ ', '  █  ', '  █  ', '  █  ']
  }
  return [0, 1, 2, 3, 4].map((r) => [...'luxury'].map((c) => G[c][r]).join(' '))
})()

function banner(version = '') {
  if (process.env.NO_BANNER) return
  const c = cols()
  const art = c >= 68 ? BIG : c >= 52 ? SMALL : null
  const i = info()
  const lines = ['']
  if (art) for (const row of art) lines.push(' ' + gradient(row))
  else lines.push(' ' + gradient('L U X U R Y', true))
  lines.push('')
  const tag = `  ✦  W H A T S A P P   B O T  ✦${version ? `   v${version}` : ''}`
  lines.push(' ' + gradient(tag, true))
  lines.push('')
  const rows = [
    kv('CREATOR', bold(C.white(i.creator))),
    kv('WHATSAPP', C.green(i.wa))
  ]
  if (i.tg) rows.push(kv('TELEGRAM', C.blue(i.tg)))
  rows.push('---', `${C.gray('Node')} ${C.white(process.version)}  ${C.gray('•')}  ${C.gray('OS')} ${C.white(process.platform + ' ' + process.arch)}  ${C.gray('•')}  ${C.gray('Zona')} ${C.white('WIB')}`)
  lines.push(box('KREATOR', rows, { color: C.violet }))
  lines.push('')
  out(lines.join('\n'))
}

// ───────────────────────── baris status ─────────────────────────
const TAGS = {
  ok: [C.green, '✔'], warn: [C.yellow, '▲'], fail: [C.red, '✖'], info: [C.cyan, '●'], step: [C.violet, '▸']
}
function line(kind, tag, text) {
  const [col, icon] = TAGS[kind] || TAGS.info
  out(` ${col(icon)} ${bold(col(pad(String(tag).toUpperCase(), 9)))} ${text}`)
}
const ok = (tag, text) => line('ok', tag, text)
const warn = (tag, text) => line('warn', tag, text)
const fail = (tag, text) => line('fail', tag, text)
const note = (tag, text) => line('info', tag, text)
const step = (tag, text) => line('step', tag, text)

// ───────────────────────── pairing & koneksi ─────────────────────────
function pairing(code, number) {
  out('')
  out(box('PAIRING CODE', [
    '',
    ' '.repeat(Math.max(0, Math.floor((62 - 12) / 2) - 2)) + bold(gradient(`  ${code}  `, true)),
    '',
    `${C.gray('Nomor   ')} ${C.white(number)}`,
    `${C.gray('Caranya ')} ${C.white('Perangkat tertaut › Tautkan dengan nomor telepon')}`
  ], { color: C.pink }))
  out('')
}

function connected(sock, extra = {}) {
  const id = String(sock?.user?.id || '').split(':')[0].split('@')[0]
  out('')
  out(box(C.green('✔ TERHUBUNG'), [
    kv('NOMOR', C.white(id || '-'), C.green),
    kv('NAMA', C.white(sock?.user?.name || '-'), C.green),
    kv('PREFIX', C.yellow(extra.prefix ?? '.') + C.gray(`   Mode ${extra.mode || 'public'}`), C.green),
    kv('FITUR', C.white(`${(extra.commands || 0).toLocaleString('id-ID')} perintah`) + C.gray(` • ${(extra.plugins || 0).toLocaleString('id-ID')} plugin • ${extra.hooks || 0} hook`), C.green),
    kv('WAKTU', C.white(dateStamp() + ' WIB'), C.green)
  ], { color: C.green }))
  out(' ' + C.cyan('📡') + ' ' + bold(C.white('Log chat masuk aktif')) + C.gray(' — semua pesan & error fitur tampil di sini'))
  out('')
}

// ───────────────────────── log chat masuk ─────────────────────────
const gcache = new Map()
async function groupName(sock, jid) {
  if (gcache.has(jid)) return gcache.get(jid)
  let name = String(jid).split('@')[0]
  try {
    const meta = await Promise.race([sock.groupMetadata(jid), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 1500))])
    if (meta?.subject) name = meta.subject
    gcache.set(jid, name)
  } catch { /* nama tidak ketemu: pakai id, coba lagi nanti */ setTimeout(() => gcache.delete(jid), 60000).unref?.(); gcache.set(jid, name) }
  return name
}

function describe(m) {
  if (!m) return null
  if (m.protocolMessage || m.senderKeyDistributionMessage) return null
  const txt = (s) => String(s || '').replace(/\s*\n\s*/g, ' ⏎ ').trim()
  if (m.conversation) return ['teks', txt(m.conversation)]
  if (m.extendedTextMessage) return ['teks', txt(m.extendedTextMessage.text)]
  if (m.imageMessage) return ['gambar', txt(m.imageMessage.caption)]
  if (m.videoMessage) return [m.videoMessage.gifPlayback ? 'gif' : 'video', txt(m.videoMessage.caption)]
  if (m.audioMessage) return [m.audioMessage.ptt ? 'voice note' : 'audio', `${m.audioMessage.seconds || 0} dtk`]
  if (m.stickerMessage) return ['stiker', m.stickerMessage.isAnimated ? 'animasi' : '']
  if (m.documentMessage || m.documentWithCaptionMessage) { const d = m.documentMessage || m.documentWithCaptionMessage?.message?.documentMessage; return ['dokumen', txt(d?.fileName || d?.caption)] }
  if (m.contactMessage) return ['kontak', txt(m.contactMessage.displayName)]
  if (m.contactsArrayMessage) return ['kontak', `${m.contactsArrayMessage.contacts?.length || 0} kontak`]
  if (m.locationMessage || m.liveLocationMessage) return ['lokasi', '']
  if (m.pollCreationMessage || m.pollCreationMessageV2 || m.pollCreationMessageV3) return ['polling', txt((m.pollCreationMessage || m.pollCreationMessageV2 || m.pollCreationMessageV3).name)]
  if (m.pollUpdateMessage) return ['suara polling', '']
  if (m.reactionMessage) return ['reaksi', m.reactionMessage.text || '(hapus)']
  if (m.buttonsResponseMessage) return ['tombol', txt(m.buttonsResponseMessage.selectedButtonId)]
  if (m.listResponseMessage) return ['tombol', txt(m.listResponseMessage.singleSelectReply?.selectedRowId)]
  if (m.templateButtonReplyMessage) return ['tombol', txt(m.templateButtonReplyMessage.selectedId)]
  if (m.interactiveResponseMessage) return ['tombol', '']
  const k = Object.keys(m).find((x) => x !== 'messageContextInfo')
  return k ? [k.replace(/Message$/, ''), ''] : null
}

const TYPE_COLOR = { teks: C.white, gambar: C.pink, video: C.pink, gif: C.pink, stiker: C.yellow, audio: C.orange, 'voice note': C.orange, dokumen: C.blue, tombol: C.cyan, reaksi: C.gray }

async function chat(sock, msg, { from, sender, isGroup, body, prefix, content }) {
  if (global.logChat === false) return
  const d = describe(content)
  if (!d) return
  const [type, text0] = d
  const jid = String(from)
  const isChan = jid.endsWith('@newsletter')
  const where = isGroup ? await groupName(sock, jid) : isChan ? 'Saluran' : 'Chat pribadi'
  const tagTxt = msg.key.fromMe ? 'ME' : isGroup ? 'GRUP' : isChan ? 'SALURAN' : 'PRIBADI'
  const tagCol = msg.key.fromMe ? C.orange : isGroup ? C.pink : isChan ? C.blue : C.green
  const alt = msg.key.participantAlt || msg.key.senderPn || msg.key.remoteJidAlt || ''
  const raw = isGroup ? (msg.key.participant || sender) : (msg.key.fromMe ? sock?.user?.id : from)
  const jidNum = (j) => String(j || '').split('@')[0].split(':')[0]
  const num = /@s\.whatsapp\.net$/.test(String(alt)) ? jidNum(alt) : jidNum(raw)
  const who = msg.pushName || (msg.key.fromMe ? 'Bot / Owner' : 'Tanpa nama')
  const isCmd = prefix && text0.startsWith(prefix) || (body && prefix && body.startsWith(prefix))
  const shown = clip(text0 || body || '', 140)
  const tc = isCmd ? (s) => bold(C.yellow(s)) : (TYPE_COLOR[type] || C.white)
  const bodyLine = `${C.gray(pad(type, 6))} ${C.gray('»')} ${shown ? tc(shown) : C.gray('(tanpa teks)')}${isCmd ? ' ' + C.yellow('⚡') : ''}`
  out(`${C.violet(' ╭─')} ${C.gray(stamp())} ${C.violet('─')} ${bold(tagCol(tagTxt))} ${C.violet('─')} ${C.white(clip(where, 40))}`)
  out(`${C.violet(' │ ')} ${bold(C.white(clip(who, 30)))} ${C.gray('·')} ${C.cyan(num ? '+' + num : '-')}`)
  out(`${C.violet(' ╰─▸')} ${bodyLine}`)
}

function cmd(command, okay, ms, extra = '') {
  const t = ms >= 1000 ? (ms / 1000).toFixed(1) + 's' : ms + 'ms'
  out(`      ${C.yellow('⚡')} ${bold(C.yellow('.' + String(command).replace(/^\./, '')))}  ${okay ? C.green('✔ selesai') : C.red('✖ gagal')} ${C.gray(t)}${extra ? ' ' + C.gray(extra) : ''}`)
}

// ───────────────────────── blok error ─────────────────────────
let lastErr = { key: '', at: 0, hidden: 0 }
function shortFrame(l) {
  let s = String(l).trim().replace(/^at\s+/, '')
  s = s.split(ROOT + path.sep).join('').split(ROOT).join('')
  s = s.replace(/file:\/\/\/?/g, '/').replace(/^.*?node_modules\/(@[^/]+\/[^/]+|[^/]+)\//, (m, p) => `[${p}] `)
  return s
}
function error(label, err, extra = {}) {
  const e = err instanceof Error ? err : new Error(typeof err === 'string' ? err : util.inspect(err, { depth: 1 }))
  const msg = String(e.message || e).split('\n')[0]
  const key = label + '|' + msg
  const now = Date.now()
  if (key === lastErr.key && now - lastErr.at < 4000) { lastErr.hidden++; lastErr.at = now; return }
  if (lastErr.hidden) { out(` ${C.gray(`↻ error di atas berulang ${lastErr.hidden}× (disembunyikan)`)}`); }
  lastErr = { key, at: now, hidden: 0 }
  const frames = String(e.stack || '').split('\n').filter((l) => /^\s*at\s/.test(l) && !/node:internal|node:events|node:async_hooks/.test(l))
  const mine = frames.find((l) => !/node_modules/.test(l)) || frames[0]
  const R = C.red
  const rows = []
  rows.push(`${R('┃')} ${bold(C.yellow(pad('Fitur', 9)))} ${bold(C.white(label))}`)
  for (const [k, v] of Object.entries(extra)) if (v) rows.push(`${R('┃')} ${bold(C.yellow(pad(k, 9)))} ${C.white(clip(String(v).replace(/\s*\n\s*/g, ' '), 110))}`)
  rows.push(`${R('┃')} ${bold(C.yellow(pad('Error', 9)))} ${bold(R(clip(`${e.name && e.name !== 'Error' ? e.name + ': ' : ''}${msg}`, 130)))}`)
  if (mine) rows.push(`${R('┃')} ${bold(C.yellow(pad('Lokasi', 9)))} ${C.cyan(clip(shortFrame(mine), 120))}`)
  const more = frames.filter((l) => l !== mine).slice(0, 3)
  for (const l of more) rows.push(`${R('┃')} ${C.gray(pad('', 9))} ${C.gray(clip(shortFrame(l), 120))}`)
  out('')
  out(`${R('┏━')} ${bold(R(' ✖ ERROR FITUR '))} ${C.gray(stamp())} ${R('━'.repeat(Math.max(4, Math.min(cols(), 80) - 28)))}`)
  for (const r of rows) out(' ' + r)
  out(`${R('┗')}${R('━'.repeat(Math.max(10, Math.min(cols(), 80) - 4)))}`)
  out('')
}

// ───────────────────────── rapikan log lama berformat "[TAG] pesan" ─────────────────────────
let installed = false
function install() {
  if (installed) return
  installed = true
  const origLog = console.log.bind(console)
  const fmt = (level) => (...args) => {
    const first = args[0]
    if (typeof first !== 'string') return origLog(...args)
    const m = /^\s*\[([^\]\n]{1,28})\]\s?([\s\S]*)$/.exec(first)
    const hasErr = args.slice(1).some((a) => a instanceof Error)
    const isErr = level === 'error' || /error|fatal|gagal|unhandled/i.test(m ? m[1] : '') || hasErr
    const isWarn = level === 'warn'
    const col = isErr ? C.red : isWarn ? C.yellow : C.violet
    const icon = isErr ? '✖' : isWarn ? '▲' : '●'
    if (!m && level === 'log') return origLog(...args) // baris biasa tanpa tag dibiarkan apa adanya
    const tag = m ? m[1] : level.toUpperCase()
    const rest = util.format(m ? m[2] : first, ...args.slice(1).filter((a) => !(a instanceof Error)))
    const errs = args.slice(1).filter((a) => a instanceof Error)
    const text = rest.replace(/\n+$/, '')
    out(` ${col(icon)} ${bold(col(pad(tag.toUpperCase().slice(0, 14), 9)))} ${isErr ? C.white(text) : text}`)
    for (const e of errs) {
      const fr = String(e.stack || '').split('\n').filter((l) => /^\s*at\s/.test(l) && !/node:internal/.test(l)).slice(0, 2)
      out(`   ${C.gray('↳ ' + (e.message || e))}`)
      for (const l of fr) out(`     ${C.gray(clip(shortFrame(l), 110))}`)
    }
  }
  console.log = fmt('log')
  console.info = fmt('info')
  console.warn = fmt('warn')
  console.error = fmt('error')
}

module.exports = { banner, box, kv, line, ok, warn, fail, note, step, pairing, connected, chat, cmd, error, install, info, C, bold, dim, gradient, stamp }
