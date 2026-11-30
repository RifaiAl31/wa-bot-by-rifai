# LUXURY — WhatsApp Bot (V8)

Bot WhatsApp berbasis Baileys (CommonJS). Versi paket: lihat `package.json`.

## Menjalankan

```bash
npm install
npm start
```

## Konfigurasi

- Pengaturan utama ada di `settings.js` (komentar di dalam file).
- Nomor owner utama: `global.ownernumber`, default `6285712563492`; bisa ditimpa lewat env `OWNER_NUMBER`.
- Owner tambahan: `global.owner` atau env `OWNER_NUMBERS` / `OWNERS` (dipisah koma).
- `config.js` adalah adaptor yang membaca `settings.js`; tidak perlu diedit untuk mengganti owner.

Folder runtime (`session/`, `database/`, `data/`, `logs/`, `media/`, `temp/`, `tmp/`) sengaja tidak disertakan dan ada di `.gitignore`.

## Struktur ringkas

- `index.js` — entry point
- `config.js`, `settings.js` — konfigurasi
- `lib/` — helper, adapter, kernel
- `plugins/` — command dan fitur bot
- `assets/`, `docs/`, `tests/` — aset, dokumentasi, pengujian
