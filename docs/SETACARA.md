# Fitur Acara / Pengumuman Otomatis (.setacara)

Fitur ini menambahkan pengelolaan acara mingguan + pengumuman otomatis ke bot LUXURY tanpa mengubah perintah, branding, koneksi Baileys, atau sistem owner yang sudah ada.

## Perintah

| Perintah | Fungsi | Hak akses |
|---|---|---|
| `.setacara` | Buka formulir Rich HTML pembuatan acara | semua pengguna |
| `.daftaracara` | Daftar semua acara + jadwal berikutnya | semua |
| `.detailacara ID` | Detail lengkap acara | semua |
| `.editacara ID` | Formulir edit dengan data lama terisi | pembuat / owner |
| `.hapusacara ID confirm` | Hapus acara (dua langkah) | pembuat / owner |
| `.pauseacara ID` | Jeda pengiriman otomatis | pembuat / owner |
| `.lanjutacara ID` | Aktifkan kembali | pembuat / owner |

ID acara: `ACR-0001`, `ACR-0002`, ... (nomor urut atomik, tidak dipakai ulang setelah dihapus).

## Contoh alur lengkap

```
.setacara
judul Pengajian Muda-Mudi
isi Pengajian rutin mingguan
lokasi Torikunnajjah
hari 1
tanggal 2026-12-07
jam 18.30
mode 2
jamkirim 19.00
grup 1,2
pratinjau
2
```

Keterangan: `mode 1` = pengumuman pada hari kegiatan, `mode 2` = sehari sebelum. `grup all` memilih semua grup, `grup none` mengosongkan, `cari nama` memfilter daftar grup. `lihat` menampilkan ulang kartu formulir, `batal` membatalkan. Balas kartu pratinjau dengan `1` (kembali), `2` (simpan), `3` (batal) juga didukung lewat mekanisme `cardreply` yang sudah ada di project.

## Arsitektur file

Baru:

- `lib/eventValidator.js` — validasi input + hitungan tanggal kalender Asia/Jakarta (UTC+7), cocok hari vs tanggal pertama, format tanggal Indonesia.
- `lib/eventStorage.js` — penyimpanan `database/events.json`, penulisan atomik (tmp → fsync → rename), CRUD acara + riwayat pengiriman (`runs`).
- `lib/eventManager.js` — logika bisnis CRUD + pemeriksaan hak pembuat/owner + jadwal berikutnya.
- `lib/eventRenderer.js` — kartu Rich HTML (formulir, pratinjau, daftar, detail), teks pengumuman, teks pendamping.
- `lib/eventScheduler.js` — satu interval menit untuk semua acara, idempotency, retry, kebijakan missed.
- `lib/eventWizard.js` — sesi formulir sementara (token 12 hex, TTL 15 menit, terikat chat + pengirim).
- `plugins/acara/*.js` — 7 command + 1 hook `passive` untuk memproses jawaban formulir.
- `tests/events.test.js` — 72 asersi dengan socket palsu (tanpa mengirim ke grup sungguhan).

Diubah:

- `lib/scheduler.js` — satu baris: `eventScheduler.onConnected(s)` saat koneksi WhatsApp terbuka. Tidak ada interval baru dibuat oleh `.setacara`.

## Cara kerja scheduler

- `onConnected()` dipanggil dari `startScheduler(sock)` pada event `connection.update: open`. Satu `setInterval` 60 detik dipakai untuk semua acara, dengan flag `running` dan `try/catch` per acara.
- Untuk setiap acara `active`, scheduler mencari occurrence **terakhir yang waktu pengumumannya sudah lewat** (indeks minggu `base-1`, `base`, `base+1`), bukan hanya occurrence berikutnya. Ini mencegah jadwal terlewat hilang selama seminggu.
- Waktu pengumuman = tanggal kegiatan − 1 hari (mode `one_day_before`) atau tanggal kegiatan (mode `on_day`), pukul `announcementTime`, dihitung sebagai UTC dari jam dinding Jakarta. Tanggal kegiatan selalu maju 7 hari kalender (lintas bulan/tahun aman).
- Idempotency: kunci `ID|TANGGAL_KEGIATAN|JID_GRUP`. Status `sent`, `failed`, `failed_final`, atau `missed` disimpan permanen, jadi restart bot tidak mengirim ulang pesan yang sudah berhasil.
- Kebijakan missed: bila keterlambatan > 30 menit, slot ditandai `missed` dan **tidak dikirim** (anti banjir pesan setelah bot mati). Tidak ada catch-up massal.
- Retry: kegagalan sementara dicoba ulang maksimal 3 kali (jeda 2/4/6 menit) bila WhatsApp online. Jika bot bukan lagi anggota grup / grup tidak ada, dicatat sebagai `failed` dengan alasan tanpa retry.
- Slot tidak diklaim saat WhatsApp offline (`ws.readyState !== 1`).
- Pengumuman dikirim dengan `sock.__rawSend` (teks biasa, tidak dibungkus kartu) ke JID grup yang tersimpan. Isi pesan diambil dari data acara, bukan teks tetap.

## Interaksi Rich HTML — batas yang jujur

Kartu dibuat dengan `lib/richui.js` → `lib/richsend.js` → `sock.relayMessage`, memakai format `richResponseMessage` + `GenAIaeacdsnwHtmlPrimitive` yang sudah dipakai project (bukan library/API baru). Semua nilai pengguna di-`escape` sebelum masuk HTML.

Plugin ini **tidak menganggap form/JavaScript HTML dapat mengirim perintah**. Di fork Baileys ini, tombol kartu bergantung pada availability `window.sendPrompt`/clipboard di renderer WhatsApp (lihat `.uitest`). Karena itu:

- Kartu formulir dan pratinjau bersifat **tampilan** (dashboard, checkbox visual, pratinjau pesan).
- Input sungguhan memakai perintah teks bertahap yang dikirim ke chat — mekanisme yang memang didukung router bot.
- Pratinjau juga bisa dibalas dengan angka `1`/`2`/`3` melalui `lib/cardreply.js` yang sudah terpasang di `lib/core/bot.js`.

Status verifikasi: payload kartu dan escape HTML diuji dengan jsdom (simulasi DOM), dan pemetaan balasan kartu diuji dengan pesan palsu. **Renderdi WhatsApp Android/Web/Desktop dan tombol aslinya belum terverifikasi** — perlu `.uitest` + percobaan pada perangkat Anda. Ini tidak diklaim berfungsi.

## Menjalankan dan menguji

```bash
cd /home/rifai/Downloads/vanxone_V8
node tests/events.test.js      # 72 asersi, socket palsu
node tests/refactor-owner.test.js
npm start                      # jalankan bot sendiri
```

Untuk menguji pengiriman sungguhan, gunakan grup uji yang Anda izinkan. Pengujian otomatis sengaja tidak mengirim ke grup sungguhan.

## Data tersimpan

`database/events.json`:

```json
{
  "version": 1,
  "seq": 1,
  "events": [{
    "id": "ACR-0001",
    "title": "Pengajian Muda-Mudi",
    "description": "Pengajian rutin mingguan",
    "location": "Torikunnajjah",
    "weekday": 1,
    "firstEventDate": "2026-12-07",
    "eventTime": "18:30",
    "recurrence": "weekly",
    "announcementMode": "one_day_before",
    "announcementTime": "19:00",
    "timezone": "Asia/Jakarta",
    "targetGroups": ["120363...@g.us"],
    "status": "active",
    "createdBy": "628...@s.whatsapp.net",
    "createdByKey": "628...",
    "createdAt": "ISO_DATE",
    "updatedAt": "ISO_DATE",
    "lastSentOccurrence": null
  }],
  "runs": {
    "ACR-0001|2026-12-07|120363...@g.us": {
      "status": "sent", "attempts": 1, "sentAt": 123456789, "text": "snapshot isi pesan"
    }
  }
}
```

State formulir sementara **tidak** pernah ditulis ke file ini sebelum tombol/simpan perintah `2` dijalankan.
