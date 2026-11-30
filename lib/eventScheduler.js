// =====================================================================
//  lib/eventScheduler — scheduler acara mingguan (satu interval untuk semua).
//
//  Kebijakan:
//  - Satu tick tiap menit; satu flag `running` + try/catch per acara.
//  - Slot dihitung dari OCCURRENCE TERAKHIR yang waktunya sudah lewat, bukan
//    dari "next send" saja, supaya jadwal yang terlewat tidak hilang diam-diam.
//  - Idempotency: kunci `eventId|tanggalKegiatan|groupId`, disimpan permanen.
//  - Missed schedule: hanya mengirim ulang bila keterlambatan <= 30 menit.
//    Lebih lama dari itu ditandai `missed`, TIDAK dikirim (anti banjir pesan).
//  - Retry gagal: maksimal 3 percobaan dengan jeda 2/4/6 menit.
//  - Tidak mengklaim slot saat WhatsApp offline.
// =====================================================================
'use strict'

const storage = require('./eventStorage')
const V = require('./eventValidator')
const R = require('./eventRenderer')

const CATCHUP_MS = 30 * 60 * 1000
const MAX_ATTEMPTS = 3
const RETRY_BASE_MS = 2 * 60 * 1000
const TICK_MS = 60 * 1000

let sock = null
let online = false
let started = false
let running = false
let timer = null
let lastPrune = 0

const runKey = (eventId, dateKey, groupId) => `${String(eventId).toUpperCase()}|${dateKey}|${groupId}`

function isOnline() {
  if (!sock || !online) return false
  const state = sock.ws && sock.ws.readyState
  return state == null || state === 1
}

async function fetchParticipating() {
  try {
    if (typeof sock.groupFetchAllParticipating !== 'function') return null
    return await sock.groupFetchAllParticipating() || null
  } catch (err) {
    console.log('[EVENTS] gagal ambil daftar grup:', err.message)
    return null
  }
}

/** Kandidat occurrence di sekitar "hari ini" Jakarta (maksimal 3). */
function candidateOccurrences(event, nowMs) {
  const todayKey = V.jakartaParts(nowMs).dateKey
  const createdKey = V.jakartaParts(Date.parse(event.createdAt) || nowMs).dateKey
  const diff = V.daysBetween(event.firstEventDate, todayKey)
  if (!Number.isFinite(diff)) return []
  const base = Math.max(0, Math.floor(diff / 7))
  const out = []
  for (const n of [base - 1, base, base + 1]) {
    if (n < 0 || n > 20000) continue
    const key = V.occurrenceDate(event, n)
    if (!key) continue
    // Jangan pernah mengirim kegiatan yang belum terjadi saat acara dibuat.
    if (V.daysBetween(createdKey, key) < 0) continue
    if (!out.includes(key)) out.push(key)
  }
  return out
}

async function processEvent(event, nowMs, catalog) {
  let sentAny = false
  for (const occurrenceKey of candidateOccurrences(event, nowMs)) {
    const announceTs = V.announcementTs(event, occurrenceKey)
    if (!Number.isFinite(announceTs)) continue
    const age = nowMs - announceTs
    if (age < 0) continue // jadwal belum tiba

    // Kebijakan missed: terlalu lama -> tandai sekali, jangan dikirim.
    if (age > CATCHUP_MS) {
      for (const gid of event.targetGroups) {
        const key = runKey(event.id, occurrenceKey, gid)
        if (!storage.getRun(key)) {
          storage.setRun(key, {
            eventId: event.id, eventDate: occurrenceKey, groupId: gid,
            status: 'missed', attempts: 0, lastAttemptAt: nowMs,
            error: `Terlewat ${Math.round(age / 60000)} menit (batas ${Math.round(CATCHUP_MS / 60000)} menit)`
          })
        }
      }
      continue
    }

    const text = R.announcementText(event, occurrenceKey) // snapshot isi pesan
    for (const gid of event.targetGroups) {
      const key = runKey(event.id, occurrenceKey, gid)
      const run = storage.getRun(key)
      if (run && (run.status === 'sent' || run.status === 'missed' || run.status === 'failed_final')) continue
      if (run && run.status === 'failed' && Number(run.nextAttemptAt || 0) > nowMs) continue

      // Grup sudah tidak tersedia / bot bukan anggota -> gagal, catat alasannya.
      if (catalog && !catalog[gid]) {
        storage.setRun(key, {
          eventId: event.id, eventDate: occurrenceKey, groupId: gid,
          status: 'failed', attempts: Number(run?.attempts || 0) + 1,
          lastAttemptAt: nowMs, nextAttemptAt: 0, permanent: true,
          error: 'Bot bukan lagi anggota grup atau grup tidak tersedia', text
        })
        continue
      }

      const attempts = Number(run?.attempts || 0) + 1
      try {
        const raw = sock.__rawSend || sock.sendMessage
        await raw.call(sock, gid, { text })
        storage.setRun(key, {
          eventId: event.id, eventDate: occurrenceKey, groupId: gid,
          status: 'sent', attempts, lastAttemptAt: nowMs,
          sentAt: nowMs, error: '', text
        })
        sentAny = true
      } catch (err) {
        const fatal = attempts >= MAX_ATTEMPTS
        storage.setRun(key, {
          eventId: event.id, eventDate: occurrenceKey, groupId: gid,
          status: fatal ? 'failed_final' : 'failed', attempts,
          lastAttemptAt: nowMs,
          nextAttemptAt: fatal ? 0 : nowMs + RETRY_BASE_MS * attempts,
          error: String(err && err.message || err).slice(0, 300), text
        })
      }
    }
  }
  if (sentAny) {
    const latest = candidateOccurrences(event, nowMs).reduce((acc, k) => (!acc || k > acc ? k : acc), '')
    if (latest && (!event.lastSentOccurrence || latest > event.lastSentOccurrence)) {
      storage.patch(event.id, { lastSentOccurrence: latest })
    }
  }
}

async function tick(nowMs = Date.now()) {
  if (running || !isOnline()) return
  running = true
  try {
    const events = storage.list().filter((e) => e.status === 'active' && Array.isArray(e.targetGroups) && e.targetGroups.length)
    if (!events.length) return
    const catalog = await fetchParticipating()
    for (const event of events) {
      try { await processEvent(event, nowMs, catalog) }
      catch (err) { console.log('[EVENTS] gagal memproses', event.id, err.message) }
    }
    if (nowMs - lastPrune > 24 * 60 * 60 * 1000) { lastPrune = nowMs; storage.pruneRuns() }
  } finally {
    running = false
  }
}

function start() {
  if (started) return
  started = true
  timer = setInterval(() => tick().catch((err) => console.log('[EVENTS] tick gagal:', err.message)), TICK_MS)
  if (timer.unref) timer.unref()
}

/** Dipanggil dari lib/scheduler.js setiap koneksi WhatsApp terbuka. */
function onConnected(s) {
  sock = s
  online = true
  if (s && !s.__eventSchedulerHooked) {
    s.__eventSchedulerHooked = true
    s.ev.on('connection.update', ({ connection }) => {
      if (connection === 'open') { sock = s; online = true }
      if (connection === 'close') online = false
    })
  }
  start()
}

function stop() {
  if (timer) clearInterval(timer)
  timer = null
  started = false
  online = false
}

module.exports = {
  onConnected, start, stop, tick, runKey,
  candidateOccurrences, processEvent,
  CONST: { CATCHUP_MS, MAX_ATTEMPTS, RETRY_BASE_MS, TICK_MS }
}
