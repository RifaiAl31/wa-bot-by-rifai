// Pembuka pesan sekali-lihat (view once). Media disimpan di memori begitu pesan MASUK, jadi tetap bisa dibuka
// walau sudah dilihat / sudah kedaluwarsa di server WhatsApp. Dipakai .rvo (dan alias).
const baileys = require('@whiskeysockets/baileys')
const { downloadContentFromMessage, normalizeMessageContent } = baileys
const { createStore } = require('./store')

const MAX_ITEMS = 60
const MAX_BYTES = 40 * 1024 * 1024 // satu berkas
const MAX_TOTAL = 160 * 1024 * 1024 // total cache
const TTL = 6 * 60 * 60 * 1000
const KINDS = ['imageMessage', 'videoMessage', 'audioMessage']
const cache = new Map() // id -> { buf, kind, mime, caption, ptt, seconds, at, size }
const inflight = new Map() // id -> Promise
let total = 0

const unwrapVO = (message) => {
  if (!message) return null
  let m = message
  for (let i = 0; i < 6 && m; i++) {
    const inner = m.viewOnceMessage?.message || m.viewOnceMessageV2?.message || m.viewOnceMessageV2Extension?.message ||
      m.ephemeralMessage?.message || m.documentWithCaptionMessage?.message || m.editedMessage?.message
    if (!inner) break
    m = inner
  }
  for (const k of KINDS) {
    const node = m[k]
    if (node) return { kind: k, node, flagged: !!node.viewOnce || !!(message.viewOnceMessage || message.viewOnceMessageV2 || message.viewOnceMessageV2Extension) }
  }
  return null
}

const evict = () => {
  const now = Date.now()
  for (const [id, v] of cache) if (now - v.at > TTL) { total -= v.size; cache.delete(id) }
  while ((cache.size > MAX_ITEMS || total > MAX_TOTAL) && cache.size) {
    const id = cache.keys().next().value
    total -= cache.get(id).size
    cache.delete(id)
  }
}

async function downloadNode(kind, node) {
  const type = kind.replace('Message', '')
  const stream = await downloadContentFromMessage(node, type)
  const chunks = []
  let size = 0
  for await (const c of stream) {
    size += c.length
    if (size > MAX_BYTES) throw new Error('berkas terlalu besar')
    chunks.push(c)
  }
  const buf = Buffer.concat(chunks)
  if (!buf.length) throw new Error('media kosong')
  return buf
}

const store = (id, kind, node, buf) => {
  cache.set(id, {
    buf, kind, mime: node.mimetype, caption: node.caption || '', ptt: !!node.ptt, seconds: node.seconds, at: Date.now(), size: buf.length
  })
  total += buf.length
  evict()
}

// Dipanggil untuk setiap pesan masuk (bot.js). Tidak pernah melempar error.
function capture(sock, msg) {
  try {
    const id = msg?.key?.id
    if (!id || cache.has(id) || inflight.has(id)) return
    const vo = unwrapVO(normalizeMessageContent ? msg.message : msg.message)
    if (!vo || !vo.flagged) return
    const p = downloadNode(vo.kind, vo.node)
      .then((buf) => store(id, vo.kind, vo.node, buf))
      .catch(() => {})
      .finally(() => inflight.delete(id))
    inflight.set(id, p)
  } catch {}
}

// Cari media sekali-lihat dari pesan yang di-reply. Mengembalikan { buf, kind, mime, caption, ptt } atau null.
async function find(msg) {
  const ctx = msg.message?.extendedTextMessage?.contextInfo ||
    Object.values(msg.message || {}).map((v) => v?.contextInfo).find(Boolean) ||
    normalizeMessageContent(msg.message)?.extendedTextMessage?.contextInfo
  const id = ctx?.stanzaId
  const q = ctx?.quotedMessage
  if (id) {
    if (inflight.has(id)) await inflight.get(id)
    if (cache.has(id)) return cache.get(id)
  }
  if (!q) return null
  const vo = unwrapVO(q)
  if (!vo) return null
  try {
    const buf = await downloadNode(vo.kind, vo.node)
    if (id) store(id, vo.kind, vo.node, buf)
    return { buf, kind: vo.kind, mime: vo.node.mimetype, caption: vo.node.caption || '', ptt: !!vo.node.ptt }
  } catch {
    return null
  }
}

// ================= MESSAGE STORE =================
// WhatsApp tidak mengirim ulang media sekali-lihat ke perangkat tertaut, jadi setiap pesan masuk disimpan di Map
// supaya .vv bisa menemukannya lagi (bot harus online saat pesannya masuk). Juga dipakai getMessage di bot.js.
const MESSAGE_STORE_LIMIT = 1500
const messageStore = new Map() // id -> { message, jids:Set }

const jidAliases = (list) => {
  const set = new Set()
  for (const j of list || []) {
    if (!j) continue
    const s = String(j)
    set.add(s)
    set.add(s.split(':')[0].split('@')[0]) // nomor/lid tanpa device & domain
  }
  return set
}

function rememberWAMessage(message) {
  const id = message?.key?.id
  if (!id || !message.message) return
  messageStore.delete(id)
  messageStore.set(id, { message: message.message, jids: jidAliases([message.key.remoteJid, message.key.remoteJidAlt]) })
  while (messageStore.size > MESSAGE_STORE_LIMIT) messageStore.delete(messageStore.keys().next().value)
}

function getStoredWAMessage(key) {
  const id = key?.id
  const entry = id ? messageStore.get(id) : null
  if (!entry) return undefined
  const requested = jidAliases([key.remoteJid, key.remoteJidAlt])
  if (requested.size && entry.jids.size && ![...requested].some((j) => entry.jids.has(j))) return undefined
  messageStore.delete(id)
  messageStore.set(id, entry)
  return entry.message
}

// ================= NAMA PERINTAH (.setvvcmd) =================
const vvStore = createStore('vvcmd', { name: 'vv' })
const BUILTIN = ['vv', 'vo', 'viewonce', 'rvo', 'readviewonce', 'openvo', 'bukavo', 'liatvo']
const vvName = () => String(vvStore.data.name || 'vv').toLowerCase()
function setVvName(name) { vvStore.data.name = name; vvStore.save() }

// ================= PERINTAH .vv =================
const silentLogger = require('pino')({ level: 'silent' })

const unwrapFull = (message) => {
  let cur = message
  let viewOnce = false
  for (let i = 0; i < 6 && cur; i++) {
    const v = cur.viewOnceMessage || cur.viewOnceMessageV2 || cur.viewOnceMessageV2Extension
    if (v?.message) { viewOnce = true; cur = v.message; continue }
    const wrap = cur.ephemeralMessage || cur.documentWithCaptionMessage || cur.editedMessage
    if (wrap?.message) { cur = wrap.message; continue }
    break
  }
  const type = cur?.imageMessage ? 'image' : cur?.videoMessage ? 'video' : cur?.audioMessage ? 'audio' : null
  return { cur, type, media: type ? cur[`${type}Message`] : null, viewOnce }
}

const bare = (j) => String(j || '').split('@')[0].split(':')[0]

// JID DM tujuan: pengirim perintah (kalau nomor biasa), atau akun bot sendiri, atau nomor owner dari settings
function ownerDm(sock, msg, config) {
  const cand = msg.key.fromMe ? sock.user?.id : (msg.key.participant || msg.key.remoteJid)
  if (cand && !/@(lid|g\.us)$/.test(String(cand))) return `${bare(cand)}@s.whatsapp.net`
  const num = config?.ownerNumber || (config?.ownerNumbers || [])[0]
  return num ? `${String(num).replace(/\D/g, '')}@s.whatsapp.net` : `${bare(sock.user?.id)}@s.whatsapp.net`
}

async function runVV({ sock, msg, config, cmdName }) {
  const chat = msg.key.remoteJid
  const dm = chat // hasil muncul di tempat asal: grup → grup, chat pribadi → chat itu
  const q = { quoted: msg }
  const tell = (text) => sock.sendMessage(dm, { text }, q).catch(() => {})
  const notes = []
  try {
    const own = normalizeMessageContent(msg.message) || msg.message || {}
    const ctx = Object.values(own).find((v) => v && typeof v === 'object' && v.contextInfo?.stanzaId)?.contextInfo
    if (!ctx?.stanzaId) { await tell(`ℹ️ .${cmdName} — balas pesan sekali-lihat dengan .${cmdName}`); return }

    const key = {
      remoteJid: chat, id: ctx.stanzaId,
      ...(ctx.participant ? { participant: ctx.participant } : {}),
      ...(msg.key.remoteJidAlt ? { remoteJidAlt: msg.key.remoteJidAlt } : {})
    }
    const sources = [['salinan asli', getStoredWAMessage(key)], ['salinan kutipan', ctx.quotedMessage]].filter(([, m]) => m)
    if (!sources.length) notes.push('Bot tidak punya salinan pesan itu (kemungkinan dikirim sebelum bot online).')

    let buffer = null
    let found = null
    // 1) cache yang diunduh saat pesan masuk (paling aman: file masih ada di server WA waktu itu)
    const early = cache.get(ctx.stanzaId)
    if (early?.buf?.length) {
      const t = early.kind.replace('Message', '')
      buffer = early.buf
      found = { type: t, media: { caption: early.caption, mimetype: early.mime, ptt: early.ptt } }
      notes.push('cache saat masuk: ok')
    }
    for (const [label, source] of found ? [] : sources) {
      const u = unwrapFull(source)
      if (!u.type) { notes.push(`${label}: tidak ada foto/video/suara di dalamnya`); continue }
      notes.push(`${label}: ${u.type}${u.viewOnce ? ' (sekali-lihat)' : ''}, mediaKey ${u.media.mediaKey ? 'ada' : 'TIDAK ADA'}, directPath ${u.media.directPath ? 'ada' : 'TIDAK ADA'}`)
      try {
        buffer = await baileys.downloadMediaMessage({ key, message: u.cur }, 'buffer', {}, {
          logger: silentLogger,
          reuploadRequest: (m) => sock.updateMediaMessage(m)
        })
      } catch (e1) {
        notes.push(`${label} gagal unduh: ${e1?.message || e1}`)
        try {
          const stream = await downloadContentFromMessage(u.media, u.type)
          const chunks = []
          for await (const c of stream) chunks.push(c)
          buffer = Buffer.concat(chunks)
        } catch (e2) { notes.push(`${label} coba ulang gagal: ${e2?.message || e2}`); buffer = null }
      }
      if (Buffer.isBuffer(buffer) && buffer.length) { found = u; break }
      buffer = null
    }
    if (!found || !buffer) throw new Error('Media tidak bisa diunduh')

    const caption = `🔓 View-once tersimpan\n💬 Chat: ${bare(chat)}` +
      (ctx.participant ? `\n👤 Pengirim: ${bare(ctx.participant)}` : '') +
      (found.media.caption ? `\n📝 ${found.media.caption}` : '')
    if (found.type === 'image') await sock.sendMessage(dm, { image: buffer, caption, mimetype: found.media.mimetype || 'image/jpeg' }, q)
    else if (found.type === 'video') await sock.sendMessage(dm, { video: buffer, caption, mimetype: found.media.mimetype || 'video/mp4' }, q)
    else {
      await sock.sendMessage(dm, { audio: buffer, mimetype: found.media.mimetype || 'audio/ogg; codecs=opus', ptt: !!found.media.ptt }, q)
      await sock.sendMessage(dm, { text: caption }, q)
    }
  } catch (e) {
    await tell(`❌ .${cmdName} gagal\n💬 Chat: ${bare(chat)}\n⚠️ ${e?.message || e}\n\n🔎 Detail:\n${notes.join('\n') || '(tidak ada)'}\n\n💡 Balas pesan sekali-lihat itu SEBELUM dibuka di HP — setelah dibuka, WhatsApp bisa menghapus filenya.`)
  }
}

setInterval(evict, 10 * 60 * 1000).unref?.()

module.exports = { capture, find, unwrapVO, rememberWAMessage, getStoredWAMessage, vvName, setVvName, BUILTIN, runVV }
