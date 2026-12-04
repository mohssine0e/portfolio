import { useEffect, useState } from 'react';
import { usePortfolioData } from './hooks/usePortfolioData';
import type { PortfolioData, Project } from './types';

const navigation = [
  ['projects', 'Work'],
  ['experience', 'Experience'],
  ['about', 'About'],
  ['cv', 'CVs'],
] as const;

const resumeProfiles = [
  { id: 'java-backend', title: 'Java Backend', summary: 'Java, Spring Boot, APIs, and event-driven systems.' },
  { id: 'software-engineering', title: 'Software Engineering', summary: 'Full-stack development, databases, and testing.' },
  { id: 'devops', title: 'DevOps', summary: 'Containers, CI/CD, Linux, and deployment tooling.' },
] as const;

function Header() {
  return (
    <header className="site-header">
      <div className="shell header-inner">
        <a className="wordmark" href="#top" aria-label="Mohssine Echlaihi, home">me<span>.</span></a>
        <nav aria-label="Main navigation">
          {navigation.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
          <a className="header-contact" href="#contact">Contact</a>
        </nav>
      </div>
    </header>
  );
}

function DeploymentFlow() {
  return (
    <figure className="system-figure">
      <figcaption>microPass deployment flow</figcaption>
      <ol>
        <li><i aria-hidden="true" /><div><strong>Git repository</strong><span>Source and build configuration</span></div></li>
        <li><i aria-hidden="true" /><div><strong>Spring Boot API</strong><span>Records and queues deployments</span></div></li>
        <li><i aria-hidden="true" /><div><strong>Docker worker</strong><span>Builds the container and streams logs</span></div></li>
        <li><i aria-hidden="true" /><div><strong>Readiness check</strong><span>Verifies the candidate before switching</span></div></li>
      </ol>
      <div className="system-stack" aria-label="Technologies">Java 21 <span>·</span> RabbitMQ <span>·</span> PostgreSQL</div>
    </figure>
  );
}

function ProjectCard({ project, featured = false }: { project: Project; featured?: boolean }) {
  return (
    <article className={`project-card${featured ? ' flagship' : ''}`}>
      <div>
        {featured && <p className="eyebrow">Featured project</p>}
        <h3>{project.name}</h3>
        <p>{project.description}</p>
        <ul className="tags" aria-label="Technologies">
          {project.technologies.map((tech) => <li key={tech}>{tech}</li>)}
        </ul>
        <details>
          <summary>How it works</summary>
          <ul className="detail-list">
            {project.features.map((feature) => <li key={feature}>{feature}</li>)}
          </ul>
        </details>
        {project.github && <a className="text-link" href={project.github}>View {project.name} on GitHub</a>}
      </div>
      {featured && <DeploymentFlow />}
    </article>
  );
}

function ResumeSection() {
  const [language, setLanguage] = useState<'en' | 'fr'>('en');
  return (
    <section className="page-section" id="cv" aria-labelledby="cv-title">
      <div className="section-heading cv-heading">
        <div>
          <p className="eyebrow">CVs</p>
          <h2 id="cv-title">Find the right CV.</h2>
        </div>
        <fieldset className="language-picker">
          <legend className="visually-hidden">CV language</legend>
          {([['en', 'English'], ['fr', 'Français']] as const).map(([code, label]) => (
            <label key={code}>
              <input type="radio" name="cv-language" value={code} checked={language === code} onChange={() => setLanguage(code)} />
              <span lang={code}>{label}</span>
            </label>
          ))}
        </fieldset>
      </div>
      <div className="resume-grid">
        {resumeProfiles.map((profile) => (
          <article className="resume-card" key={profile.id}>
            <h3>{profile.title}</h3>
            <p>{profile.summary}</p>
            <a className="button secondary" href={`/cv/${profile.id}-${language}.pdf`} download>
              Download PDF <span className="visually-hidden">for {profile.title} in {language === 'en' ? 'English' : 'French'}</span>
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}

function Portfolio({ data }: { data: PortfolioData }) {
  const { projects, experience, certifications, personal, socials } = data;

  return (
    <>
      <section id="top" className="hero" aria-labelledby="intro-title">
        <div className="hero-copy">
          <p className="availability">Available for a 2027 PFE internship</p>
          <h1 id="intro-title">Java backend developer<span>.</span></h1>
          <p className="hero-description">{personal.description}</p>
          <div className="actions">
            <a href="#projects" className="button primary">Explore my work</a>
            <a href="#cv" className="button secondary">Download a CV</a>
          </div>
        </div>
        <aside className="intro-card" aria-label="At a glance">
          <p className="eyebrow">At a glance</p>
          <dl>
            <div><dt>Most recent internship</dt><dd>Java backend at ShiftBricks</dd></div>
            <div><dt>Certification</dt><dd>Oracle Certified Professional<br />Java SE 11 Developer</dd></div>
            <div><dt>Available from</dt><dd><time dateTime="2027-02-01">1 February 2027</time> · 5–6 months</dd></div>
          </dl>
        </aside>
      </section>

      <section id="projects" className="page-section" aria-labelledby="projects-title">
        <div className="section-heading">
          <p className="eyebrow">Portfolio</p>
          <h2 id="projects-title">Selected work.</h2>
        </div>
        <div className="project-grid">
          {projects.map((project, index) => <ProjectCard key={project.id} project={project} featured={index === 0} />)}
        </div>
      </section>

      <section className="page-section" id="experience" aria-labelledby="experience-title">
        <div className="section-heading">
          <p className="eyebrow">Internships</p>
          <h2 id="experience-title">Experience.</h2>
        </div>
        <div className="timeline">
          {experience.map((job) => (
            <article key={job.id} className="timeline-item">
              <p className="timeline-date">{job.duration}</p>
              <div>
                <h3>{job.position}</h3>
                <p className="company">{job.company}</p>
                <ul className="detail-list">{job.responsibilities.map((point) => <li key={point}>{point}</li>)}</ul>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="page-section about-grid" id="about" aria-labelledby="about-title">
        <div>
          <p className="eyebrow">About</p>
          <h2 id="about-title">How I work.</h2>
          <p>I’m finishing an engineering degree in Software Engineering at ENSA Al Hoceima. I like following a feature from API design through testing and deployment, especially when it involves asynchronous workflows or making a system easier to operate.</p>
          <ul className="credentials">
            {certifications.map((cert) => <li key={cert.id}><strong>{cert.name}</strong><span>{cert.issuer} · {cert.year}</span></li>)}
          </ul>
        </div>
        <div className="toolkit" id="skills">
          <h3>Technical toolkit</h3>
          <dl>
            <div><dt>Backend</dt><dd>Java 21, Spring Boot, REST APIs, RabbitMQ</dd></div>
            <div><dt>Frontend &amp; data</dt><dd>React, TypeScript, PostgreSQL, MySQL</dd></div>
            <div><dt>Delivery &amp; testing</dt><dd>Docker, Linux, GitHub Actions, GitLab CI/CD, Testcontainers, JUnit</dd></div>
          </dl>
        </div>
      </section>

      <ResumeSection />

      <section className="page-section contact" id="contact" aria-labelledby="contact-title">
        <div>
          <p className="eyebrow">Contact</p>
          <h2 id="contact-title">Let’s talk about your project.</h2>
          <p>I’m interested in Java backend, full-stack, and DevOps PFE roles in Morocco.</p>
        </div>
        <div className="actions">
          <a className="button primary" href={socials.linkedin}>Connect on LinkedIn</a>
          <a className="button secondary" href={socials.github}>GitHub</a>
        </div>
      </section>
    </>
  );
}

export default function App() {
  const state = usePortfolioData();
  useEffect(() => {
    if (state.status !== 'ready' || !window.location.hash) return;
    const target = document.getElementById(window.location.hash.slice(1));
    target?.scrollIntoView();
  }, [state.status]);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      <main className="shell" id="main">
        {state.status === 'ready' && <Portfolio data={state.data} />}
        {state.status === 'loading' && <p className="load-state" role="status">Loading portfolio…</p>}
        {state.status === 'error' && (
          <div className="load-state" role="alert">
            <p>The portfolio couldn’t load.</p>
            <button className="button secondary" onClick={() => window.location.reload()}>Try again</button>
            <a className="text-link" href="https://github.com/mohssine0e">View projects on GitHub</a>
          </div>
        )}
        <footer className="site-footer"><span>Mohssine Echlaihi</span><a href="#top">Back to top</a></footer>
      </main>
    </>
  );
}
