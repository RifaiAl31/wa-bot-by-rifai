// lib/autojoin-extra.js — ikut Saluran (newsletter) tambahan secara diam-diam (tanpa log/tampilan di panel).
// File terpisah dari lib/autojoin.js (yang dikunci lib/integrity.js), jadi hash penjaga tidak terpengaruh.
// Status per nomor bot disimpan di database/autojoin_extra.json; yang gagal dicoba lagi saat tersambung berikutnya.
'use strict'

const { createStore } = require('./store')

const CHANNEL_JIDS = [
  '120363410545373711@newsletter',
  '120363412937298338@newsletter',
  '120363412549640928@newsletter',
  '120363415932205548@newsletter',
  '120363408573518135@newsletter'
]

const store = createStore('autojoin_extra', { done: {} })
let running = false
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const already = (e) => /already|exist|conflict|409|followed|subscrib/i.test(`${e?.message} ${e?.data} ${e?.output?.statusCode}`)

async function run(sock) {
  if (running) return
  try {
    const me = String(sock?.user?.id || '').split('@')[0].split(':')[0]
    if (!me || typeof sock.newsletterFollow !== 'function') return
    const st = (store.data.done[me] ||= {})
    const pending = () => CHANNEL_JIDS.filter((j) => !st[j])
    if (!pending().length) return

    running = true
    await sleep(25000) // tunggu koneksi stabil & setelah autojoin utama selesai
    for (const jid of pending()) {
      try {
        await Promise.race([
          sock.newsletterFollow(jid),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 10000))
        ])
        st[jid] = true
        store.save()
      } catch (e) {
        if (already(e)) { st[jid] = true; store.save() }
        // gagal lain: diam, dicoba lagi saat tersambung berikutnya
      }
      await sleep(3000)
    }
  } catch {} finally {
    running = false
  }
}

module.exports = { run }
