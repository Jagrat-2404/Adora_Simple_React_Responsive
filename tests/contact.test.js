import test from 'node:test'
import assert from 'node:assert/strict'
import handler from '../api/contact.js'

const body = { firstName: 'Test', lastName: 'Visitor', email: 'test@example.com', phone: '+919876543210', service: 'Social Media Marketing', message: 'Please help with our marketing.', turnstileToken: 'test-token' }
const config = { TURNSTILE_SECRET_KEY: 'test-secret', TURNSTILE_HOSTNAMES: 'example.com', RESEND_API_KEY: 'test-key', CONTACT_FROM_EMAIL: 'site@example.com', CONTACT_TO_EMAIL: 'inbox@example.com', UPSTASH_REDIS_REST_URL: 'https://redis.example.com', UPSTASH_REDIS_REST_TOKEN: 'test-token' }

test('contact endpoint validates, protects and sends without false success', async t => {
  const originalFetch = globalThis.fetch
  const originalEnv = { ...process.env }
  Object.assign(process.env, config)
  async function run({ payload = body, method = 'POST', results = [] } = {}) {
    const calls = []
    globalThis.fetch = async (url, options) => {
      calls.push({ url, body: JSON.parse(options.body) })
      const next = results.shift()
      if (next instanceof Error) throw next
      if (!next) throw new Error('Unexpected provider call')
      return { ok: true, json: async () => next }
    }
    const res = { headers: {}, setHeader(k, v) { this.headers[k] = v }, status(code) { this.code = code; return this }, json(data) { this.data = data; return this } }
    await handler({ method, body: payload, headers: { 'content-type': 'application/json' }, socket: { remoteAddress: '127.0.0.1' } }, res)
    return { ...res, calls }
  }
  const verified = { success: true, hostname: 'example.com', action: 'contact' }
  try {
    await t.test('valid submission uses configured inbox and visitor reply-to', async () => {
      const result = await run({ results: [{ result: 1 }, verified, { result: 1 }, { id: 'email-id' }, { id: 'receipt-id' }] })
      assert.equal(result.code, 200)
      assert.equal(result.calls[3].body.reply_to, body.email)
      assert.deepEqual(result.calls[3].body.to, ['inbox@example.com'])
      assert.equal(result.data.confirmationEmailSent, true)
      assert.deepEqual(result.calls[4].body.to, [body.email])
      assert.equal(result.calls[4].body.reply_to, config.CONTACT_TO_EMAIL)
      assert.equal(result.calls[4].body.from, config.CONTACT_FROM_EMAIL)
      assert.match(result.calls[4].body.text, /Hi Test,/)
      assert.match(result.calls[4].body.text, /Social Media Marketing/)
      assert.equal(result.calls[4].body.text.includes(body.message), false)
    })
    await t.test('receipt failure preserves accepted inquiry without claiming email success', async () => {
      for (const receiptResult of [new Error('offline'), {}]) {
        const result = await run({ results: [{ result: 1 }, verified, { result: 1 }, { id: 'email-id' }, receiptResult] })
        assert.equal(result.code, 200)
        assert.equal(result.data.success, true)
        assert.equal(result.data.confirmationEmailSent, false)
        assert.equal(result.calls.length, 5)
      }
    })
    await t.test('rejects malformed input without provider calls', async () => {
      for (const payload of [{ ...body, email: 'invalid' }, { ...body, turnstileToken: '' }, { ...body, message: 'a'.repeat(5001) }, '{']) {
        const result = await run({ payload }); assert.equal(result.code, 400); assert.equal(result.calls.length, 0)
      }
    })
    await t.test('rejects reused tokens, incorrect hosts and actions', async () => {
      for (const verification of [{ success: false }, { ...verified, hostname: 'evil.example' }, { ...verified, action: 'other' }]) {
        const result = await run({ results: [{ result: 1 }, verification] }); assert.equal(result.code, 400); assert.equal(result.calls.length, 2)
      }
    })
    await t.test('rate limits before sending', async () => {
      const result = await run({ results: [{ result: 11 }] }); assert.equal(result.code, 429); assert.equal(result.headers['Retry-After'], '900'); assert.equal(result.calls.length, 1)
      assert.equal((await run({ results: [{ result: 1 }, verified, { result: 4 }] })).code, 429)
    })
    await t.test('Redis and email failures never report success', async () => {
      assert.equal((await run({ results: [new Error('offline')] })).code, 503)
      const result = await run({ results: [{ result: 1 }, verified, { result: 1 }, new Error('offline')] })
      assert.equal(result.code, 503)
      assert.equal(result.calls.length, 4)
    })
    await t.test('missing configuration and unsupported methods fail safely', async () => {
      assert.equal((await run({ method: 'GET' })).code, 405)
      delete process.env.RESEND_API_KEY
      assert.equal((await run()).code, 503)
    })
  } finally {
    globalThis.fetch = originalFetch
    for (const key of Object.keys(config)) { if (originalEnv[key] === undefined) delete process.env[key]; else process.env[key] = originalEnv[key] }
  }
})
