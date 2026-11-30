// =====================================================================
//  lib/eventValidator.js — validasi + matematika tanggal untuk fitur acara.
//  Semua hitungan memakai "jam dinding Jakarta" (UTC+7) dihitung dari UTC,
//  sehingga tidak bergantung pada timezone server.
// =====================================================================
'use strict'

const OFFSET = 7 * 60 * 60 * 1000 // Asia/Jakarta, tanpa DST
const DAY = 24 * 60 * 60 * 1000

const WEEKDAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const WEEKDAY_ALIAS = {
  minggu: 0, ahad: 0, sun: 0,
  senin: 1, monday: 1,
  selasa: 2, tuesday: 2,
  rabu: 3, wednesday: 3,
  kamis: 4, thursday: 4,
  jumat: 5, "jum'at": 5, jumaat: 5, friday: 5,
  sabtu: 6, saturday: 6
}

const pad = (n) => String(n).padStart(2, '0')
const digits = (s) => String(s || '').replace(/\D/g, '')
const ID_RE = /^ACR-\d{4,}$/

/** Bagian jam/tanggal Jakarta dari epoch ms (server boleh timezone apa saja). */
function jakartaParts(nowMs = Date.now()) {
  const d = new Date(Number(nowMs) + OFFSET)
  const y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, day = d.getUTCDate()
  return {
    y, m, d: day,
    hh: d.getUTCHours(), mm: d.getUTCMinutes(), ss: d.getUTCSeconds(),
    weekday: d.getUTCDay(),
    dateKey: `${y}-${pad(m)}-${pad(day)}`
  }
}

/** "2026-12-07" -> { y, m, d } atau null bila bukan tanggal nyata. */
function parseDateKey(input) {
  const s = String(input || '').trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null
  const [y, m, d] = s.split('-').map(Number)
  if (y < 1970 || y > 2200 || m < 1 || m > 12 || d < 1 || d > 31) return null
  const probe = new Date(Date.UTC(y, m - 1, d))
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) return null
  return { y, m, d }
}

const dateKeyOf = (parts) => `${parts.y}-${pad(parts.m)}-${pad(parts.d)}`
const weekdayOf = (key) => {
  const p = parseDateKey(key)
  return p ? new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay() : null
}
const weekdayName = (w) => WEEKDAYS[Number(w)] || ''
const monthName = (m) => MONTHS[Number(m) - 1] || ''

/** Nama hari / angka (0-6, 7 = Minggu) -> 0..6. */
function normalizeWeekday(input) {
  const raw = String(input || '').trim().toLowerCase().replace(/[.:]/g, '')
  if (/^\d+$/.test(raw)) {
    const n = Number(raw)
    if (n >= 0 && n <= 6) return n
    if (n === 7) return 0
    return null
  }
  return Object.prototype.hasOwnProperty.call(WEEKDAY_ALIAS, raw) ? WEEKDAY_ALIAS[raw] : null
}

/** Terima "18.30", "18:30", "8.30" -> "18:30". */
function parseTime(input) {
  const m = String(input || '').trim().match(/^(\d{1,2})[.:](\d{2})$/)
  if (!m) return null
  const hh = Number(m[1]), mm = Number(m[2])
  if (hh > 23 || mm > 59) return null
  return `${pad(hh)}:${pad(mm)}`
}
const displayTime = (t) => String(t || '').replace(':', '.')

/** Selisih hari kalender (bukan 24 jam wall-clock) antara dua dateKey. */
function daysBetween(fromKey, toKey) {
  const a = parseDateKey(fromKey), b = parseDateKey(toKey)
  if (!a || !b) return NaN
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / DAY)
}

function addDays(key, n) {
  const p = parseDateKey(key)
  if (!p) return null
  const d = new Date(Date.UTC(p.y, p.m - 1, p.d) + Number(n) * DAY)
  return dateKeyOf({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() })
}

function formatEventDate(key) {
  const p = parseDateKey(key)
  if (!p) return String(key || '')
  return `${weekdayName(weekdayOf(key))}, ${p.d} ${monthName(p.m)} ${p.y}`
}

/** Occurrence ke-n (0 = kegiatan pertama) sebagai dateKey. */
const occurrenceDate = (event, n) => addDays(event.firstEventDate, Number(n) * 7)

/** Occurrence pertama yang tanggalnya >= afterKey (untuk tampilan "berikutnya"). */
function nextOccurrence(event, afterKey) {
  const from = afterKey || jakartaParts().dateKey
  const diff = daysBetween(event.firstEventDate, from)
  let n = Number.isFinite(diff) ? Math.max(0, Math.ceil(diff / 7)) : 0
  let key = occurrenceDate(event, n)
  for (let i = 0; i < 4 && key && daysBetween(key, from) > 0; i++) key = occurrenceDate(event, ++n)
  return key
}

/** Waktu pengumuman (epoch ms) untuk sebuah occurrence, di Asia/Jakarta. */
function announcementTs(event, occurrenceKey) {
  const p = parseDateKey(occurrenceKey)
  if (!p) return NaN
  const [hh, mm] = String(event.announcementTime || '19:00').split(':').map(Number)
  const offsetDays = event.announcementMode === 'one_day_before' ? 1 : 0
  // Date.UTC menormalkan tanggal yang melintas bulan/tahun dengan benar.
  return Date.UTC(p.y, p.m - 1, p.d - offsetDays, hh || 0, mm || 0, 0) - OFFSET
}

/** Tanggal pengumuman sebagai dateKey (untuk ditampilkan). */
function announcementDate(event, occurrenceKey) {
  return addDays(occurrenceKey, event.announcementMode === 'one_day_before' ? -1 : 0)
}

function isValidEventId(id) { return ID_RE.test(String(id || '').toUpperCase()) }

const str = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max)

/**
 * Normalisasi + validasi seluruh field acara.
 * Mengembalikan { error } atau { value } (field siap disimpan).
 */
function normalizeEvent(raw = {}) {
  const title = str(raw.title, 120)
  if (!title) return { error: 'Judul acara wajib diisi.' }
  const description = str(raw.description, 2000)
  if (!description) return { error: 'Isi pengumuman wajib diisi.' }
  const location = str(raw.location, 160)
  if (!location) return { error: 'Lokasi kegiatan wajib diisi.' }

  const weekday = typeof raw.weekday === 'number' ? raw.weekday : normalizeWeekday(raw.weekday)
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) return { error: 'Hari tidak valid. Pilih 0-6 atau nama hari (Senin, Selasa, ...).' }

  const firstEventDate = String(raw.firstEventDate || '').trim()
  if (!parseDateKey(firstEventDate)) return { error: 'Tanggal pertama tidak valid. Format: YYYY-MM-DD (contoh 2026-12-07).' }

  const actualWeekday = weekdayOf(firstEventDate)
  if (weekday !== actualWeekday) {
    return {
      error: `${firstEventDate} adalah ${weekdayName(actualWeekday)}. ` +
        `Kirim \`hari ${actualWeekday}\` (atau \`hari ${weekdayName(actualWeekday).toLowerCase()}\`) untuk memperbaikinya.`
    }
  }

  const eventTime = parseTime(raw.eventTime)
  if (!eventTime) return { error: 'Jam kegiatan tidak valid. Format: HH.MM (contoh 18.30).' }

  const announcementMode = raw.announcementMode === 'on_day' || raw.announcementMode === '1' || raw.announcementMode === 1
    ? 'on_day'
    : (raw.announcementMode === 'one_day_before' || raw.announcementMode === '2' || raw.announcementMode === 2
      ? 'one_day_before' : null)
  if (!announcementMode) return { error: 'Mode pengiriman tidak valid. Pilih 1 (hari kegiatan) atau 2 (sehari sebelumnya).' }

  const announcementTime = parseTime(raw.announcementTime)
  if (!announcementTime) return { error: 'Jam pengumuman tidak valid. Format: HH.MM (contoh 19.00).' }

  const targetGroups = [...new Set((Array.isArray(raw.targetGroups) ? raw.targetGroups : [])
    .map((x) => String(x || '').trim()).filter((x) => x.endsWith('@g.us')))]
  if (!targetGroups.length) return { error: 'Pilih minimal satu grup tujuan. Kirim `grup 1` atau `grup all`.' }
  if (targetGroups.length > 50) return { error: 'Maksimal 50 grup per acara.' }

  return {
    value: {
      title, description, location, weekday, firstEventDate, eventTime,
      recurrence: 'weekly', // versi pertama: mingguan tanpa tanggal akhir
      announcementMode, announcementTime,
      timezone: 'Asia/Jakarta',
      targetGroups
    }
  }
}

module.exports = {
  OFFSET, DAY, WEEKDAYS, MONTHS,
  jakartaParts, parseDateKey, dateKeyOf, weekdayOf, weekdayName, monthName,
  normalizeWeekday, parseTime, displayTime, daysBetween, addDays, formatEventDate,
  occurrenceDate, nextOccurrence, announcementTs, announcementDate,
  isValidEventId, normalizeEvent
}
