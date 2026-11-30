// lib/kernel/handler.js — jembatan: fitur kernel (mis. bota.js: AI menjalankan perintah) memanggil handler pesan LUXURY.
// Dulu file ini tidak ada -> `import('../../handler.js')` gagal ("Cannot find module") dan BOTA tidak bisa menjalankan fitur apa pun.
export async function handler(sock, fake) {
  const run = global.__vxHandleUpsert
  if (typeof run !== 'function') throw new Error('handler pesan LUXURY belum siap')
  const key = { ...(fake.key || {}) }
  const raw = {
    key,
    pushName: fake.pushName || fake.name || '',
    messageTimestamp: Math.floor(Date.now() / 1000),
    message: { conversation: String(fake.body || fake.text || '') }
  }
  return run(sock, { messages: [raw], type: 'notify' })
}
export default { handler }
