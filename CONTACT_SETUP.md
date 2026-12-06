# Contact form setup

The site now submits to `/api/contact`, a Vercel Node function. It verifies Cloudflare Turnstile, rate-limits with Upstash Redis, and sends the inquiry through Resend. No secret keys belong in React source or `VITE_` variables.

After Resend accepts the inquiry email to your inbox, the API sends a separate thank-you email to the visitor using the same verified sender. Replies to this confirmation go to `CONTACT_TO_EMAIL`. The confirmation contains the visitor's first name and selected service, but does not forward their free-text message. Each successful submission normally uses two email sends. If the confirmation fails, the inquiry stays successful and the website explains that no resubmission is needed. No additional environment variables are required.

1. Copy `.env.example` to `.env.local` for local development. Fill the empty values privately. Add the same variables to the Vercel project's Environment Variables for the environments you use.
2. In Cloudflare Turnstile, create a Managed widget and allow your website's hostnames. Set `VITE_TURNSTILE_SITE_KEY` to its public site key and `TURNSTILE_SECRET_KEY` to its secret. Set `TURNSTILE_HOSTNAMES` to the exact comma-separated hostnames you allow (no schemes or paths). The server also requires the widget action `contact`.
3. In Resend, verify the sending domain and add its required DNS records. Set `RESEND_API_KEY`, `CONTACT_FROM_EMAIL` to a sender on that verified domain, and `CONTACT_TO_EMAIL` to the inbox that should receive inquiries. Replies go to the visitor's email address.
4. In Upstash, copy the database's **REST URL** and standard read/write **REST Token**, not the Redis TCP URL or read-only token, into `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
5. Redeploy after adding the variables. Vite embeds the public site key at build time. The server secrets are read at runtime. The SPA rewrite excludes `/api/` so API responses remain JSON.

For local end-to-end development, use `npm run dev` (Node 20+) with `.env.local`. The Vite development middleware serves `/api/contact` using the same handler as Vercel; secrets stay server-side. Restart the dev server after changing environment variables. Allow `localhost` in both your Cloudflare widget settings and `TURNSTILE_HOSTNAMES` when using real keys locally. `npx vercel dev` is also supported; `npm run preview` only previews the static production frontend. Use Cloudflare's documented testing keys for local automated testing, with the matching server test secret and `TURNSTILE_HOSTNAMES=dummy-key-pass`. Never deploy testing keys to production.

The rate limiter permits 10 attempts per IP and 3 verified submissions per email in a 15-minute window. Redis stores only keyed hashes and expiring counters, not inquiry content. Provider failures fail closed and display an error instead of a false success message. Resend acceptance means the email was queued; it does not guarantee inbox delivery.

After deployment, submit a real inquiry with permission and confirm delivery in the destination inbox and Resend dashboard. Check a failed/expired challenge, repeated submissions (429), and an unavailable provider (503). No live email has been sent during implementation.

References: [Turnstile validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/), [Resend email API](https://resend.com/docs/api-reference/emails/send-email), [Upstash REST API](https://upstash.com/docs/redis/features/restapi).
