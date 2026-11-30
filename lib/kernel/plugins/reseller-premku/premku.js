// ───────── premku: menu utama Premku ─────────
import { adapt } from '../../lib/engine/plugins.js'
import { premku as pk } from '../../lib/services/scraper.js'

let handler = async (m, { conn, usedPrefix: p, isOwner }) => {
  const ui = pk.ui(m, conn, p)
  const { quick } = pk

  const rows = [
    { id: `${p}pkproduk`, title: '🛍️ Daftar Produk', description: 'Lihat produk, harga & stok' },
    { id: `${p}pkstok`, title: '📊 Cek Stok', description: 'Pilih produk untuk cek stok realtime' }
  ]
  const buttons = [quick('🛍️ Daftar Produk', `${p}pkproduk`)]
  let body = '*🛒 PREMKU*\n\nPilih menu lewat tombol di bawah.'

  if (isOwner) {
    rows.push(
      { id: `${p}pkprofil`, title: '👤 Profil & Saldo', description: 'Info akun & saldo Premku' },
      { id: `${p}pkriwayat`, title: '🧾 Riwayat Order', description: 'Order terakhir & cek status' },
      { id: `${p}pkdeposit`, title: '💰 Deposit Saldo', description: 'Bayar via QRIS' },
      { id: `${p}pkdepstatus`, title: '🔎 Status Deposit', description: 'Cek deposit terakhir' },
      { id: `${p}pkdepcancel`, title: '🚫 Batalkan Deposit', description: 'Batalkan deposit pending terakhir' }
    )
    buttons.push(quick('👤 Profil & Saldo', `${p}pkprofil`), quick('💰 Deposit Saldo', `${p}pkdeposit`))
    body += `\n\n🔑 API key: ${pk.hasKey() ? '✅ terpasang' : '❌ belum diisi (global.premku.apiKey di config.js)'}`
  }

  buttons.push({ type: 'list', text: '📋 Menu Lengkap', sections: [{ title: 'Premku', rows }] })
  return ui.sendBtn(body, buttons)
}

handler.help = ['premku']
handler.tags = ['reseller-premku']
handler.command = ['premku']
handler.exp = 0

export default adapt(handler, { category: 'reseller-premku' })
