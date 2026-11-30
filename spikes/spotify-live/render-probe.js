// Spike 002/004: rendering HTML di WebView-like (jsdom) + probe kemampuan host.
// PENTING: ini BUKAN WhatsApp Android sungguhan; hanya mensimulasikan renderer.
'use strict'
const fs = require('fs')
const path = require('path')
const { JSDOM } = require('jsdom')

const html = fs.readFileSync(path.join(__dirname, 'fixtures', 'card.html'), 'utf8')

function run(withSendPrompt) {
  const sent = []
  const played = []
  const paused = []
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    beforeParse(window) {
      if (withSendPrompt) window.sendPrompt = (c) => sent.push(c)
      // jsdom tidak mengimplementasikan media; stub ini HANYA merekod pemanggilan,
      // bukan membuktikan suara terdengar.
      const setPaused = (el, v) => Object.defineProperty(el, 'paused', { value: v, configurable: true })
      setPaused(window.HTMLMediaElement.prototype, true)
      window.HTMLMediaElement.prototype.play = function () { played.push(this.currentSrc.slice(0, 30)); setPaused(this, false); return Promise.resolve() }
      window.HTMLMediaElement.prototype.pause = function () { paused.push(1); setPaused(this, true) }
    }
  })
  const w = dom.window
  const d = w.document
  const out = {
    scenario: withSendPrompt ? 'dengan sendPrompt' : 'tanpa sendPrompt',
    capabilities: {
      sendPrompt: typeof w.sendPrompt,
      clipboard: !!(w.navigator.clipboard && w.navigator.clipboard.writeText),
      share: typeof w.navigator.share,
      WebSocket: typeof w.WebSocket,
      audioElement: !!d.getElementById('a'),
      nativeAudioPlay: 'jsdom stub (bukan nyata)'
    },
    spotifyLogo: !!d.querySelector('.logo svg'),
    luxuryMusic: d.body.textContent.includes('LUXURY MUSIC'),
    liveBadge: d.body.textContent.includes('LIVE'),
    coverSrc: (d.querySelector('.cover')?.getAttribute('src') || '').slice(0, 60),
    title: d.getElementById('t')?.textContent,
    artist: d.getElementById('ar')?.textContent,
    progressExists: !!d.getElementById('fill'),
    controls: ['play', 'next', 'prev'].filter((id) => !!d.getElementById(id))
  }
  // Play
  d.getElementById('play').click()
  out.afterPlay = { playLabel: d.getElementById('play').textContent, playCalls: played.length }
  // progress bar: simulasikan timeupdate
  const audio = d.getElementById('a')
  Object.defineProperty(audio, 'duration', { value: 200, configurable: true })
  Object.defineProperty(audio, 'currentTime', { value: 50, configurable: true })
  audio.dispatchEvent(new w.Event('timeupdate'))
  out.progressWidth = d.getElementById('fill').style.width
  out.currentTimeLabel = d.getElementById('cur').textContent
  // Pause
  d.getElementById('play').click()
  out.afterPause = { playLabel: d.getElementById('play').textContent, pauseCalls: paused.length }
  // Next / Prev
  d.getElementById('next').click()
  d.getElementById('prev').click()
  out.buttonCommands = sent
  out.fallbackHint = d.getElementById('hint').textContent
  dom.window.close()
  return out
}

const results = [run(false), run(true)]
fs.writeFileSync(path.join(__dirname, 'fixtures', 'render-probe.json'), JSON.stringify(results, null, 2))
console.log(JSON.stringify(results, null, 2))
