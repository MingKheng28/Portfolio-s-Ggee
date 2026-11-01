import { Header } from "@/components/Header";
import { ProjectCard } from "@/components/ProjectCard";
import { Footer } from "@/components/Footer";
import { site } from "@/content/site";

export default function Home() {
  return <main>
    <Header />
    <section className="hero" id="home" aria-labelledby="hero-title">
      <div className="hero-inner">
        <p className="hero-eyebrow">A personal portfolio</p>
        <p className="hero-edition">SELECTED WORK · 2024—2026</p>
        <h1 id="hero-title"><span>Thoughtful</span><em>by design.</em></h1>
        <p className="hero-role">{site.role}</p>
        <a className="hero-scroll" href="#about">Explore the portfolio <span aria-hidden="true">↓</span></a>
      </div>
    </section>

    <section className="opening section-pad" id="about" aria-labelledby="about-title">
      <p className="kicker">A little introduction</p>
      <h2 id="about-title">Hello, <em>I&apos;m {site.name}.</em></h2>
      <p className="opening-copy">{site.intro}</p>
      <div className="opening-rule"><span>DESIGN WITH INTENTION</span><span>EST. 2024</span></div>
    </section>

    <section className="about-visual" aria-label="About my practice">
      <div className="about-photograph"><div className="portrait-shape" aria-hidden="true" /></div>
      <div className="about-paper">
        <span className="paper-seal" aria-hidden="true">✳</span>
        <p className="kicker">The person behind the work</p>
        <h2>My <em>story</em></h2>
        <p>{site.about}</p>
        <span className="signature">{site.name}</span>
      </div>
    </section>

    <section className="work section-pad" id="work" aria-labelledby="work-title">
      <div className="section-heading"><div><p className="kicker">A curated selection</p><h2 id="work-title">Selected <em>work</em></h2></div><p>Different ideas, considered through one lens: clarity, character and care.</p></div>
      <div className="project-grid">{site.projects.map(project => <ProjectCard key={project.number} project={project} />)}</div>
    </section>

    <section className="services section-pad" id="services" aria-labelledby="services-title">
      <p className="kicker">Where we can collaborate</p>
      <h2 id="services-title">What I <em>do</em></h2>
      <p className="services-intro">From the first idea to the final detail, I bring strategy, aesthetics and craft together.</p>
      <div className="service-list">{site.services.map((service, i) => <div className="service-row" key={service}><span>0{i+1}</span><h3>{service}</h3><span aria-hidden="true">↗</span></div>)}</div>
    </section>

    <section className="process section-pad" id="process" aria-labelledby="process-title">
      <div className="process-inner"><p className="kicker">A clear way forward</p><h2 id="process-title">The creative <em>process</em></h2><div className="process-grid">{site.process.map(step => <article key={step.number}><span>{step.number}</span><h3>{step.title}</h3><p>{step.detail}</p></article>)}</div></div>
    </section>

    <section className="gallery section-pad" aria-labelledby="gallery-title"><p className="kicker">Notes from the studio</p><h2 id="gallery-title">An eye for <em>detail</em></h2><div className="detail-grid"><div className="detail-one"><span>THE ART OF</span><strong>Less,<br/><em>but better.</em></strong></div><div className="detail-two"><span>FORM / FEELING</span><div className="detail-orbit" /></div><div className="detail-three"><span>MADE WITH CARE</span><strong>01—03</strong></div></div></section>

    <section className="contact section-pad" id="contact" aria-labelledby="contact-title"><div className="contact-copy"><p className="kicker">An invitation to collaborate</p><h2 id="contact-title">Shall we create <em>something beautiful?</em></h2><p>Tell me a little about what you have in mind. I would love to hear where your idea could go.</p><a className="contact-link" href={`mailto:${site.email}?subject=Let's%20work%20together`}>Start a conversation <span aria-hidden="true">↗</span></a></div><div className="contact-card"><span>PLEASE WRITE TO</span><a href={`mailto:${site.email}`}>{site.email}</a><span>{site.location}</span><div className="card-monogram" aria-hidden="true">✳</div></div></section>

    <section className="questions section-pad" aria-labelledby="questions-title"><p className="kicker">A few useful details</p><h2 id="questions-title">Questions</h2><div className="faq-list">{site.questions.map((item, i) => <details key={item.question} open={i===0}><summary>{item.question}<span aria-hidden="true">+</span></summary><p>{item.answer}</p></details>)}</div></section>
    <section className="closing"><div className="closing-card"><span>AN OPEN INVITATION</span><p>Let&apos;s make something <em>memorable.</em></p><a href={`mailto:${site.email}`}>Get in touch ↗</a></div></section>
    <Footer />
  </main>;
}
