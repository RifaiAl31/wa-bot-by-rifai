// Spike 003: pencarian metadata tanpa API key (iTunes Search API).
// Nyata: tidak ada data hardcode; semua berasal dari response HTTP.
'use strict'
const fs = require('fs')
const path = require('path')

const ENDPOINT = 'https://itunes.apple.com/search'
const TIMEOUT_MS = 10000
const MAX_BYTES = 512 * 1024

function validate(q) {
  const s = String(q ?? '').trim()
  if (!s || s.length > 120) throw new Error('Query kosong atau terlalu panjang (maks 120 karakter)')
  if (/[\x00-\x1f\x7f]/.test(s)) throw new Error('Query mengandung karakter kontrol')
  if (/<[^>]*>|javascript:|https?:\/\//i.test(s)) throw new Error('Query mengandung markup/URL — ditolak')
  if (!/[\p{L}\p{N}]/u.test(s)) throw new Error('Query tidak memiliki huruf/angka')
  return s
}

async function search(query) {
  const term = validate(query)
  const url = `${ENDPOINT}?${new URLSearchParams({ term, entity: 'song', limit: '5', country: 'ID' })}`
  const ac = new AbortController()
  const timer = setTimeout(() => ac.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(url, { signal: ac.signal, headers: { 'User-Agent': 'LUXURY-spike/1.0' } })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const declared = Number(res.headers.get('content-length') || 0)
    if (declared > MAX_BYTES) throw new Error('Respons terlalu besar')
    const chunks = []
    let size = 0
    for await (const chunk of res.body) {
      size += chunk.length
      if (size > MAX_BYTES) { ac.abort(); throw new Error('Respons melebihi batas 512KB') }
      chunks.push(chunk)
    }
    const json = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    const results = (json.results || []).map((r) => ({
      title: String(r.trackName || ''),
      artist: String(r.artistName || ''),
      album: String(r.collectionName || ''),
      artwork: String(r.artworkUrl100 || '').replace(/\/\d+x\d+bb/, '/600x600bb'),
      durationMs: Number(r.trackTimeMillis || 0),
      previewUrl: String(r.previewUrl || ''),
      trackId: Number(r.trackId || 0)
    })).filter((r) => r.title && r.artist)
    return { query: term, count: results.length, results, source: 'iTunes Search API' }
  } catch (err) {
    if (err.name === 'AbortError') throw new Error(`Timeout ${TIMEOUT_MS}ms / respons terpotong`)
    throw err
  } finally {
    clearTimeout(timer)
  }
}

module.exports = { search, validate }

if (require.main === module) {
  ;(async () => {
    const q = process.argv.slice(2).join(' ') || 'Bohemian Rhapsody Queen'
    const out = path.join(__dirname, 'fixtures', 'search-result.json')
    try {
      const data = await search(q)
      fs.writeFileSync(out, JSON.stringify(data, null, 2))
      console.log(JSON.stringify({ ok: true, source: data.source, query: data.query, count: data.count, first: data.results[0] }, null, 2))
    } catch (err) {
      console.log(JSON.stringify({ ok: false, error: err.message }))
      process.exitCode = 1
    }
  })()
}
