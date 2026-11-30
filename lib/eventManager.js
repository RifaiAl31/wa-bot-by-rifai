// =====================================================================
//  lib/eventManager.js — logika bisnis CRUD acara + pemeriksaan hak akses.
//  Aturan hak: pembuat acara atau owner yang boleh edit/hapus/pause/lanjut.
// =====================================================================
'use strict'

const storage = require('./eventStorage')
const V = require('./eventValidator')
const owners = require('../lib/owners')
const { userOf } = require('../lib/utils')

/** Identitas stabil: nomor HP bila bisa, kalau tidak id JID/LID mentah. */
function identityOf(jid) {
  const raw = userOf(jid)
  return owners.normalizePhone(raw) || raw || ''
}

function canManage(event, ctx = {}) {
  if (!event) return false
  if (ctx.isOwner || owners.isOwner(ctx.sender)) return true
  const who = identityOf(ctx.sender)
  return !!who && (event.createdByKey === who || identityOf(event.createdBy) === who)
}

function create(ctx, draft) {
  const check = V.normalizeEvent(draft)
  if (check.error) return { error: check.error }
  const event = storage.create({
    ...check.value,
    createdBy: String(ctx.sender || ''),
    createdByKey: identityOf(ctx.sender)
  })
  return { event }
}

function update(ctx, id, patch) {
  const event = storage.get(id)
  if (!event) return { error: `Acara ${String(id || '').toUpperCase()} tidak ditemukan.` }
  if (!canManage(event, ctx)) return { error: 'Hanya pembuat acara atau owner yang bisa mengubah acara ini.' }
  const merged = { ...event, ...patch }
  const check = V.normalizeEvent(merged)
  if (check.error) return { error: check.error }
  // Field sistem tidak boleh berubah lewat edit biasa.
  const next = storage.patch(event.id, {
    ...check.value,
    status: event.status,
    lastSentOccurrence: event.lastSentOccurrence,
    createdBy: event.createdBy,
    createdByKey: event.createdByKey,
    createdAt: event.createdAt
  })
  return { event: next }
}

function changeStatus(ctx, id, status) {
  const event = storage.get(id)
  if (!event) return { error: `Acara ${String(id || '').toUpperCase()} tidak ditemukan.` }
  if (!canManage(event, ctx)) return { error: 'Hanya pembuat acara atau owner yang bisa mengubah status acara ini.' }
  if (event.status === status) return { event, unchanged: true }
  return { event: storage.patch(event.id, { status }) }
}

const pause = (ctx, id) => changeStatus(ctx, id, 'paused')
const resume = (ctx, id) => changeStatus(ctx, id, 'active')

function remove(ctx, id) {
  const event = storage.get(id)
  if (!event) return { error: `Acara ${String(id || '').toUpperCase()} tidak ditemukan.` }
  if (!canManage(event, ctx)) return { error: 'Hanya pembuat acara atau owner yang bisa menghapus acara ini.' }
  storage.remove(event.id)
  return { event }
}

const list = () => storage.list().slice().sort((a, b) => String(a.id).localeCompare(String(b.id)))
const detail = (id) => storage.get(id)

/** Jadwal berikutnya yang ditampilkan ke pengguna. */
function scheduleOf(event, nowMs = Date.now()) {
  const todayKey = V.jakartaParts(nowMs).dateKey
  const occurrence = V.nextOccurrence(event, todayKey)
  const announceDate = V.announcementDate(event, occurrence)
  return {
    occurrence,
    occurrenceLabel: V.formatEventDate(occurrence),
    eventTimeLabel: `${V.displayTime(event.eventTime)} WIB`,
    announceLabel: `${V.formatEventDate(announceDate)} pukul ${V.displayTime(event.announcementTime)} WIB`,
    announceTs: V.announcementTs(event, occurrence)
  }
}

module.exports = {
  identityOf, canManage, create, update, pause, resume, remove,
  list, detail, scheduleOf
}
