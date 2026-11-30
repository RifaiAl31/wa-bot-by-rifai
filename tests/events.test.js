// =====================================================================
//  Pengujian fitur acara (.setacara). Jalankan:
//    cd <project> && node tests/events.test.js
//  Semua pengiriman memakai socket palsu; tidak ada pesan ke grup sungguhan.
// =====================================================================
'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { EventEmitter } = require('node:events')

const { JSDOM } = require('jsdom')
const ROOT = path.resolve(__dirname, '..')
process.chdir(ROOT)
const SCRATCH = path.join(require('node:os').tmpdir(), `luxury-events-test-${process.pid}.json`)
process.env.EVENTS_FILE = SCRATCH
try { fs.unlinkSync(SCRATCH) } catch {}

const V = require('../lib/eventValidator')
const storage = require('../lib/eventStorage')
const manager = require('../lib/eventManager')
const R = require('../lib/eventRenderer')
const scheduler = require('../lib/eventScheduler')
const wizard = require('../lib/eventWizard')
const richsend = require('../lib/richsend')

const OWNER = '6285712563492'
const USER = '6289999999999'
const G1 = '120363000000000001@g.us'
const G2 = '120363000000000002@g.us'
const CATALOG = {
  [G1]: { id: G1, subject: 'Pengajian Muda-Mudi', participants: [1, 2, 3] },
  [G2]: { id: G2, subject: 'Komunitas Teknologi', participants: [1, 2] }
}
const pad = (n) => String(n).padStart(2, '0')
const JAKARTA = (key) => new Date(key + 'T00:00:00Z').getTime() - V.OFFSET
const atJakarta = (y, mo, d, hh, mm) => Date.UTC(y, mo - 1, d, hh, mm, 0) - V.OFFSET

function makeSock() {
  const s = {
    sent: [], relays: [], ev: new EventEmitter(),
    user: { id: `${OWNER}:0@s.whatsapp.net` },
    ws: { readyState: 1 },
    groupFetchAllParticipating: async () => CATALOG
  }
  s.__rawSend = async (jid, content, opts) => { s.sent.push({ jid, text: content.text, opts }); return { key: { id: `raw-${s.sent.length}` } } }
  s.relayMessage = async (jid, payload, opts) => { s.relays.push({ jid, payload, opts }); return {} }
  return s
}

function draftFields(over = {}) {
  return {
    title: 'Pengajian Muda-Mudi', description: 'Pengajian rutin mingguan',
    location: 'Torikunnajjah', weekday: 1, firstEventDate: '2026-12-07',
    eventTime: '18:30', announcementMode: 'one_day_before', announcementTime: '19:00',
    targetGroups: [G1, G2], ...over
  }
}

let passed = 0
function ok(label, cond, extra) {
  assert.ok(cond, label + (extra ? ` — ${extra}` : ''))
  console.log(`  ✓ ${label}`)
  passed++
}
function eq(label, a, b) {
  assert.deepEqual(a, b, `${label}\n  aktual: ${JSON.stringify(a)}\n  harap : ${JSON.stringify(b)}`)
  console.log(`  ✓ ${label}`)
  passed++
}

async function main() {
  console.log('=== 1. Validator + tangkalender Asia/Jakarta ===')
  eq('jakartaParts dari UTC benar', V.jakartaParts(atJakarta(2026, 12, 7, 18, 30)), {
    y: 2026, m: 12, d: 7, hh: 18, mm: 30, ss: 0, weekday: 1, dateKey: '2026-12-07'
  })
  eq('Senin 7 Des + 7 hari', V.addDays('2026-12-07', 7), '2026-12-14')
  eq('lintas tahun: 28 Des + 7 hari', V.addDays('2026-12-28', 7), '2027-01-04')
  eq('lintas bulan + 28 hari', V.addDays('2026-12-07', 28), '2027-01-04')
  eq('nama hari', V.weekdayName(V.weekdayOf('2027-01-04')), 'Senin')
  eq('tolak tanggal palsu', V.parseDateKey('2026-02-30'), null)
  eq('normalisasi jam', V.parseTime('8.5'), null)
  eq('jam sah', V.parseTime('19.00'), '19:00')
  ok('hari sesuai tanggal diterima', !V.normalizeEvent(draftFields()).error)
  ok('hari bertentangan ditolak', !!V.normalizeEvent(draftFields({ weekday: 2 })).error)
  ok('jam pengumuman terpisah dari jam kegiatan',
    V.announcementTs(draftFields(), '2026-12-07') === atJakarta(2026, 12, 6, 19, 0))

  console.log('=== 2. Penyimpanan permanen + penulisan atomik ===')
  const e1 = manager.create({ sender: `${OWNER}@s.whatsapp.net`, isOwner: true }, draftFields())
  ok('acara dibuat', !!e1.event && e1.event.id === 'ACR-0001', e1.error)
  ok('data benar-benar tertulis di file', fs.existsSync(SCRATCH))
  eq('status awal aktif', e1.event.status, 'active')
  storage._reset()
  eq('tetap ada setelah reload (simulasi restart)', storage.get('ACR-0001').title, 'Pengajian Muda-Mudi')
  const e2 = manager.create({ sender: `${USER}@s.whatsapp.net`, isOwner: false }, draftFields({ title: 'Acara kedua' }))
  eq('ID naik', e2.event.id, 'ACR-0002')

  console.log('=== 3. Hak akses pembuat/owner ===')
  const striker = { sender: `${USER}@s.whatsapp.net`, isOwner: false }
  ok('pembuat boleh edit', !manager.update(striker, 'ACR-0002', { location: 'Masjid' }).error)
  ok('orang lain tidak boleh edit acara owner', !!manager.update(striker, 'ACR-0001', { location: 'X' }).error)
  ok('owner boleh edit acara orang lain', !manager.update({ sender: `${OWNER}@s.whatsapp.net`, isOwner: true }, 'ACR-0002', { title: 'Acara kedua edit' }).error)
  ok('orang lain tidak boleh hapus', !!manager.remove(striker, 'ACR-0001').error)
  ok('pause & lanjut', manager.pause(striker, 'ACR-0002').event.status === 'paused' && manager.resume(striker, 'ACR-0002').event.status === 'active')

  console.log('=== 4. Renderer: data dari form + escape HTML ===')
  const injected = draftFields({ title: '<script>alert(1)</script>' })
  const card = R.formCard({ data: injected, groups: [], token: 'abc123' })
  ok('HTML injection diescape', !card.html.includes('<script>alert(1)</script>') && card.html.includes('&lt;script&gt;'))
  const text = R.announcementText(draftFields(), '2026-12-07')
  ok('pratinjau memakai judul dari form', text.includes('*Pengajian Muda-Mudi*'))
  ok('pratinjau memakai tanggal kegiatan', text.includes('Senin, 7 Desember 2026'))
  ok('pratinjau memakai jam kegiatan', text.includes('18.30 WIB'))
  ok('kartu memakai jalur rich yang ada', typeof richsend.buildPayload === 'function')
  const payload = richsend.buildPayload(card.html, 'label', OWNER + '@bot')
  const blob = payload.botForwardedMessage.message.richResponseMessage.unifiedResponse.data
  const json = typeof blob === 'string' ? Buffer.from(blob, 'base64').toString('utf8') : blob.toString('utf8')
  ok('payload berisi richResponseMessage + primitive', JSON.parse(json).sections[0].view_model.primitive.__typename === 'GenAIaeacdsnwHtmlPrimitive')

  // Bersihkan untuk pengujian scheduler yang deterministik.
  for (const ev of storage.list()) storage.remove(ev.id)
  storage._reset()
  scheduler.stop()

  console.log('=== 5. Scheduler: pengiriman hari kegiatan tepat sekali ===')
  scheduler.stop()
  const now1 = atJakarta(2026, 12, 7, 18, 5, 0)
  const sock1 = makeSock()
  const evOnDay = manager.create({ sender: `${OWNER}@s.whatsapp.net`, isOwner: true }, draftFields({
    firstEventDate: '2026-12-07', weekday: 1, announcementMode: 'on_day', announcementTime: '18:04'
  }))
  scheduler.onConnected(sock1)
  await scheduler.tick(now1)
  eq('dua grup menerima satu pesan', sock1.sent.length, 2)
  ok('pesan berisi tanggal kegiatan (bukan tanggal kirim yang di-hardcode)', sock1.sent[0].text.includes('Senin, 7 Desember 2026'))
  ok('nomor JID asli dipakai', sock1.sent.every((x) => [G1, G2].includes(x.jid)))
  await scheduler.tick(now1 + 1000)
  eq('tick lagi tidak mengirim ulang', sock1.sent.length, 2)
  const key1 = scheduler.runKey(evOnDay.event.id, '2026-12-07', G1)
  eq('run record sent', storage.getRun(key1).status, 'sent')
  scheduler.stop()

  console.log('=== 6. Scheduler: sehari sebelum + jam pengumuman ===')
  storage.remove(evOnDay.event.id)
  const sock2 = makeSock()
  const evBefore = manager.create({ sender: `${OWNER}@s.whatsapp.net`, isOwner: true }, draftFields({
    firstEventDate: '2026-12-08', weekday: 2, announcementMode: 'one_day_before', announcementTime: '18:04'
  }))
  scheduler.onConnected(sock2)
  await scheduler.tick(now1)
  eq('terkirim ke 2 grup', sock2.sent.length, 2)
  ok('isi menyebut tanggal kegiatan besok', sock2.sent[0].text.includes('Selasa, 8 Desember 2026'))
  eq('run key memakai tanggal kegiatan', storage.getRun(scheduler.runKey(evBefore.event.id, '2026-12-08', G1)).status, 'sent')
  scheduler.stop()

  console.log('=== 7. Scheduler: jeda, restart, duplikat, gagal, missed ===')
  manager.pause({ sender: `${OWNER}@s.whatsapp.net`, isOwner: true }, evBefore.event.id)
  const sock3 = makeSock()
  scheduler.onConnected(sock3)
  await scheduler.tick(now1 + 5000)
  eq('acara dijeda tidak mengirim', sock3.sent.length, 0)
  manager.resume({ sender: `${OWNER}@s.whatsapp.net`, isOwner: true }, evBefore.event.id)
  storage._reset() // simulasi restart: cache dibaca ulang dari file
  const sock4 = makeSock()
  scheduler.onConnected(sock4)
  await scheduler.tick(now1 + 10000)
  eq('setelah restart tidak mengirim ulang yang sudah sent', sock4.sent.length, 0)
  scheduler.stop()

  const missed = manager.create({ sender: `${OWNER}@s.whatsapp.net`, isOwner: true }, draftFields({
    firstEventDate: '2026-12-08', weekday: 2, announcementMode: 'one_day_before', announcementTime: '15:00'
  }))
  const sock5 = makeSock()
  scheduler.onConnected(sock5)
  await scheduler.tick(now1)
  eq('jadwal terlewat 3 jam tidak dikirim', sock5.sent.length, 0)
  eq('ditandai missed', storage.getRun(scheduler.runKey(missed.event.id, '2026-12-08', G1)).status, 'missed')
  scheduler.stop()

  // Grup hilang -> gagal + alasan.
  const noGroup = manager.create({ sender: `${OWNER}@s.whatsapp.net`, isOwner: true }, draftFields({
    firstEventDate: '2026-12-09', weekday: 3, announcementMode: 'one_day_before', announcementTime: '18:04',
    targetGroups: ['120363099999999999@g.us']
  }))
  const sock6 = makeSock()
  scheduler.onConnected(sock6)
  await scheduler.tick(now1 + 86400000) // 8 Des 18:05 -> pengumuman 9 Des
  eq('grup tidak tersedia tidak dikirim', sock6.sent.length, 0)
  const failedKey = scheduler.runKey(noGroup.event.id, '2026-12-09', '120363099999999999@g.us')
  eq('status failed', storage.getRun(failedKey).status, 'failed')
  ok('alasan kegagalan disimpan', /bukan lagi anggota|tidak tersedia/.test(storage.getRun(failedKey).error || ''))
  scheduler.stop()

  console.log('=== 8. Scheduler: retry terbatas + lintas tahun ===')
  const retryEv = manager.create({ sender: `${OWNER}@s.whatsapp.net`, isOwner: true }, draftFields({
    firstEventDate: '2027-01-04', weekday: 1, announcementMode: 'one_day_before', announcementTime: '18:04',
    targetGroups: [G1]
  }))
  const nowYear = atJakarta(2027, 1, 3, 18, 5, 0)
  const sock7 = makeSock()
  let attempts = 0
  sock7.__rawSend = async (jid, content) => {
    attempts++
    if (attempts <= 1) throw new Error('network down')
    sock7.sent.push({ jid, text: content.text })
  }
  scheduler.onConnected(sock7)
  await scheduler.tick(nowYear)
  eq('percobaan pertama gagal', sock7.sent.length, 0)
  const rk = scheduler.runKey(retryEv.event.id, '2027-01-04', G1)
  eq('status failed setelah gagal', storage.getRun(rk).status, 'failed')
  ok('jeda retry di masa depan', storage.getRun(rk).nextAttemptAt > nowYear)
  await scheduler.tick(storage.getRun(rk).nextAttemptAt + 1)
  eq('retry berhasil', sock7.sent.length, 1)
  ok('tanggal kegiatan lintas tahun benar', /Senin, 4 Januari 2027/.test(sock7.sent[0].text))
  scheduler.stop()

  console.log('=== 9. Wizard formulir: token, sesi, validasi, simpan ===')
  wizard._clear()
  const sockW = makeSock()
  const ctx = { sock: sockW, from: `${G1}`, sender: `${USER}@s.whatsapp.net`, isOwner: false, msg: { key: { id: 'cmd1' } } }
  const beforeWizard = storage.list().length
  await wizard.startCreate(ctx)
  const session = wizard.pending(ctx.from, ctx.sender)
  ok('sesi dibuat dengan token', !!session && /^[0-9a-f]{12}$/.test(session.token))
  eq('belum ada acara tersimpan sebelum simpan', storage.list().length, beforeWizard)
  const type = async (text) => wizard.handle({ sock: sockW, msg: { key: { id: 'm' + text } }, from: ctx.from, sender: ctx.sender, body: text, prefix: '.' })
  await type('judul Pengajian Muda-Mudi')
  await type('isi Pengajian rutin mingguan')
  await type('lokasi Torikunnajjah')
  await type('hari 1')
  await type('tanggal 2026-12-07')
  await type('jam 18.30')
  await type('mode 2')
  await type('jamkirim 19.00')
  await type('grup 1,2')
  eq('dua grup dipilih', session.data.targetGroups.length, 2)
  ok('JID asli tersimpan di sesi', session.data.targetGroups.includes(G1) && session.data.targetGroups.includes(G2))
  await type('hari selasa')
  eq('hari bertentangan ditolak', session.data.weekday, 1)
  await type('pratinjau')
  ok('pratinjau dikirim sebagai kartu rich', sockW.relays.length >= 2)
  ok('teks pratinjau berasal dari input', sockW.sent.some((x) => x.text.includes('*Pengajian Muda-Mudi*') && x.text.includes('Torikunnajjah')))
  const before = storage.list().length
  await type('2')
  eq('simpan menambah satu acara', storage.list().length, before + 1)
  eq('sesi dihapus setelah simpan', wizard.pending(ctx.from, ctx.sender), null)
  const created = storage.list().at(-1)
  eq('acara tersimpan dengan JID grup', created.targetGroups.length, 2)
  eq('pembuat tersimpan', created.createdByKey, USER)
  await type('simpan')
  eq('sesi lain tidak ikut tersimpan', storage.list().length, before + 1)

  console.log('=== 9b. Edit via wizard + konfirmasi hapus command ===')
  wizard._clear()
  const target = manager.create({ sender: `${USER}@s.whatsapp.net`, isOwner: false }, draftFields({ title: 'Acara edit' }))
  const ctxE = { sock: sockW, from: G2, sender: `${USER}@s.whatsapp.net`, isOwner: false, msg: { key: { id: 'e1' } } }
  const er = await wizard.startEdit(ctxE, target.event.id)
  ok('form edit terisi data lama', !!er.session && er.session.data.title === 'Acara edit')
  await wizard.handle({ sock: sockW, msg: { key: { id: 'e2' } }, from: G2, sender: ctxE.sender, body: 'judul Acara edit sukses', prefix: '.' })
  await wizard.handle({ sock: sockW, msg: { key: { id: 'e3' } }, from: G2, sender: ctxE.sender, body: 'simpan', prefix: '.' })
  eq('edit tersimpan', storage.get(target.event.id).title, 'Acara edit sukses')
  const hapus = require('../plugins/acara/hapusacara')
  const replies = []
  const hctx = { sender: ctxE.sender, isOwner: false, args: [target.event.id], prefix: '.', reply: async (t) => { replies.push(t) } }
  await hapus.run(hctx)
  ok('langkah pertama hanya minta konfirmasi', !!storage.get(target.event.id) && replies.length === 1)
  hctx.args = [target.event.id, 'confirm']
  await hapus.run(hctx)
  eq('hapus setelah konfirmasi', storage.get(target.event.id), null)

  console.log('=== 10. Plugin terdaftar & tidak menimpa perintah lama ===')
  const esmload = require('../lib/esmload.js')
  const cats = require('../lib/categories.js')
  const dir = path.join(ROOT, 'plugins', 'acara')
  const found = []
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js'))) {
    const p = esmload.loadFile(path.join(dir, f), path.join(ROOT, 'plugins'))
    found.push({ file: f, hook: p.hook === true, cmds: p.hook ? [] : [].concat(p.command), cat: cats.canon(p.category) })
  }
  eq('7 command + 1 hook', found.filter((x) => !x.hook).length, 7)
  eq('satu hook', found.filter((x) => x.hook).length, 1)
  const cmds = found.flatMap((x) => x.cmds)
  eq('jumlah command unik', new Set(cmds).size, 7)
  ok('semua command berkategori acara', found.filter((x) => !x.hook).every((x) => x.cat === 'acara'))

  console.log('=== 11. Probe kartu + fallback balasan (bukan bukti WhatsApp) ===')
  const richui = require('../lib/richui')
  const cardProbe = R.formCard({
    data: draftFields({ title: '<b>Uji HTML</b> Pengajian' }),
    groups: Object.values(CATALOG), token: 'probe123'
  })
  const sockProbe = makeSock()
  await richui.sendHtml(sockProbe, G1, cardProbe.html, cardProbe.label)
  const relay = sockProbe.relays.at(-1)
  const dataBlob = relay.payload.botForwardedMessage.message.richResponseMessage.unifiedResponse.data
  const blobText = typeof dataBlob === 'string' ? Buffer.from(dataBlob, 'base64').toString('utf8') : dataBlob.toString('utf8')
  const wireHtml = JSON.parse(blobText).sections[0].view_model.primitive.payload
  const dom = new JSDOM(wireHtml)
  ok('kartu ter-encode lewat relayMessage (jalur rich bawaan)', sockProbe.relays.length === 1)
  ok('DOM kartu terbentuk', !!dom.window.document.querySelector('.wrap'))
  ok('nilai formulir tampil di payload', dom.window.document.body.textContent.includes('Pengajian Muda-Mudi'))
  ok('tag HTML dari input tidak dieksekusi', !wireHtml.includes('<b>Uji HTML</b>'))
  const cardreply = require('../lib/cardreply')
  cardreply.cards.set('CARDID123', { map: { '1': 'lihat', '2': 'simpan', '3': 'batal' }, at: Date.now() })
  eq('balasan "2" pada kartu diterjemahkan jadi simpan',
    cardreply.resolve({ message: { extendedTextMessage: { text: '2', contextInfo: { stanzaId: 'CARDID123' } } } }, '2'), 'simpan')
  console.log('  ! Probe DOM hanya membuktikan markup/payload, BUKAN bahwa WhatsApp merender atau tombolnya berfungsi.')

  console.log(`\nSELESAI — ${passed} asersi lulus.`)
  try { fs.unlinkSync(SCRATCH) } catch {}
}

main().catch((err) => {
  console.error('\nGAGAL:', err.stack || err.message)
  try { fs.unlinkSync(SCRATCH) } catch {}
  process.exit(1)
})
