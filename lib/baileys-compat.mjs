// Versi ESM dari lib/baileys-compat.js (untuk fitur engine/vanxone/vanxone yang pakai `import` / require(.mjs)).
// Perbaikan: `default` sekarang objek gabungan (semua named export + properti default), bukan fungsi makeWASocket saja.
// Dulu `(await import('baileys-compat.mjs')).default` -> { getBinaryNodeChild, MessageType, ... } selalu undefined,
// dan `export { default }` bisa error kalau fork Baileys tidak punya default export.
import * as ns from '@whiskeysockets/baileys'
export * from '@whiskeysockets/baileys'

const root = ns.default
const merged = typeof root === 'function' ? function baileysCompat(...a) { return root.apply(this, a) } : {}
for (const k of Object.keys(ns)) if (k !== 'default') merged[k] = ns[k]
if (root && (typeof root === 'object' || typeof root === 'function')) {
  for (const k of Object.getOwnPropertyNames(root)) {
    if (['length', 'name', 'prototype', 'caller', 'arguments'].includes(k) || k in merged) continue
    try { merged[k] = root[k] } catch {}
  }
}
export default merged
