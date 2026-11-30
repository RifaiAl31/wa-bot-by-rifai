// =====================================================================
//  lib/eventWizard.js — alur formulir acara (state sementara, token, TTL).
//
//  State formulir TIDAK pernah disimpan sebagai acara permanen sebelum
//  pengguna mengirim `simpan`. Setiap sesi terikat pada chat + pengirim +
//  token unik dan kedaluwarsa setelah 15 menit.
// =====================================================================
'use strict'

const crypto = require('crypto')
const storage = require('./eventStorage')
const V = require('./eventValidator')
const manager = require('./eventManager')
const R = require('./eventRenderer')

const sessions = new Map()
const TTL = 15 * 60 * 1000
const MAX_SESSIONS = 200

const keyOf = (chat, sender) => `${chat}|${manager.identityOf(sender)}`

async function fetchGroups(sock) {
  try {
    const all = await sock.groupFetchAllParticipating()
    return Object.values(all || {})
      .map((g) => ({ jid: g.id, subject: String(g.subject || g.id), participants: g.participants?.length || 0 }))
      .sort((a, b) => a.subject.localeCompare(b.subject, 'id'))
  } catch (err) {
    console.log('[EVENTS] daftar grup tidak tersedia:', err.message)
    return []
  }
}

function rawSend(sock, jid, text, quoted) {
  const raw = sock.__rawSend || sock.sendMessage
  return raw.call(sock, jid, { text: String(text) }, quoted ? { quoted } : {})
}

function blankData() {
  return {
    title: '', description: '', location: '', weekday: '', firstEventDate: '',
    eventTime: '', recurrence: 'weekly', announcementMode: '', announcementTime: '',
    targetGroups: []
  }
}

function open(ctx, mode, data, id) {
  const token = crypto.randomBytes(6).toString('hex')
  const session = {
    token, chat: ctx.from, sender: ctx.sender, isOwner: !!ctx.isOwner,
    mode, id: id || '', data: { ...blankData(), ...data },
    view: 'form', groups: [], filter: '',
    createdAt: Date.now(), expiresAt: Date.now() + TTL
  }
  if (sessions.size >= MAX_SESSIONS) {
    const oldest = [...sessions.entries()].sort((a, b) => a[1].createdAt - b[1].createdAt)[0]
    if (oldest) sessions.delete(oldest[0])
  }
  sessions.set(keyOf(ctx.from, ctx.sender), session)
  return session
}

async function refresh(session, sock) {
  session.groups = await fetchGroups(sock)
}

async function showForm(session, sock, quoted) {
  await refresh(session, sock)
  const card = R.formCard({
    mode: session.mode, data: session.data, groups: session.groups,
    filter: session.filter, token: session.token, id: session.id,
    prefix: '.'
  })
  await R.sendCard(sock, session.chat, card, R.guideText(session, '.'), { quoted })
}

async function startCreate(ctx) {
  const key = keyOf(ctx.from, ctx.sender)
  let session = sessions.get(key)
  if (session && Date.now() < session.expiresAt) {
    await showForm(session, ctx.sock, ctx.msg)
    return session
  }
  session = open(ctx, 'create', {}, '')
  await showForm(session, ctx.sock, ctx.msg)
  return session
}

async function startEdit(ctx, id) {
  const clean = String(id || '').trim().toUpperCase()
  if (!V.isValidEventId(clean)) return { error: `ID acara tidak valid. Contoh: ACR-0001.` }
  const event = storage.get(clean)
  if (!event) return { error: `Acara ${clean} tidak ditemukan.` }
  if (!manager.canManage(event, ctx)) return { error: 'Hanya pembuat acara atau owner yang bisa mengedit acara ini.' }
  const { createdBy, createdByKey, createdAt, updatedAt, lastSentOccurrence, status, ...data } = event
  const session = open(ctx, 'edit', data, clean)
  await showForm(session, ctx.sock, ctx.msg)
  return { session }
}

function current(session) {
  return sessions.get(keyOf(session.chat, session.sender)) === session
}

function close(session, sock, text) {
  sessions.delete(keyOf(session.chat, session.sender))
  if (sock && text) return rawSend(sock, session.chat, text)
  return Promise.resolve()
}

function setField(session, sock, msg, label, value) {
  session.view = 'form'
  return rawSend(sock, session.chat, `✅ ${label} diperbarui.\nKetik \`lihat\` untuk melihat kartu, \`pratinjau\` untuk melihat pesan, atau \`simpan\` untuk menyimpan.`, msg)
}

async function handle({ sock, msg, from, sender, body, prefix = '.' }) {
  if (!sock || !from || !sender || msg?.key?.fromMe) return false
  const key = keyOf(from, sender)
  const session = sessions.get(key)
  if (!session) return false
  if (Date.now() > session.expiresAt || !current(session)) {
    sessions.delete(key)
    return false
  }

  const raw = String(body || '').trim()
  let cmdText = raw
  if (raw.startsWith(prefix)) {
    const without = raw.slice(prefix.length).trim()
    const first = (without.split(/\s+/)[0] || '').toLowerCase()
    const CONTROLS = new Set([
      'setacara', 'batal', 'lihat', 'form', 'pratinjau', 'preview', 'simpan',
      'judul', 'isi', 'deskripsi', 'lokasi', 'tempat', 'hari', 'tanggal',
      'jam', 'jamkirim', 'mode', 'grup', 'cari', 'bantuan', 'help'
    ])
    if (!CONTROLS.has(first)) {
      // Perintah lain (di luar wizard) harus tetap sampai ke router.
      sessions.delete(key)
      return false
    }
    cmdText = without
  }

  const parts = cmdText.split(/\s+/)
  const cmd = (parts.shift() || '').toLowerCase()
  const rest = parts.join(' ').trim()
  const d = session.data

  const hint = () => rawSend(sock, from, 'Perintah formulir tidak dikenal. Ketik `bantuan` untuk daftar perintah, atau `batal` untuk keluar.', msg)

  if (cmd === 'batal') {
    await close(session, sock, '❌ Formulir acara dibatalkan.')
    return true
  }

  if (cmd === 'bantuan' || cmd === 'help') {
    await rawSend(sock, from, R.guideText(session, prefix), msg)
    return true
  }

  if (cmd === 'lihat' || cmd === 'form' || (cmd === 'setacara' && !rest)) {
    session.view = 'form'
    await showForm(session, sock, msg)
    return true
  }

  if (cmd === 'cari') {
    session.filter = rest.slice(0, 60)
    session.view = 'form'
    await showForm(session, sock, msg)
    return true
  }

  if (cmd === 'grup') {
    await refresh(session, sock)
    const tokens = rest.split(/[\s,]+/).filter(Boolean)
    let picked = []
    if (!tokens.length) return hint()
    if (tokens.some((t) => /^(all|semua)$/i.test(t))) {
      picked = session.groups.map((g) => g.jid)
    } else if (tokens.some((t) => /^(none|kosong)$/i.test(t))) {
      picked = []
    } else {
      for (const t of tokens) {
        const n = Number(t)
        if (!Number.isInteger(n) || n < 1 || n > session.groups.length) {
          await rawSend(sock, from, `⚠️ Nomor grup ${t} tidak tersedia. Ketik \`grup 1\` atau \`grup all\`.`, msg)
          return true
        }
        picked.push(session.groups[n - 1].jid)
      }
    }
    d.targetGroups = [...new Set(picked)]
    return setField(session, sock, msg, 'Grup tujuan', d.targetGroups.length)
  }

  if (cmd === 'judul' || cmd === 'isi' || cmd === 'deskripsi' || cmd === 'lokasi' || cmd === 'tempat') {
    if (!rest) return rawSend(sock, from, `Isi nilai untuk \`${cmd}\`.`, msg)
    const keyMap = { judul: 'title', isi: 'description', deskripsi: 'description', lokasi: 'location', tempat: 'location' }
    d[keyMap[cmd]] = rest
    const labelMap = { title: 'Judul', description: 'Isi pengumuman', location: 'Lokasi' }
    return setField(session, sock, msg, labelMap[keyMap[cmd]], rest)
  }

  if (cmd === 'hari') {
    const w = V.normalizeWeekday(rest)
    if (w == null) return rawSend(sock, from, '⚠️ Hari tidak valid. Kirim `hari 1` (Senin) sampai `hari 7` (Minggu) atau nama harinya.', msg)
    if (d.firstEventDate && w !== V.weekdayOf(d.firstEventDate)) {
      return rawSend(sock, from, `⚠️ Hari tidak sesuai tanggal. ${d.firstEventDate} adalah ${V.weekdayName(V.weekdayOf(d.firstEventDate))}.\nKirim \`hari ${V.weekdayOf(d.firstEventDate)}\` untuk memperbaikinya.`, msg)
    }
    d.weekday = w
    return setField(session, sock, msg, 'Hari', V.weekdayName(w))
  }

  if (cmd === 'tanggal') {
    if (!V.parseDateKey(rest)) return rawSend(sock, from, '⚠️ Tanggal tidak valid. Format `tanggal 2026-12-07` (YYYY-MM-DD, tanggal nyata).', msg)
    const w = V.weekdayOf(rest)
    if (d.weekday !== '' && d.weekday != null && Number(d.weekday) !== w) {
      return rawSend(sock, from, `⚠️ Hari tidak sesuai tanggal. ${rest} adalah ${V.weekdayName(w)}.\nKirim \`hari ${w}\` untuk memperbaikinya.`, msg)
    }
    d.firstEventDate = rest
    return setField(session, sock, msg, 'Tanggal pertama', V.formatEventDate(rest))
  }

  if (cmd === 'jam') {
    const t = V.parseTime(rest)
    if (!t) return rawSend(sock, from, '⚠️ Jam kegiatan tidak valid. Contoh: `jam 18.30`.', msg)
    d.eventTime = t
    return setField(session, sock, msg, 'Jam kegiatan', `${V.displayTime(t)} WIB`)
  }

  if (cmd === 'jamkirim') {
    const t = V.parseTime(rest)
    if (!t) return rawSend(sock, from, '⚠️ Jam pengumuman tidak valid. Contoh: `jamkirim 19.00`.', msg)
    d.announcementTime = t
    return setField(session, sock, msg, 'Jam pengumuman', `${V.displayTime(t)} WIB`)
  }

  if (cmd === 'mode') {
    const m = /^(1|hari|on_day|hd)$/i.test(rest) ? 'on_day'
      : /^(2|sehari|one_day_before|sbh)$/i.test(rest) ? 'one_day_before' : null
    if (!m) return rawSend(sock, from, '⚠️ Mode tidak valid. Kirim `mode 1` (hari kegiatan) atau `mode 2` (sehari sebelum).', msg)
    d.announcementMode = m
    return setField(session, sock, msg, 'Mode pengiriman', m === 'one_day_before' ? 'Sehari sebelum kegiatan' : 'Pada hari kegiatan')
  }

  if (cmd === 'pratinjau' || cmd === 'preview') {
    const check = V.normalizeEvent(d)
    if (check.error) return rawSend(sock, from, `⚠️ ${check.error}\n\n${R.guideText(session, prefix)}`, msg)
    const occurrence = V.nextOccurrence(d)
    session.view = 'preview'
    const card = R.previewCard(d, occurrence, session.token)
    const sent = await R.sendCard(sock, from, card, R.previewText(d, occurrence, session.token), { quoted: msg })
    try {
      if (sent?.key?.id) require('./cardreply').cards.set(sent.key.id, {
        map: { '1': 'lihat', '2': 'simpan', '3': 'batal' }, at: Date.now()
      })
    } catch {}
    return
  }

  if (cmd === 'simpan') {
    const check = V.normalizeEvent(d)
    if (check.error) return rawSend(sock, from, `⚠️ Belum bisa disimpan: ${check.error}`, msg)
    let result
    if (session.mode === 'edit') {
      result = manager.update({ sender: session.sender, isOwner: session.isOwner }, session.id, check.value)
    } else {
      result = manager.create({ sender: session.sender, isOwner: session.isOwner }, check.value)
    }
    if (result.error) return rawSend(sock, from, `⚠️ ${result.error}`, msg)
    const event = result.event
    const s = manager.scheduleOf(event)
    await close(session, sock, [
      `✅ Acara ${event.id} ${session.mode === 'edit' ? 'diperbarui' : 'disimpan'}.`,
      `📌 ${event.title}`,
      `📅 Kegiatan berikutnya: ${s.occurrenceLabel} pukul ${s.eventTimeLabel}`,
      `🔔 Pengumuman: ${s.announceLabel}`,
      `👥 ${event.targetGroups.length} grup tujuan`,
      '',
      `Ketik \`${prefix}daftaracara\` untuk melihat semua acara.`
    ].join('\n'))
    return
  }

  // Angka 1/2/3 hanya bermakna saat kartu pratinjau terakhir ditampilkan.
  if (session.view === 'preview' && /^[123]$/.test(cmd)) {
    if (cmd === '1') { session.view = 'form'; return showForm(session, sock, msg) }
    if (cmd === '2') {
      const check = V.normalizeEvent(d)
      if (check.error) return rawSend(sock, from, `⚠️ ${check.error}`, msg)
      const result = session.mode === 'edit'
        ? manager.update({ sender: session.sender, isOwner: session.isOwner }, session.id, check.value)
        : manager.create({ sender: session.sender, isOwner: session.isOwner }, check.value)
      if (result.error) return rawSend(sock, from, `⚠️ ${result.error}`, msg)
      const s = manager.scheduleOf(result.event)
      return close(session, sock, `✅ Acara ${result.event.id} disimpan.\n📌 ${result.event.title}\n📅 ${s.occurrenceLabel} · ${s.eventTimeLabel}\n🔔 ${s.announceLabel}`)
    }
    return close(session, sock, '❌ Formulir acara dibatalkan.')
  }

  // setacara <subcommand> sudah ditangani di atas; subcommand lain = hint.
  if (cmd === 'setacara') return hint()
  return hint()
}

function pending(chat, sender) {
  const s = sessions.get(keyOf(chat, sender))
  return s && Date.now() <= s.expiresAt ? s : null
}

function _clear() { sessions.clear() }

module.exports = {
  startCreate, startEdit, handle, pending, fetchGroups, rawSend, _clear, TTL,
  keyOf
}
