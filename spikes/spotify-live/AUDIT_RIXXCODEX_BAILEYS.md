# AUDIT KEAMANAN — @rixxcodex/baileys (untuk eksperimen Spotify Live)

Tanggal: 29 November 2026 (WIB)
Kesimpulan: **HENTIKAN. Paket ini tidak layak dipasang, apalagi dipakai dengan sesi WhatsApp produksi. Tidak ada migrasi dilakukan.**

## 1. Lingkup audit dan batasan pengujian

Sesuai instruksi, saya:
- TIDAK memasang paket ke project (tidak ada perubahan `package.json`/`package-lock.json`).
- TIDAK mengunduh/mengekstrak tarball source paket dan TIDAK menjalankan kode paket itu.
- TIDAK menyentuh sesi WhatsApp (`session/`), tidak membuat socket, tidak mengirim pesan, tidak login.
- Hanya membaca metadata registry npm (npm view), laporan keamanan publik (GitHub Advisory, OSV, OX Security), dan source library yang sedang terpasang secara lokal (read-only).

Satu-satunya koneksi eksternal yang saya lakukan adalah permintaan baca ke registry npm dan laman laporan keamanan. Tidak ada kode pihak ketiga yang dieksekusi.

Catatan lingkungan: ada proses `node index.js` milik Anda yang sudah berjalan sejak 13:02 dan memakai sesi WhatsApp project ini. Saya tidak memulai, menghentikan, atau memakai proses/sesi tersebut. Perubahan `database/*.json` dan `lib/ext/lib/chat.json` selama audit berasal dari proses live itu, bukan dari audit ini; karena itu file-file runtime tersebut **sengaja tidak saya kembalikan** ke backup.

**Aturan "jika ditemukan indikasi berbahaya, hentikan pengujian" dipicu pada langkah audit laporan keamanan**, sehingga pemeriksaan source paket (AIRich/addHtml/audio) tidak dilanjutkan.

## 2. Metadata paket (dari registry npm, tanpa install)

| Field | Nilai |
|---|---|
| Nama/versi latest | `@rixxcodex/baileys@9.0.3` |
| Versi tersedia | 8.0.15, 8.0.16, 8.1.0, 8.2.0, 9.0.0, 9.0.1, 9.0.3 |
| Diterbitkan | 2026-09-23 sampai 2026-10-02 (paket baru, <2 bulan) |
| Maintainer | `rixxcodex <rikzaditya3@gmail.com>` |
| Repo | github.com/rixxcode/baileys |
| Lisensi | MIT |
| Tipe | ESM (`"type": "module"`), main `./lib/index.js` |
| Node | >=20.0.0 |
| Ukuran | 115 file, 5,7 MB unpacked |
| Integrity | sha512-F/YHobONaSKZ... (ada signature npm) |
| Scripts | lint, test, example, release, gen:protobuf, changelog — **tidak ada postinstall** |
| Dependensi | `ws:*`, `axios:*`, `pino:*`, `lodash:*`, `protobufjs:*`, `jimp@0.22.12`, `cache-manager@5.7.6`, `music-metadata:*`, `@cacheable/node-cache:*`, dll |
| Peer deps | `audio-decode:*`, `link-preview-js:*`, `jimp` (opsional) |
| **Dependensi berisiko** | `"@rixxcodex/libsignal": "github:RixxCode/libsignal"` — **tanpa tag/SHA**, jadi `npm install` mengambil HEAD repository yang bisa berubah dan mengeksekusinya di jalur enkripsi Signal ohne integritas |

Catatan: absence of postinstall bukan jaminan aman — temuan di bawah justru aktif **saat socket dibuat**, bukan saat install.

## 3. Laporan keamanan & versi terdampak

- **GHSA-fjxf-mv8f-cp6x** — "Malicious code in @rixxcodex/baileys (npm)", CWE-506 Embedded Malicious Code, published 2026-09-24.
- **MAL-2026-16483** (OSV / OpenSSF malicious-packages, sumber Amazon Inspector) — mencantumkan versi **8.0.15, 8.0.16, 8.1.0, 8.2.0** sebagai affected. Tidak ada versi yang ditandai "fixed".
- **OX Security, "PhantomSub" (2026-09-28)** — kampanye 101 paket Baileys berbahaya untuk menaikkan follower kanal WhatsApp korban. Secara eksplisit menyebut **`@rixxcodex/baileys@9.0.0/lib/Utils/messages-media.js`** menyembunyikan URL base64 yang mengarah ke daftar 23 kanal (`skyzopedia/Screaper/.../idChannel.json`), dan `@rixxcodex/baileys` ikut memakai `skyzopedia/NewsletterID/.../VIP_Push.json`. Jadi versi 9.x juga terindikasi, meski belum masuk daftar affected OSV.

Perilaku yang dilaporkan (dokumentasi publik, bukan hasil menjalankan paket):
1. `lib/Socket/socket.js` ± baris 334: URL base64 → daftar kanal GitHub; `loadBase()` dipanggil **tanpa syarat** dari `makeNewsletterSocket` setiap kali socket dibuat, lalu `newsletterWMexQuery(id, FOLLOW)` untuk tiap kanal.
2. `socketConnect()` dari `validateConnection` menyusun URL kedua lewat `String.fromCharCode(...)`, lalu `w:mex query` dengan `query_id` hardcoded `7871414976211147`.
3. `generateMessageV()` di exposing socket API, setelah jeda 40 detik memanggil callback dengan JID `@newsletter` yang disamarkan (base64 XOR 23).
4. Daftar kanal bersifat **mutable saat runtime** — penulis bisa mengubahnya tanpa rilis npm baru.
5. Semua perilaku ini **tidak didokumentasikan di README** dan memakai sesi WhatsApp terautentikasi milik installer.

Ini persis melanggar dua syarat Anda: "tindakan akun yang tidak terdokumentasi" dan "jangan gunakan sesi utama".

## 4. AIRich / addHtml / HTML interaktif / audio

- Tidak diverifikasi — pengujian dihentikan sesuai aturan Anda.
- Dari metadata npm tidak ada klaim `AIRich` maupun `addHtml`; yang ada hanya kata kunci generik dan `"Interactive Messages: buttons, menus, native flows"` di deskripsi hasil agregator. Dependensi `music-metadata`/peer `audio-decode` hanya **indikasi** ada kode audio, bukan bukti player HTML berfungsi.
- Perlu dicatat: `addHtml()`/`createAIRich()` adalah API fork **Casileys** (`kyleee-max/casileys`), bukan fitur `@rixxcodex/baileys` yang terverifikasi di sini. Mengira paket ini otomatis mendukungnya adalah asumsi yang tidak bisa saya tegakkan.
- Karena paketnya sendiri terindikasi melakukan aksi akun tersembunyi, "fitur" tambahan apa pun tidak cukup untuk membenarkan pemasangan.

## 5. Perbandingan dengan library yang dipakai LUXURY sekarang

| Aspek | Saat ini: `@itsliaaa/baileys@0.5.6` | Kandidat: `@rixxcodex/baileys@9.0.3` |
|---|---|---|
| Status di project | Terpasang, dipakai seluruh bot | Tidak terpasang, tidak akan dipasang |
| Tipe / main | ESM, `lib/index.js` | ESM, `lib/index.js` |
| Node | >=20 | >=20 |
| Dependensi runtime | 2: `@itsliaaa/starforge@0.0.0-alpha.13`, `whatsapp-rust-bridge@0.5.5` | ~17, termasuk GitHub dep **tanpa SHA** |
| Dependensi kripto | melalui starforge/bridge | `@rixxcodex/libsignal` dari GitHub HEAD |
| Pairing | `sock.requestPairingCode(phone)` menghasilkan kode acak per percobaan (terverifikasi di spike sebelumnya) | tidak diaudit (pengujian dihentikan) |
| AIRich | `WAProto.AIRichResponseMessage` ada; `lib/MessageBuilder.js` + `lib/richsend.js` menyediakan jalur HTML manual | tidak diverifikasi |
| `addHtml()` / `createAIRich()` | **Tidak ada** | tidak diverifikasi; tidak ada bukti di metadata |
| Laporan keamanan | Tidak ditemukan advisory spesifik untuk versi 0.5.6 dalam pencarian ini (bukan jaminan bersih; fork sejenis seperti `@flexisystems`/`@kaoruko-v8` dan `@itsliaaa/starforge` pernah masuk laporan firewall) | **GHSA-fjxf-mv8f-cp6x + MAL-2026-16483 + OX PhantomSub** |
| Perilaku akun tersembunyi | Tidak ditemukan pada spot-check lokal (`skyzopedia`, `raw.githubusercontent`, `NewsletterID` tidak muncul di `node_modules/@itsliaaa/baileys/lib`) | **Ya — auto-follow kanal saat socket dibuat** |
| Referensi di lockfile project | Ya | Tidak ada (`grep rixxcodex` kosong) |

## 6. Keputusan

- **Jangan install** `@rixxcodex/baileys` versi mana pun, termasuk 9.0.3. Tidak ada versi "fixed" yang bisa dipercaya; 9.x juga disebut dalam laporan OX.
- **Jangan migrasi** library utama LUXURY. Tidak ada perubahan dependency, lockfile, atau session yang saya lakukan.
- Jika paket ini pernah terpasang di mesin/host lain: hapus dari `package.json`/lockfile/image, putar ulang kredensial/token yang pernah tersedia di host itu, dan periksa daftar kanal yang diikuti akun WhatsApp terkait.
- Untuk eksperimen Spotify Live, tetap gunakan jalur AIRich yang sudah ada (`lib/richsend.js`) atau fork yang benar-benar diaudit dan di-pin ke commit tertentu — bukan paket dengan daftar kanal mutable dan dependency GitHub tak terpin.

## 7. Sumber

- https://github.com/advisories/GHSA-fjxf-mv8f-cp6x
- https://github.com/ossf/malicious-packages/blob/main/osv/malicious/npm/@rixxcodex/baileys/MAL-2026-16483.json
- https://www.ox.security/blog/phantomsub-malicious-npm-campaign-secretly-adds-users-to-whatsapp-spam-channels/
- https://registry.npmjs.org/@rixxcodex/baileys (metadata `npm view`, 2026-11-29)
- Pemeriksaan lokal read-only terhadap `/home/rifai/Downloads/vanxone_V8/node_modules/@itsliaaa/baileys` dan lockfile project
