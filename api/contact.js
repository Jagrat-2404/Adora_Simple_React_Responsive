import { createHmac } from 'node:crypto'

const services = new Set(['Social Media Marketing', 'Performance Meta Ads', 'Both Social Media & Meta Ads', 'Website Development', 'Creative Graphic Designing', 'Growth Strategy Consultation'])
const rateScript = `local count = redis.call('INCR', KEYS[1]); if count == 1 then redis.call('EXPIRE', KEYS[1], 900) end; return count`

async function post(url, body, headers = {}) {
  const response = await fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body), signal: AbortSignal.timeout(8000),
  })
  if (!response.ok) throw new Error('Provider request failed')
  return response.json()
}

export default async function handler(req, res, env = process.env) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed.' })
  }
  if (!req.headers['content-type']?.includes('application/json')) return res.status(415).json({ error: 'Please submit the contact form.' })
  const required = ['TURNSTILE_SECRET_KEY', 'TURNSTILE_HOSTNAMES', 'RESEND_API_KEY', 'CONTACT_FROM_EMAIL', 'CONTACT_TO_EMAIL', 'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN']
  if (required.some(key => !env[key])) return res.status(503).json({ error: 'The contact form is temporarily unavailable. Please contact us by email or WhatsApp.' })

  let body
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    if (!body || Array.isArray(body) || Buffer.byteLength(JSON.stringify(body)) > 16000) throw new Error('Invalid body')
  } catch {
    return res.status(400).json({ error: 'Please check your form details.' })
  }
  const fields = { firstName: 80, lastName: 80, email: 254, phone: 30, service: 80, message: 5000, turnstileToken: 2048 }
  const data = {}
  for (const [key, max] of Object.entries(fields)) {
    if (typeof body[key] !== 'string' || !body[key].trim() || body[key].length > max) return res.status(400).json({ error: 'Please complete all fields and keep your message under 5,000 characters.' })
    data[key] = body[key].trim()
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || !/^[+()\d\s.-]{7,30}$/.test(data.phone) || !services.has(data.service) || /[\r\n]/.test(data.firstName + data.lastName)) {
    return res.status(400).json({ error: 'Please check your name, email, phone number and service.' })
  }
  try {
    // Vercel supplies this header; outside Vercel use the connection address.
    const ip = (env.VERCEL ? req.headers['x-vercel-forwarded-for']?.split(',')[0]?.trim() : req.socket?.remoteAddress) || 'unknown'
    const hash = value => createHmac('sha256', env.TURNSTILE_SECRET_KEY).update(value).digest('hex')
    const limit = async (key, maximum) => {
      const result = await post(env.UPSTASH_REDIS_REST_URL, ['EVAL', rateScript, '1', `contact:${key}`], { Authorization: `Bearer ${env.UPSTASH_REDIS_REST_TOKEN}` })
      if (result.error || !Number.isInteger(result.result)) throw new Error('Rate limit unavailable')
      return result.result <= maximum
    }
    if (!await limit(`ip:${hash(ip)}`, 10)) {
      res.setHeader('Retry-After', '900')
      return res.status(429).json({ error: 'Too many attempts. Please try again in 15 minutes.' })
    }
    const verification = await post('https://challenges.cloudflare.com/turnstile/v0/siteverify', { secret: env.TURNSTILE_SECRET_KEY, response: data.turnstileToken })
    const hosts = env.TURNSTILE_HOSTNAMES.split(',').map(host => host.trim()).filter(Boolean)
    if (!verification.success || verification.action !== 'contact' || !hosts.includes(verification.hostname)) return res.status(400).json({ error: 'Verification expired or failed. Please verify again.' })
    if (!await limit(`email:${hash(data.email.toLowerCase())}`, 3)) {
      res.setHeader('Retry-After', '900')
      return res.status(429).json({ error: 'You have sent several inquiries. Please try again in 15 minutes.' })
    }
    const result = await post('https://api.resend.com/emails', {
      from: env.CONTACT_FROM_EMAIL, to: [env.CONTACT_TO_EMAIL], reply_to: data.email,
      subject: `New Adora inquiry: ${data.service}`,
      text: `Name: ${data.firstName} ${data.lastName}\nEmail: ${data.email}\nPhone: ${data.phone}\nService: ${data.service}\n\n${data.message}`,
    }, { Authorization: `Bearer ${env.RESEND_API_KEY}` })
    if (!result.id) throw new Error('Email not accepted')
    // The inquiry has already been accepted. A receipt failure must not prompt
    // the visitor to resubmit and create a duplicate inquiry.
    let confirmationEmailSent = false
    try {
      const receipt = await post('https://api.resend.com/emails', {
        from: env.CONTACT_FROM_EMAIL,
        to: [data.email],
        reply_to: env.CONTACT_TO_EMAIL,
        subject: 'Thank you for contacting Adora Solution',
        text: `Hi ${data.firstName},\n\nThank you for reaching out to Adora Solution! We've received your inquiry about ${data.service}.\n\nOur team will review your requirements and get back to you within 24 hours to discuss how we can help your business grow.\n\nIf you would like to add anything, simply reply to this email. You can also connect with us on WhatsApp: https://wa.me/919824900460\n\nWe look forward to learning more about your business.\n\nWarm regards,\nThe Adora Solution Team\nhttps://adorasolution.in\n\nYou received this confirmation because this email address was entered in our contact form. If you didn't submit an inquiry, you can ignore this message.`,
      }, { Authorization: `Bearer ${env.RESEND_API_KEY}` })
      confirmationEmailSent = Boolean(receipt.id)
    } catch {
      // No secrets or visitor details in logs; report receipt status to the UI.
    }
    return res.status(200).json({ success: true, confirmationEmailSent })
  } catch {
    // Never expose provider responses, secrets, or inquiry content in logs.
    return res.status(503).json({ error: 'We could not send your inquiry. Please try again, or contact us by email or WhatsApp.' })
  }
}
