// =====================================================================
//  lib/eventStorage.js — penyimpanan permanen acara + riwayat pengiriman.
//  File: database/events.json (bisa diganti lewat ENV EVENTS_FILE untuk tes).
//  Penulisan aman: tulis ke file .tmp -> fsync -> rename (atomic), jadi tidak
//  ada JSON setengah tertulis bila bot mati mendadak.
// =====================================================================
'use strict'

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const file = process.env.EVENTS_FILE || path.join(__dirname, '..', 'database', 'events.json')
let cache = null

const defaults = () => ({ version: 1, seq: 0, events: [], runs: {} })

function load() {
  if (cache) return cache
  cache = defaults()
  try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (raw && typeof raw === 'object') {
      cache = { ...cache, ...raw }
      if (!Array.isArray(cache.events)) cache.events = []
      if (!cache.runs || typeof cache.runs !== 'object' || Array.isArray(cache.runs)) cache.runs = {}
      cache.seq = Number(cache.seq) || 0
    }
  } catch (err) {
    if (err.code !== 'ENOENT') console.log('[EVENTS] gagal membaca data, mulai kosong:', err.message)
  }
  return cache
}

function save() {
  const data = load()
  const dir = path.dirname(file)
  fs.mkdirSync(dir, { recursive: true })
  const tmp = `${file}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`
  let fd
  try {
    fd = fs.openSync(tmp, 'w')
    fs.writeFileSync(fd, JSON.stringify(data, null, 2))
    fs.fsyncSync(fd)
    fs.closeSync(fd)
    fd = null
    fs.renameSync(tmp, file)
  } catch (err) {
    if (fd) { try { fs.closeSync(fd) } catch {} }
    try { fs.unlinkSync(tmp) } catch {}
    console.log('[EVENTS] gagal menyimpan:', err.message)
    throw err
  }
}

const list = () => load().events
const get = (id) => list().find((e) => e.id === String(id || '').toUpperCase()) || null
const allRuns = () => load().runs
const getRun = (key) => allRuns()[String(key)] || null

function nextId() {
  const data = load()
  data.seq = Number(data.seq) || 0
  data.seq += 1
  const id = `ACR-${String(data.seq).padStart(4, '0')}`
  save()
  return id
}

function create(fields) {
  const now = new Date().toISOString()
  const event = { id: nextId(), ...fields, status: 'active', createdAt: now, updatedAt: now, lastSentOccurrence: null }
  list().push(event)
  save()
  return event
}

function patch(id, changes) {
  const event = get(id)
  if (!event) return null
  Object.assign(event, changes, { updatedAt: new Date().toISOString() })
  save()
  return event
}

function remove(id) {
  const data = load()
  const before = data.events.length
  data.events = data.events.filter((e) => e.id !== String(id || '').toUpperCase())
  for (const key of Object.keys(data.runs)) if (key.startsWith(`${String(id).toUpperCase()}|`)) delete data.runs[key]
  if (data.events.length === before) return false
  save()
  return true
}

function setRun(key, value) {
  load().runs[String(key)] = { ...(load().runs[String(key)] || {}), ...value }
  save()
  return load().runs[String(key)]
}

function deleteRun(key) { delete load().runs[String(key)]; save() }

// Hapus riwayat yang sudah sangat lama supaya file tidak tumbuh tanpa batas.
function pruneRuns(olderThanDays = 120) {
  const data = load()
  const cutoff = Date.now() - olderThanDays * 24 * 60 * 60 * 1000
  let changed = false
  for (const [key, run] of Object.entries(data.runs)) {
    const t = Number(run.sentAt || run.lastAttemptAt || 0)
    if (t && t < cutoff) { delete data.runs[key]; changed = true }
  }
  if (changed) save()
  return changed
}

// Dipakai tes: paksa baca ulang dari file (mis. setelah mengganti EVENTS_FILE).
function _reset() { cache = null }

module.exports = {
  file, load, save, list, get, create, patch, remove,
  nextId, allRuns, getRun, setRun, deleteRun, pruneRuns, _reset
}
