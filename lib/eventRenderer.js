// =====================================================================
//  lib/eventRenderer.js — tampilan Rich HTML (kartu) + teks pendamping.
//  Kartu memakai jalur RICH yang sudah ada di project (lib/richui.js ->
//  lib/richsend.js -> sock.relayMessage). Teks pendamping dikirim lewat
//  sock.__rawSend supaya tetap terbaca di klien yang tidak merender kartu.
// =====================================================================
'use strict'

const richui = require('./richui')
const V = require('./eventValidator')
const manager = require('./eventManager')

const E = (s) => richui.esc(String(s == null ? '' : s))
const row = (k, vHtml) => ({ k: String(k), v: vHtml, raw: true })
const dash = (v) => v ? E(v) : '<span style="opacity:.55">— belum diisi —</span>'
const LINE = '━━━━━━━━━━━━━━━━━━'

async function sendCard(sock, jid, card, plain, opts = {}) {
  let sent = null
  try {
    sent = await richui.sendHtml(sock, jid, card.html, card.label)
  } catch (err) {
    console.log('[EVENT] kartu rich gagal, kirim teks saja:', err.message)
  }
  const raw = sock.__rawSend || sock.sendMessage
  await raw.call(sock, jid, { text: String(plain) }, opts.quoted ? { quoted: opts.quoted } : {})
  return sent
}

/** Isi pengumuman. Fungsi yang SAMA dipakai pratinjau dan scheduler. */
function announcementText(event, occurrenceKey) {
  const dateLabel = V.formatEventDate(occurrenceKey)
  return [
    '📢 *PENGUMUMAN*',
    '',
    LINE,
    '',
    `📌 *${event.title}*`,
    '',
    `📅 ${dateLabel}`,
    '',
    `🕰️ ${V.displayTime(event.eventTime)} WIB`,
    '',
    `📍 ${event.location}`,
    '',
    `📝 ${event.description}`,
    '',
    LINE,
    '',
    'Mohon hadir tepat waktu.'
  ].join('\n')
}

function header(mode, id, token) {
  const bits = ['PENGATUR ACARA']
  if (mode === 'edit') bits.push(id || '')
  if (token) bits.push(`token ${token}`)
  return bits.join(' • ')
}

/** Kartu formulir (tampilan dashboard). Input sebenarnya lewat chat — lihat guideText. */
function formCard({ mode = 'create', data = {}, groups = [], filter = '', token = '', id = '', prefix = '.' }) {
  const body = [
    richui.H.head(mode === 'edit' ? `Edit acara ${E(id)}` : 'Buat acara mingguan baru'),
    richui.H.callout('Isi kolom di bawah dengan mengirim perintah singkat di chat. Kartu ini adalah tampilan; tombol/form HTML tidak dijadikan satu-satunya jalur input.', 'circle-info', 'sky'),
    richui.H.rows([
      row('Judul', dash(data.title)),
      row('Isi pengumuman', dash(data.description)),
      row('Lokasi', dash(data.location)),
      row('Hari', data.weekday != null && data.weekday !== '' ? E(V.weekdayName(data.weekday)) : dash('')),
      row('Tanggal pertama', data.firstEventDate ? E(V.formatEventDate(data.firstEventDate)) : dash('')),
      row('Jam kegiatan', data.eventTime ? E(`${V.displayTime(data.eventTime)} WIB`) : dash('')),
      row('Pengulangan', 'Setiap minggu · berulang selamanya'),
      row('Kirim pengumuman', data.announcementMode === 'one_day_before'
        ? 'Sehari sebelum kegiatan'
        : data.announcementMode === 'on_day' ? 'Pada hari kegiatan' : dash('')),
      row('Jam pengumuman', data.announcementTime ? E(`${V.displayTime(data.announcementTime)} WIB`) : dash('')),
      row('Grup tujuan', data.targetGroups?.length ? E(`${data.targetGroups.length} grup dipilih`) : dash(''))
    ]),
    richui.H.head('Grup WhatsApp tujuan'),
    groupsCard(groups, data.targetGroups || [], filter),
    richui.H.p(`Ketik ${E(prefix)}bantuan di percakapan ini untuk daftar perintah formulir.`)
  ].join('')
  return {
    html: richui.shell({
      icon: 'calendar-days',
      eyebrow: header(mode, id, token),
      title: '',
      body,
      accent: richui.TONES.info,
      cat: 'acara'
    }),
    label: mode === 'edit' ? `Form Edit Acara ${id}` : 'Form Buat Acara'
  }
}

function groupsCard(groups, selected, filter = '') {
  const list = filter
    ? groups.filter((g) => g.subject.toLowerCase().includes(String(filter).toLowerCase()))
    : groups
  if (!list.length) return '<div class="empty">Tidak ada grup yang cocok.</div>'
  const chosen = new Set(selected)
  return `<div class="panel">${list.slice(0, 40).map((g, i) => {
    const on = chosen.has(g.jid)
    return `<div class="row"><div class="k">${on ? '☑' : '☐'} ${E(g.subject)}</div><div class="v">${E(String(i + 1))} · ${E(g.participants || 0)} anggota</div></div>`
  }).join('')}</div>`
}

/** Kartu pratinjau isi pengumuman persis seperti yang akan dikirim. */
function previewCard(draft, occurrenceKey, token) {
  const text = announcementText(draft, occurrenceKey)
  const body = [
    richui.H.head('Pratinjau pengumuman'),
    `<div class="panel"><div class="p" style="white-space:pre-wrap;font-family:monospace">${E(text)}</div></div>`,
    richui.H.callout('Kirim pesan ini ke grup yang dipilih? Balas kartu ini dengan angka 1/2/3, atau ketik perintah yang sama di chat.', 'circle-question', 'amber'),
    richui.H.rows([
      row('1', 'Kembali ke formulir'),
      row('2', 'Simpan acara'),
      row('3', 'Batalkan')
    ]),
    richui.H.p(`Token ${E(token || '-')}`)
  ].join('')
  return {
    html: richui.shell({
      icon: 'paper-plane', eyebrow: header('create', '', token), title: '',
      body, accent: richui.TONES.ok, cat: 'acara'
    }),
    label: 'Pratinjau Pengumuman Acara'
  }
}

function listCard(events, nowMs = Date.now()) {
  const body = events.length
    ? richui.H.rows(events.map((e) => {
      const s = manager.scheduleOf(e, nowMs)
      return row(e.id, `${E(e.title)} · ${E(V.weekdayName(e.weekday))} · ${E(s.occurrence)} · ${E(V.displayTime(e.eventTime))} · ${e.status === 'active' ? 'AKTIF' : 'DIJEDA'}`)
    }))
    : '<div class="empty">Belum ada acara terdaftar.</div>'
  return {
    html: richui.shell({
      icon: 'calendar-days', eyebrow: 'PENGATUR ACARA • daftar', title: '',
      body, accent: richui.TONES.info, cat: 'acara'
    }),
    label: `Daftar Acara (${events.length})`
  }
}

function detailCard(event, nowMs = Date.now()) {
  const s = manager.scheduleOf(event, nowMs)
  const body = [
    richui.H.head(`${E(event.id)} — ${E(event.title)}`),
    richui.H.rows([
      row('Isi', E(event.description)),
      row('Lokasi', E(event.location)),
      row('Hari', E(V.weekdayName(event.weekday))),
      row('Mulai', E(V.formatEventDate(event.firstEventDate))),
      row('Jam kegiatan', E(`${V.displayTime(event.eventTime)} WIB`)),
      row('Pengulangan', 'Setiap minggu, tanpa akhir'),
      row('Mode kirim', event.announcementMode === 'one_day_before' ? 'Sehari sebelum kegiatan' : 'Pada hari kegiatan'),
      row('Jam kirim', E(`${V.displayTime(event.announcementTime)} WIB`)),
      row('Zona waktu', E(event.timezone)),
      row('Status', event.status === 'active' ? 'AKTIF' : 'DIJEDA'),
      row('Berikutnya', E(s.occurrenceLabel)),
      row('Pengumuman berikutnya', E(s.announceLabel)),
      row('Grup tujuan', event.targetGroups.map((g) => `<span class="chip">${E(g)}</span>`).join(' ')),
      row('Dibuat oleh', E(event.createdByKey || event.createdBy || '-'))
    ])
  ].join('')
  return {
    html: richui.shell({
      icon: 'circle-info', eyebrow: `PENGATUR ACARA • ${E(event.id)}`, title: '',
      body, accent: event.status === 'active' ? richui.TONES.ok : richui.TONES.warn, cat: 'acara'
    }),
    label: `Detail Acara ${event.id}`
  }
}

function guideText(session, prefix = '.') {
  const d = session.data
  const chosen = new Set(d.targetGroups || [])
  const shown = (session.groups || []).slice(0, 40)
  const groupLines = shown.map((g, i) => `${i + 1}. ${chosen.has(g.jid) ? '☑' : '☐'} ${g.subject}`)
  return [
    `📅 FORMULIR ACARA ${session.mode === 'edit' ? `(${session.id}) ` : ''}— token ${session.token}`,
    '',
    'Kirim perintah berikut (tanpa titik) di chat ini:',
    'judul <teks> · isi <teks> · lokasi <teks>',
    'hari <0-7|nama> · tanggal <YYYY-MM-DD> · jam <HH.MM>',
    'mode <1=hari kegiatan|2=sehari sebelum> · jamkirim <HH.MM>',
    'grup <nomor,nomor|all|none> · cari <nama grup>',
    'lihat (tampilkan kartu) · pratinjau · simpan · batal',
    '',
    'Nilai sekarang:',
    `• Judul: ${d.title || '—'}`,
    `• Isi: ${d.description || '—'}`,
    `• Lokasi: ${d.location || '—'}`,
    `• Hari: ${d.weekday != null && d.weekday !== '' ? V.weekdayName(d.weekday) : '—'}`,
    `• Tanggal pertama: ${d.firstEventDate || '—'}`,
    `• Jam kegiatan: ${d.eventTime ? V.displayTime(d.eventTime) : '—'} WIB`,
    `• Pengulangan: setiap minggu, selamanya`,
    `• Kirim: ${d.announcementMode === 'one_day_before' ? 'sehari sebelum kegiatan' : d.announcementMode === 'on_day' ? 'pada hari kegiatan' : '—'}`,
    `• Jam pengumuman: ${d.announcementTime ? V.displayTime(d.announcementTime) : '—'} WIB`,
    `• Grup dipilih: ${(d.targetGroups || []).length}`,
    '',
    'Grup tersedia:' + (groupLines.length ? `\n${groupLines.join('\n')}` : '\n—'),
    '',
    `Batalkan kapan saja: ${prefix}batal / kirim batal.`
  ].join('\n')
}

function previewText(draft, occurrenceKey, token) {
  return [
    announcementText(draft, occurrenceKey),
    '',
    '──────────────────',
    `PRATINJAU • token ${token}`,
    'Balas kartu ini atau kirim:',
    '1 = kembali ke formulir',
    '2 = simpan acara',
    '3 = batalkan'
  ].join('\n')
}

function listText(events, nowMs = Date.now(), prefix = '.') {
  if (!events.length) return 'Belum ada acara terdaftar. Buat dengan ' + prefix + 'setacara'
  return [
    `📅 *DAFTAR ACARA* (${events.length})`,
    '',
    ...events.map((e) => {
      const s = manager.scheduleOf(e, nowMs)
      return `${e.id} — *${e.title}*\n   ${V.weekdayName(e.weekday)} · berikutnya ${s.occurrence} · ${V.displayTime(e.eventTime)} WIB · ${e.status === 'active' ? 'AKTIF' : 'DIJEDA'}`
    }),
    '',
    `Detail: ${prefix}detailacara ID · Edit: ${prefix}editacara ID`
  ].join('\n')
}

function detailText(event, nowMs = Date.now(), prefix = '.') {
  const s = manager.scheduleOf(event, nowMs)
  return [
    `📅 *DETAIL ${event.id}*`,
    '',
    `Judul: ${event.title}`,
    `Isi: ${event.description}`,
    `Lokasi: ${event.location}`,
    `Hari: ${V.weekdayName(event.weekday)}`,
    `Kegiatan pertama: ${V.formatEventDate(event.firstEventDate)}`,
    `Jam kegiatan: ${V.displayTime(event.eventTime)} WIB`,
    'Pengulangan: setiap minggu, tanpa akhir',
    `Kirim pengumuman: ${event.announcementMode === 'one_day_before' ? 'sehari sebelum kegiatan' : 'pada hari kegiatan'} pukul ${V.displayTime(event.announcementTime)} WIB`,
    `Zona waktu: ${event.timezone}`,
    `Status: ${event.status === 'active' ? 'AKTIF' : 'DIJEDA'}`,
    `Berikutnya: ${s.occurrenceLabel}`,
    `Pengumuman berikutnya: ${s.announceLabel}`,
    `Terakhir terkirim: ${event.lastSentOccurrence || '—'}`,
    'Grup tujuan:',
    ...event.targetGroups.map((g, i) => `   ${i + 1}. ${g}`),
    '',
    `Perintah: ${prefix}editacara ${event.id} · ${prefix}pauseacara ${event.id} · ${prefix}lanjutacara ${event.id} · ${prefix}hapusacara ${event.id}`
  ].join('\n')
}

module.exports = {
  E, sendCard, announcementText, formCard, previewCard, listCard, detailCard,
  guideText, previewText, listText, detailText, LINE
}
