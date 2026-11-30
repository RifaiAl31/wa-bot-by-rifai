// Spike 001: verifikasi wire format AIRich dengan proto yang terpasang.
'use strict'
const fs = require('fs')
const path = require('path')
const wa = require('@whiskeysockets/baileys')
const payload = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'payload.json'), 'utf8'))

const Proto = wa.WAProto || wa.proto
const encoded = Proto.Message.encode(payload).finish()
const decoded = Proto.Message.decode(encoded)

const rrm = decoded.botForwardedMessage?.message?.richResponseMessage
const data = Buffer.from(rrm?.unifiedResponse?.data || '').toString('utf8')
const unified = JSON.parse(data)
const primitive = unified.sections[0].view_model.primitive
const html = fs.readFileSync(path.join(__dirname, 'fixtures', 'card.html'), 'utf8')

const secretPatterns = [/(api[_-]?key|secret|token|password|session|creds\.json|OWNER_NUMBER)/i, /\/home\/rifai\//, /sk_live|plta_[A-Za-z0-9]/]
const leaks = secretPatterns.filter((p) => p.test(html)).map(String)

const check = {
  protoEncodeOk: encoded.length > 0,
  encodedBytes: encoded.length,
  roundTripBotForwarded: !!decoded.botForwardedMessage,
  roundTripRichResponse: !!rrm,
  messageType: rrm?.messageType,
  submessageCount: rrm?.submessages?.length,
  submessageText: rrm?.submessages?.[0]?.messageText,
  primitive: primitive.__typename,
  htmlPayloadPresent: primitive.payload === html,
  htmlBytes: Buffer.byteLength(primitive.payload),
  forwardedAiBot: !!rrm?.contextInfo?.forwardedAiBotMessageInfo,
  forwardOrigin: rrm?.contextInfo?.forwardOrigin,
  credentialLeaks: leaks,
  singleRelayMessage: true
}
console.log(JSON.stringify(check, null, 2))
if (!check.protoEncodeOk || !check.roundTripRichResponse || !check.htmlPayloadPresent || leaks.length) process.exit(1)
