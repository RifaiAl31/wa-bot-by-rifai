// maker/marktulis — tulisan di atas gambar latar (kanvas), gaya tebal & memanjang. Teks dari argumen atau balasan.
const axios = require('axios')

const BG_URL = 'https://raw.githubusercontent.com/rzkrohan/image-canvas/refs/heads/main/IMG-20261110-WA0238.jpg'
const FONT_URL = 'https://raw.githubusercontent.com/rzkrohan/Font/2e114f4712fbab9e290cb822ab7bfe0b02bbcaab/arialnarrow.ttf'
let assets = null

async function loadAssets() {
  if (assets) return assets
  const { loadImage, GlobalFonts } = require('@napi-rs/canvas')
  const get = async (url) => Buffer.from((await axios.get(url, { responseType: 'arraybuffer', timeout: 30000 })).data)
  const bg = await loadImage(await get(BG_URL))
  let family = 'Arial Narrow'
  try { GlobalFonts.register(await get(FONT_URL), family) } catch { family = 'sans-serif' }
  assets = { bg, family }
  return assets
}

module.exports = {
  name: 'marktulis',
  command: ['marktulis', 'tulismark', 'markquote'],
  category: 'maker',
  desc: 'Tulis teks di atas gambar latar bergaya tebal',
  usage: '<teks> (atau balas pesan)',
  run: async ({ sock, msg, from, text, prefix, command, react, reply }) => {
    const ctx = msg.message?.extendedTextMessage?.contextInfo
    const q = ctx?.quotedMessage
    const quotedText = q?.conversation || q?.extendedTextMessage?.text || ''
    const content = String(text || quotedText || '').trim().slice(0, 120)
    if (!content) return reply(`Masukkan teksnya.\nContoh: ${prefix}${command} mark tidur, besok ban grup lagi`)
    react?.('⏳')
    try {
      const { createCanvas } = require('@napi-rs/canvas')
      const { bg, family } = await loadAssets()
      const width = 1594, height = 3200
      const atasbawah = -650, kanankiri = -300
      const areaWidth = 650, areaHeight = 800
      const lineSpacing = 1.0, boldSize = 1, stretchY = 2, stretchX = 1
      const maxChars = 10, maxWords = 2

      const canvas = createCanvas(width, height)
      const c = canvas.getContext('2d')
      c.drawImage(bg, 0, 0, width, height)

      const words = content.split(/\s+/)
      const lines = []
      let line = []
      for (const word of words) {
        const total = line.join('').length + word.length
        if (line.length >= maxWords || total > maxChars || word.length >= maxChars) {
          if (line.length) lines.push(line.join(' '))
          line = [word]
        } else line.push(word)
      }
      if (line.length) lines.push(line.join(' '))

      const extra = boldSize * 2
      let fontSize = 400
      while (fontSize > 20) {
        c.font = `${fontSize}px "${family}"`
        const lh = fontSize * lineSpacing * stretchY
        const widthFits = lines.every((t) => c.measureText(t).width * stretchX + extra * stretchX <= areaWidth)
        if (widthFits && lines.length * lh <= areaHeight) break
        fontSize -= 2
      }
      c.font = `${fontSize}px "${family}"`
      c.fillStyle = '#18362F'
      c.strokeStyle = '#18362F'
      c.lineJoin = 'round'
      c.lineWidth = extra
      c.globalAlpha = 1
      c.textAlign = 'center'
      c.textBaseline = 'middle'

      const lineHeight = fontSize * lineSpacing * stretchY
      const startY = height / 2 + atasbawah - (lines.length * lineHeight) / 2 + lineHeight / 2
      lines.forEach((t, i) => {
        c.save()
        c.translate(width / 2 + kanankiri, startY + i * lineHeight)
        c.scale(stretchX, stretchY)
        c.strokeText(t, 0, 0)
        c.fillText(t, 0, 0)
        c.restore()
      })

      const output = await canvas.encode('jpeg', 95)
      await sock.sendMessage(from, { image: output, mimetype: 'image/jpeg' }, { quoted: msg })
      react?.('✅')
    } catch (e) {
      react?.('❌')
      reply(`❌ Gagal membuat gambar: ${e.message}`)
    }
  }
}
