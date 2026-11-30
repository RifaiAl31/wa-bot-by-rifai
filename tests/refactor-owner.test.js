// Pengujian refactor LUXURY: owner access + identitas + registrasi command.
// Jalankan: cd <project> && node tests/refactor-owner.test.js
'use strict'
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')
const ROOT = path.resolve(__dirname, '..')
process.chdir(ROOT)

const config = require('../config.js')
const owners = require('../lib/owners.js')
const cats = require('../lib/categories.js')
const esmload = require('../lib/esmload.js')

function buildRegistry() {
  const dir = path.join(ROOT, 'plugins')
  const out = []
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith('.')) continue
      const full = path.join(d, e.name)
      if (e.isDirectory()) walk(full)
      else if (/\.(js|mjs|cjs)$/.test(e.name)) {
        try {
          const p = esmload.loadFile(full, dir)
          if (!p || typeof p.run !== 'function' || !p.command) continue
          for (const c of (Array.isArray(p.command) ? p.command : [p.command])) {
            out.push({ cmd: String(c).toLowerCase(), category: cats.canon(p.category), owner: !!p.owner, file: path.relative(dir, full) })
          }
        } catch {}
      }
    }
  }
  walk(dir)
  return out
}

async function main() {
  const OWNER = owners.fixed()[0]
  assert.ok(OWNER, 'konfigurasi owner kosong')
  // jangan biarkan pengujian menulis cache LID ke database runtime
  const realSave = owners.store.save
  const realLids = JSON.parse(JSON.stringify(owners.store.data.lids || {}))
  owners.store.save = () => {}
  owners.store.flush = () => {} // store.js flushAll() saat exit tidak boleh menulis hasil test

  // 1. normalisasi format nomor
  for (const input of [OWNER, `+${OWNER}`, `0${OWNER.slice(2)}`, `${OWNER}@s.whatsapp.net`, `${OWNER}:41@s.whatsapp.net`, `${OWNER}:0@lid`, `${OWNER}@lid`]) {
    assert.equal(owners.normalizePhone(input), OWNER, `normalisasi gagal: ${input}`)
  }
  assert.equal(owners.normalizePhone('abc'), '')

  // 2. owner dikenali dalam semua bentuk JID
  for (const jid of [`${OWNER}@s.whatsapp.net`, `${OWNER}:12@s.whatsapp.net`, `${OWNER}:0@lid`, OWNER]) {
    assert.equal(owners.isOwner(jid), true, `isOwner false untuk ${jid}`)
  }
  assert.equal(owners.isOwner('6289999999999@s.whatsapp.net'), false)

  // 3. resolveOwner: pasangan PN/LID di pesan grup
  const msg = { key: { remoteJid: '6289999999999@g.us', participant: `${OWNER}:3@lid`, participantPn: `${OWNER}@s.whatsapp.net`, id: 'x1' } }
  assert.equal(await owners.resolveOwner(null, msg, `${OWNER}:3@lid`), true)

  // 4. fromMe BUKAN bukti owner
  const fake = { key: { fromMe: true, remoteJid: '6289999999999@s.whatsapp.net', id: 'x2' } }
  assert.equal(await owners.resolveOwner(null, fake, '6289999999999@s.whatsapp.net'), false, 'fromMe tidak boleh memberi akses owner')

  // 5. resolusi LID lewat Baileys lidMapping — owner lolos, non-owner ditolak
  const sock = { signalRepository: { lidMapping: { getPNForLID: async () => `${OWNER}@s.whatsapp.net` } } }
  const lidMsg = { key: { remoteJid: '6289999999999@g.us', participant: '123456789@lid', id: 'x3' } }
  assert.equal(await owners.resolveOwner(sock, lidMsg, '123456789@lid'), true, 'LID → PN owner gagal')
  const otherSock = { signalRepository: { lidMapping: { getPNForLID: async () => '6289999999999@s.whatsapp.net' } } }
  const otherLidMsg = { key: { remoteJid: '6289999999999@g.us', participant: '987654321@lid', id: 'x4' } }
  assert.equal(await owners.resolveOwner(otherSock, otherLidMsg, '987654321@lid'), false, 'LID non-owner tidak boleh jadi owner')
  // 6. kategori yang dihapus tidak dikenal lagi
  for (const cat of ['nsfw', 'panel', 'rich', 'rpg', 'survival', 'vps', 'cek', 'linode']) {
    assert.equal(cats.ALIAS[cat], undefined, `alias kategori ${cat} masih ada`)
  }

  // 7. command terhapus tidak terdaftar, FUN yang dipertahankan masih ada
  const registry = buildRegistry()
  const cmds = new Set(registry.map((x) => x.cmd))
  const banned = ['cekgay', 'gaycheck', 'cekdosa', 'dosacheck', 'cekpaha', 'cekpacar', 'pacarcheck', 'pacaranrate', 'cekkontol', 'kontolcheck', 'ceksange', 'sangecheck', 'ceksetan', 'setancheck', 'cekmemek', 'cekmmk', 'ceklesbi', 'lesbicheck', 'cekwatak', 'watakcheck', 'namagen', 'namafantasi', 'namaff', 'nickgen', 'komikngising', 'ngising', 'boker', 'ngeden', 'pup']
  for (const c of banned) assert.equal(cmds.has(c), false, `command terhapus masih aktif: .${c}`)
  for (const c of ['menu', 'gachaistri', 'gachasuami', 'pacarku', 'bacakomik']) assert.equal(cmds.has(c), true, `command FUN dipertahankan hilang: .${c}`)
  assert.ok(registry.some((x) => x.owner), 'tidak ada command owner-only')
  assert.ok(!registry.some((x) => ['nsfw', 'panel', 'rich', 'rpg', 'survival', 'vps', 'cek'].includes(x.category)), 'kategori terhapus masih terdaftar')

  // 8. simulasi gate handler: owner lolos, user biasa ditolak
  const ownerOnly = registry.filter((x) => x.owner).slice(0, 5)
  assert.ok(ownerOnly.length > 0)
  for (const item of ownerOnly) {
    assert.equal(item.owner && !owners.isOwner('6289999999999@s.whatsapp.net'), true, `user biasa lolos ke .${item.cmd}`)
    assert.equal(item.owner && !owners.isOwner(`${OWNER}@s.whatsapp.net`), false, `owner ditolak di .${item.cmd}`)
  }

  // 9. pairing: tidak ada kode tetap
  const cfgSrc = fs.readFileSync(path.join(ROOT, 'lib/kernel/config.js'), 'utf8')
  assert.ok(!/paircode\s*=\s*['"][^'"]+['"]/.test(cfgSrc), 'paircode tetap masih ada di kernel config')
  const botSrc = fs.readFileSync(path.join(ROOT, 'lib/core/bot.js'), 'utf8')
  assert.ok(botSrc.includes('requestPairingCode(phoneNumber)'), 'requestPairingCode tidak dipakai')
  assert.ok(!botSrc.includes('pairingCode ||'), 'pairing code tetap masih dipakai')

  owners.store.save = realSave
  if (Object.keys(realLids).length) owners.store.data.lids = realLids
  else delete owners.store.data.lids
  console.log(`OK — owner=${OWNER}, commands=${registry.length}, pengujian owner/pairing/registry lolos`)
}

main().catch((err) => { console.error(err); process.exit(1) })
