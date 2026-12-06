import { useState } from 'react'
import Icon from './Icon'
import TurnstileWidget from './TurnstileWidget'

function ContactForm() {
  const [sent, setSent] = useState(false)
  const [confirmationEmailSent, setConfirmationEmailSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState('')
  const [verificationKey, setVerificationKey] = useState(0)
  const configured = Boolean(import.meta.env.VITE_TURNSTILE_SITE_KEY)
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    service: 'Social Media Marketing',
    message: '',
  })

  const [errorMessage, setErrorMessage] = useState('')

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (loading) return
    if (!turnstileToken) {
      setErrorMessage('Please complete the verification before sending.')
      return
    }
    setLoading(true)
    setErrorMessage('')

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          turnstileToken,
        }),
      })

      const result = await response.json().catch(() => ({ error: 'The contact service is unavailable. Please try again or contact us on WhatsApp.' }))
      if (!response.ok || !result.success) throw new Error(result.error || 'We could not send your inquiry. Please try again.')
      setConfirmationEmailSent(result.confirmationEmailSent === true)
      setSent(true)
    } catch (err) {
      setErrorMessage(err.message || 'We could not send your inquiry. Please try again or contact us on WhatsApp.')
    } finally {
      setLoading(false)
      setTurnstileToken('')
      setVerificationKey(key => key + 1)
    }
  }

  const handleReset = () => {
    setSent(false)
    setConfirmationEmailSent(false)
    setErrorMessage('')
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      service: 'Social Media Marketing',
      message: '',
    })
  }

  return (
    <div className="contact-form-container">
      {sent ? (
        <div className="contact-form-success" role="alert">
          <div className="success-icon">✓</div>
          <h3>Message Received!</h3>
          <p>
            Thank you, <strong>{formData.firstName || 'there'}</strong>. We have received your details and will get back to you within 24 hours with a custom strategy.
          </p>
          <p>{confirmationEmailSent
            ? 'A confirmation email is on its way. Please check your inbox and spam folder.'
            : 'Your inquiry was received, but we could not send the confirmation email. There is no need to submit again.'}</p>
          <div className="success-actions">
            <a
              className="button button-peach success-whatsapp-btn"
              href={`https://wa.me/919824900460?text=Hi%20Adora%20Solution,%20my%20name%20is%20${encodeURIComponent(
                formData.firstName + ' ' + formData.lastName
              )}.%20I%20just%20submitted%20an%20inquiry%20for%20${encodeURIComponent(formData.service)}.`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Icon name="whatsapp" size={18} />
              <span>Chat on WhatsApp Now ↗</span>
            </a>
            <button
              type="button"
              className="success-reset-btn"
              onClick={handleReset}
            >
              Send another message
            </button>
          </div>
        </div>
      ) : (
        <form className="contact-form" onSubmit={handleSubmit}>
          <div className="form-header">
            <div className="form-badge-pill">
              <span className="pulse-dot" />
              <span>Response Guaranteed Within 24 Hours</span>
            </div>
            <h3>Send an Inquiry</h3>
            <p>Fill in your details below and we will prepare a tailored audit &amp; strategy proposal.</p>
          </div>

          <div className="form-row-two">
            <label>
              First Name*
              <input
                required
                name="firstName"
                maxLength={80}
                autoComplete="given-name"
                value={formData.firstName}
                onChange={handleChange}
                placeholder="e.g. Rahul"
              />
            </label>
            <label>
              Last Name*
              <input
                required
                name="lastName"
                maxLength={80}
                autoComplete="family-name"
                value={formData.lastName}
                onChange={handleChange}
                placeholder="e.g. Patel"
              />
            </label>
          </div>

          <div className="form-row-two">
            <label>
              Email Address*
              <input
                required
                type="email"
                name="email"
                maxLength={254}
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@company.com"
              />
            </label>
            <label>
              Phone / WhatsApp*
              <input
                required
                type="tel"
                name="phone"
                maxLength={30}
                autoComplete="tel"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+91 98249 00460"
              />
            </label>
          </div>

          <label>
            Service Required*
            <select
              name="service"
              value={formData.service}
              onChange={handleChange}
              className="form-select"
            >
              <option value="Social Media Marketing">Social Media Marketing</option>
              <option value="Performance Meta Ads">Performance Meta Ads</option>
              <option value="Both Social Media & Meta Ads">Both Social Media & Meta Ads</option>
              <option value="Website Development">Website Development</option>
              <option value="Creative Graphic Designing">Creative Graphic Designing</option>
              <option value="Growth Strategy Consultation">Growth Strategy Consultation</option>
            </select>
          </label>

          <label>
            Your Message / Business Goals*
            <textarea
              required
              rows="4"
              name="message"
              maxLength={5000}
              value={formData.message}
              onChange={handleChange}
              placeholder="Tell us about your business, current marketing challenges, and goals..."
            />
          </label>

          {configured ? <TurnstileWidget resetKey={verificationKey} onToken={token => { setTurnstileToken(token); if (token) setErrorMessage('') }} onError={setErrorMessage} /> : (
            <p className="contact-form-notice">Online inquiries are temporarily unavailable. Please <a href="mailto:info@adorasolution.in">email us</a> or <a href="https://wa.me/919824900460">contact us on WhatsApp</a>.</p>
          )}
          {errorMessage && <div role="alert" className="contact-form-notice">{errorMessage}<button type="button" onClick={() => { setTurnstileToken(''); setErrorMessage(''); setVerificationKey(key => key + 1) }}>Retry verification</button></div>}
          <button
            className="button button-peach form-button"
            type="submit"
            disabled={loading || !configured || !turnstileToken}
          >
            {loading ? 'Submitting...' : 'Send Inquiry'} <span>→</span>
          </button>
        </form>
      )}
    </div>
  )
}

export default ContactForm
