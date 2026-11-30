// Pengenal owner yang tahan ID acak WhatsApp (@lid): nomor dari settings.js / env + daftar tersimpan (.addowner / .claimowner)
const crypto = require('crypto')
const config = require('../config')
const { createStore } = require('./store')
const { userOf } = require('./utils')

const store = createStore('owners', { ids: [], lids: {} })
const digits = (x) => String(x || '').replace(/\D/g, '')

/** Normalisasi nomor internasional (utama: 08xx → 628xx). */
function normalizePhone(input) {
  // JID bisa membawa suffix perangkat (:41@s.whatsapp.net) atau @lid — buang dulu sebelum ambil digit.
  let raw = String(input || '')
  const at = raw.indexOf('@')
  if (at >= 0) raw = raw.slice(0, at)
  raw = raw.split(':')[0]
  let d = digits(raw)
  if (!d) return ''
  if (d.startsWith('0') && d.length >= 9) d = '62' + d.slice(1)
  if (d.length < 8 || d.length > 15) return ''
  return d
}

function envOwners() {
  const raw = [
    process.env.OWNER_NUMBER,
    process.env.OWNER_NUMBERS,
    process.env.OWNERS
  ].filter(Boolean).join(',')
  return raw.split(/[\s,;]+/).map(normalizePhone).filter(Boolean)
}

const fixed = () => [...new Set([
  ...envOwners(),
  ...(config.ownerNumbers || []).map(normalizePhone),
  normalizePhone(config.ownerNumber)
].filter(Boolean))]

const all = () => [...new Set([...fixed(), ...store.data.ids.map(normalizePhone).filter(Boolean)])]

function isPnId(id) {
  return /^\d{8,15}$/.test(String(id || ''))
}

function isLidJid(jid) {
  return typeof jid === 'string' && /@lid$/i.test(jid)
}

function rememberLid(lidJid, phone) {
  const lid = userOf(lidJid)
  const pn = normalizePhone(phone)
  if (!lid || !pn) return
  if (!store.data.lids) store.data.lids = {}
  if (store.data.lids[lid] === pn) return
  store.data.lids[lid] = pn
  store.save()
}

function phoneFromLidCache(jid) {
  if (!isLidJid(jid) && !/^\d{10,20}$/.test(userOf(jid))) return ''
  const lid = userOf(jid)
  return normalizePhone(store.data.lids?.[lid] || '')
}

/** Kumpulkan semua kandidat nomor/JID dari pesan Baileys (termasuk field PN alternatif). */
function collectMsgIds(msg, extraJid) {
  const k = msg?.key || {}
  const list = [
    extraJid,
    k.participant,
    k.participantPn,
    k.senderPn,
    k.remoteJid,
    k.remoteJidAlt,
    k.participantAlt,
    k.participant_pn,
    msg?.participant,
    msg?.participantPn,
    msg?.senderPn
  ]
  return [...new Set(list.filter(Boolean).map(String))]
}

function idMatchesOwner(idOrJid) {
  if (!idOrJid) return false
  const raw = userOf(idOrJid)
  const pn = normalizePhone(raw)
  const owners = all()
  if (pn && owners.includes(pn)) return true
  if (owners.includes(raw)) return true
  const cached = phoneFromLidCache(idOrJid)
  if (cached && owners.includes(cached)) return true
  return false
}

const isOwner = (jid) => !!jid && idMatchesOwner(jid)

// Cadangan: Baileys kadang menyertakan nomor asli di field alternatif saat pengirim berupa @lid
function isOwnerMsg(msg, extraJid) {
  return collectMsgIds(msg, extraJid).some((j) => idMatchesOwner(j))
}

/**
 * Resolusi async: LID → nomor HP lewat Baileys lidMapping / metadata grup, lalu cek owner.
 * Aman dipanggil tiap pesan; cache hasil agar cek sync berikutnya cepat.
 */
async function resolveOwner(sock, msg, sender) {
  // fromMe TIDAK boleh dipakai sebagai bukti owner: pesan kiriman sendiri/sub-bot
  // juga memenuhi flag ini. Identitas diambil HANYA dari nomor/JID owner yang terdaftar.
  if (isOwner(sender) || isOwnerMsg(msg, sender)) {
    // jika ada pasangan LID+PN di pesan, simpan untuk nanti
    const ids = collectMsgIds(msg, sender)
    const lid = ids.find(isLidJid)
    const pn = ids.map((j) => normalizePhone(userOf(j))).find((d) => isPnId(d) && all().includes(d))
    if (lid && pn) rememberLid(lid, pn)
    return true
  }

  const owners = all()
  if (!owners.length) return false

  const ids = collectMsgIds(msg, sender)
  const lid = ids.find(isLidJid)
  if (!lid || !sock) return false

  // 1) pemetaan LID Baileys
  const lidNum = userOf(lid)
  const mapping = sock.signalRepository?.lidMapping || sock.repository?.lidMapping
  if (mapping?.getPNForLID) {
    for (const candidate of [lid, lidNum + ':0@lid', lidNum]) {
      try {
        let pn = await mapping.getPNForLID(candidate)
        pn = normalizePhone(userOf(pn) || pn)
        if (isPnId(pn)) {
          rememberLid(lid, pn)
          if (owners.includes(pn)) return true
        }
      } catch {}
    }
  }

  // 2) metadata grup (participant membawa jid / phoneNumber / lid)
  const chat = msg?.key?.remoteJid
  if (typeof chat === 'string' && chat.endsWith('@g.us') && typeof sock.groupMetadata === 'function') {
    try {
      const meta = await sock.groupMetadata(chat)
      for (const p of meta?.participants || []) {
        const parts = [p.id, p.lid, p.jid, p.phoneNumber].filter(Boolean).map(String)
        if (!parts.some((x) => userOf(x) === lidNum || x === lid)) continue
        for (const c of parts) {
          const pn = normalizePhone(userOf(c))
          if (isPnId(pn)) {
            rememberLid(lid, pn)
            if (owners.includes(pn)) return true
          }
        }
      }
    } catch {}
  }

  return false
}

function add(idOrJid) {
  const id = normalizePhone(userOf(String(idOrJid).includes('@') ? idOrJid : `${digits(idOrJid)}@s.whatsapp.net`))
  if (!id || all().includes(id)) return false
  store.data.ids.push(id)
  store.save()
  return true
}
function remove(idOrJid) {
  const id = normalizePhone(userOf(String(idOrJid).includes('@') ? idOrJid : `${digits(idOrJid)}@s.whatsapp.net`))
  if (fixed().includes(id)) return 'fixed'
  const i = store.data.ids.indexOf(id)
  if (i === -1) return false
  store.data.ids.splice(i, 1)
  store.save()
  return true
}

// ---- Kode klaim: dicetak di konsol saat bot start, dipakai lewat chat pribadi: .claimowner <kode> ----
const claim = { code: null, expires: 0, tries: new Map() }
function newClaimCode(ttlMs = 30 * 60 * 1000) {
  claim.code = crypto.randomBytes(4).toString('hex').toUpperCase()
  claim.expires = Date.now() + ttlMs
  claim.tries.clear()
  return claim.code
}
function tryClaim(jid, input) {
  const who = normalizePhone(userOf(jid)) || userOf(jid)
  const t = (claim.tries.get(who) || []).filter((x) => Date.now() - x < 10 * 60 * 1000)
  if (t.length >= 5) return { error: 'Terlalu banyak percobaan. Tunggu 10 menit.' }
  if (!claim.code || Date.now() > claim.expires) return { error: 'Tidak ada kode klaim aktif. Restart bot untuk membuat kode baru (lihat konsol).' }
  const a = Buffer.from(String(input || '').trim().toUpperCase())
  const b = Buffer.from(claim.code)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    t.push(Date.now())
    claim.tries.set(who, t)
    return { error: 'Kode salah.' }
  }
  claim.code = null // sekali pakai
  add(jid)
  return { ok: true, id: who }
}

module.exports = {
  isOwner,
  isOwnerMsg,
  resolveOwner,
  add,
  remove,
  all,
  fixed,
  newClaimCode,
  tryClaim,
  store,
  normalizePhone,
  rememberLid
}
