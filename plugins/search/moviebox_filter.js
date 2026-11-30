// search/moviebox_filter — fitur tambahan (plugins.zip), disesuaikan untuk LUXURY
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "movieboxfilter"
  ],
  "category": "search",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur movieboxfilter",
  "usage": ".moviebox_filter"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/movie/moviebox_filter", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/moviebox_filter.js"
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxImp = async (m) => { const r = require(m); return r && r.__esModule ? r : Object.assign({ default: r }, r) };
  const __vxExports = {};
  const fetch = __vxDef(require("../../lib/newlib/fetch.js"));
  
  let handler = async (m, { conn, text, usedPrefix, command }) => {
      if (!text && command !== 'moviebox_filter') return m.reply(`Format salah!\n\nContoh: *${usedPrefix}${command} query*`)
      
      m.reply('Sedang memproses... Mohon tunggu.')
      try {
          let [type, genre, country, year, sort, page, perPage] = (text || '').split('|');
          let url = `${global.web}/api/movie/moviebox_filter?apikey=${global.apikey?.vxapi}&type=${encodeURIComponent(type || '')}&genre=${encodeURIComponent(genre || '')}&country=${encodeURIComponent(country || '')}&year=${encodeURIComponent(year || '')}&sort=${encodeURIComponent(sort || '')}&page=${encodeURIComponent(page || '')}&perPage=${encodeURIComponent(perPage || '')}`
          
          let res = await fetch(url)
          let json = await res.json()
          
          if (json.status && json.result) {
              let resData = json.result;
              
              if (typeof resData === 'string' && (resData.startsWith('http'))) {
                  try {
                      await conn.sendFile(m.chat, resData, 'result', `*LUXURY - MOVIE*`, m)
                  } catch (e) {
                      m.reply(resData)
                  }
              } 
              
              else if (resData.url || resData.image || resData.video) {
                  let mediaUrl = resData.url || resData.image || resData.video;
                  try {
                      await conn.sendFile(m.chat, mediaUrl, 'result', `*LUXURY - MOVIE*`, m)
                  } catch (e) {
                      m.reply(mediaUrl)
                  }
              }
              
              else {
                  let txt = `*LUXURY - MOVIE*\n\n`;
                  for (let k in resData) {
                      if (typeof resData[k] !== 'object' && typeof resData[k] !== 'function') {
                          txt += `*${k}:* ${resData[k]}\n`;
                      }
                  }
                  m.reply(txt.toLowerCase())
              }
          } else {
              m.reply('Gagal memproses data. Cek kembali parameter atau limit API.')
          }
      } catch (e) {
          m.reply('Terjadi kesalahan pada server.')
      }
  }
  handler.help = ['moviebox_filter']
  handler.tags = ['movie']
  handler.command = /^movieboxfilter$/i
  
  
  handler.premium = true
  
  handler.limit = 1;
  
  const __vxDefault = handler

  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  for (const k of ['before', 'all']) { if (typeof __vxExports[k] === 'function' && typeof __vxDefault === 'function' && !__vxDefault[k]) __vxDefault[k] = __vxExports[k] }
  return __vxExports
})
