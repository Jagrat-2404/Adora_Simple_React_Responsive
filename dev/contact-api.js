import handler from '../api/contact.js'

// Reuse the production handler without exposing server credentials to Vite's client.
export function contactApi(env) {
  return {
    name: 'local-contact-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.split('?')[0] !== '/api/contact') return next()
        res.status = code => { res.statusCode = code; return res }
        res.json = data => {
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(JSON.stringify(data))
          return res
        }
        res.setHeader('Cache-Control', 'no-store')
        try {
          if (req.method === 'POST') {
            const chunks = []
            let length = 0
            for await (const chunk of req) {
              length += chunk.length
              if (length > 16000) {
                res.status(413).json({ error: 'Your inquiry is too large. Please shorten your message.' })
                return
              }
              chunks.push(chunk)
            }
            req.body = Buffer.concat(chunks).toString('utf8')
          }
          await handler(req, res, env)
        } catch {
          if (!res.writableEnded) res.status(500).json({ error: 'We could not process your inquiry. Please try again.' })
        }
      })
    },
  }
}
