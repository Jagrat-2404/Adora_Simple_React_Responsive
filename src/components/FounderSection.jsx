import Container from './Container'
import SectionLabel from './SectionLabel'

export default function FounderSection() {
  return (
    <section className="section founder-section" aria-labelledby="founder-title">
      <Container>
        <div className="founder-heading">
          <SectionLabel>Meet the founder</SectionLabel>
          <h2 id="founder-title">The Vision Behind<br /><em>Adora Solution.</em></h2>
        </div>
        <div className="founder-grid">
          <figure className="founder-portrait">
            <img src="/dhruv-rawal-founder.jpeg" alt="Dhruv Rawal, Founder and CEO of Adora Solution" width="720" height="1604" loading="lazy" />
            <figcaption><h3>Dhruv Rawal</h3><p>Founder &amp; CEO, Adora Solution</p></figcaption>
          </figure>
          <div className="founder-story">
            <blockquote>I believe great marketing is not just about being visible. It&apos;s about building a brand that people recognise, trust and choose.</blockquote>
            <p>I&apos;m Dhruv Rawal, Founder of Adora Solution, a digital marketing agency built with a clear vision: to help businesses grow through strategic marketing, meaningful creativity and performance-driven advertising.</p>
            <p>My journey into digital marketing started with a simple observation — many great businesses have exceptional products and services, but struggle to communicate their value to the right audience.</p>
            <p>That&apos;s where I saw an opportunity.</p>
            <p>At Adora Solution, we work with startups, D2C brands and growing businesses to build stronger digital identities, create meaningful connections with their audiences and generate business opportunities through strategic social media marketing and Meta advertising.</p>
            <p>I believe in understanding a business before marketing it, building strategies around real business goals and focusing on results rather than just numbers on a screen.</p>
            <p>For me, Adora Solution is more than a marketing agency. It&apos;s a vision to make strategic, result-oriented digital marketing accessible to ambitious businesses and help them build brands that stand out in an increasingly competitive world.</p>
            <p className="founder-closing">We&apos;re not here just to market businesses. We&apos;re here to help build them.</p>
            <div className="founder-signature"><strong>— Dhruv Rawal</strong><span>Founder &amp; CEO, Adora Solution</span></div>
          </div>
        </div>
      </Container>
    </section>
  )
}
