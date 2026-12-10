import portrait from "./assets/Images/About.jpg";
import AsciiPond from "./components/AsciiPond";
import Header from "./components/Header";
import Section from "./components/Section";
import { education, experience, profile, projects, skills } from "./content";
import { useTheme } from "./useTheme";

const linkClass = "underline decoration-line underline-offset-4 transition-colors hover:decoration-ink";

export default function App() {
  const { theme, toggle } = useTheme();

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
        Skip to content
      </a>
      <Header theme={theme} onToggleTheme={toggle} />

      <main id="main">
        <section id="top" className="relative isolate overflow-hidden">
          <AsciiPond theme={theme} />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-t from-paper to-transparent" />
          <div className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-6xl flex-col justify-between px-6 py-16 md:py-24">
          <p className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.14em] text-muted">
            <span className="size-1.5 rounded-full bg-ink" aria-hidden="true" />
            {profile.role} · {profile.location}
          </p>
          <div>
            <h1 data-pond-avoid className="w-fit max-w-5xl text-5xl font-medium leading-[0.95] tracking-[-0.045em] sm:text-7xl lg:text-8xl">
              Mary Angeline Samson.
            </h1>
            <p data-pond-avoid className="mt-8 max-w-2xl text-lg leading-relaxed text-muted md:text-xl">{profile.summary}</p>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-6 border-t border-line pt-6 font-mono text-xs uppercase tracking-[0.14em]">
            <div className="flex flex-wrap gap-6">
              <a href={profile.github} target="_blank" rel="noreferrer" className={linkClass}>GitHub</a>
              <a href={profile.linkedin} target="_blank" rel="noreferrer" className={linkClass}>LinkedIn</a>
              <a href={`mailto:${profile.email}`} className={linkClass}>Email</a>
            </div>
            <span className="hidden text-muted md:inline">Move or click to stir the pond</span>
            <a href="#about" className="text-muted transition-colors hover:text-ink">Scroll ↓</a>
          </div>
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-6">

        <Section id="about" index="01" title="About">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div className="space-y-6 text-lg leading-relaxed">
              {profile.about.map((paragraph) => (
                <p key={paragraph.slice(0, 24)}>{paragraph}</p>
              ))}
              <dl className="grid grid-cols-2 gap-6 border-t border-line pt-6 font-mono text-xs uppercase tracking-[0.14em]">
                <div>
                  <dt className="text-muted">Education</dt>
                  <dd className="mt-2">{education.degree}<br />{education.school} · {education.date}</dd>
                </div>
                <div>
                  <dt className="text-muted">Based in</dt>
                  <dd className="mt-2">{profile.location}</dd>
                </div>
              </dl>
            </div>
            <img
              src={portrait}
              alt={profile.name}
              loading="lazy"
              className="aspect-[4/5] w-full max-w-sm object-cover grayscale"
            />
          </div>
        </Section>

        <Section id="experience" index="02" title="Experience">
          <ol className="divide-y divide-line border-y border-line">
            {experience.map((job) => (
              <li key={job.role + job.company} className="grid gap-4 py-10 md:grid-cols-[10rem_minmax(0,1fr)] md:gap-10">
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted">{job.period}</p>
                <div>
                  <h3 className="text-2xl font-medium tracking-tight">{job.role}</h3>
                  <p className="mt-1 text-muted">{job.company} · {job.location}</p>
                  <ul className="mt-5 space-y-3 leading-relaxed">
                    {job.points.map((point) => (
                      <li key={point.slice(0, 32)} className="relative pl-5 before:absolute before:left-0 before:top-[0.7em] before:h-px before:w-2.5 before:bg-muted">
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="work" index="03" title="Selected work">
          <ul className="divide-y divide-line border-y border-line">
            {projects.map((project, i) => (
              <li key={project.title}>
                <article className="group grid gap-4 py-10 md:grid-cols-[4rem_minmax(0,1fr)] md:gap-10">
                  <span className="font-mono text-sm text-muted" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-4">
                      <h3 className="text-3xl font-medium tracking-tight md:text-4xl">
                        <a href={project.href} target="_blank" rel="noreferrer" className="transition-opacity group-hover:opacity-60">
                          {project.title} <span aria-hidden="true">↗</span>
                        </a>
                      </h3>
                      <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted">{project.label}</p>
                    </div>
                    <p className="mt-4 max-w-3xl leading-relaxed text-muted">{project.description}</p>
                    <ul aria-label={`${project.title} technologies`} className="mt-6 flex flex-wrap gap-2">
                      {project.stack.map((tech) => (
                        <li key={tech} className="border border-line px-2.5 py-1 font-mono text-[0.68rem] uppercase tracking-wider">{tech}</li>
                      ))}
                    </ul>
                    <div className="mt-6 flex gap-6 font-mono text-xs uppercase tracking-[0.14em]">
                      <a href={project.href} target="_blank" rel="noreferrer" className={linkClass}>Source</a>
                      {project.live && <a href={project.live} target="_blank" rel="noreferrer" className={linkClass}>Live site</a>}
                    </div>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="skills" index="04" title="Skills">
          <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {skills.map((group) => (
              <div key={group.title} className="border-t border-line pt-4">
                <dt className="font-mono text-xs uppercase tracking-[0.14em] text-muted">{group.title}</dt>
                <dd className="mt-3 leading-relaxed">{group.items.join(" · ")}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section id="contact" index="05" title="Contact">
          <p className="max-w-3xl text-4xl font-medium leading-tight tracking-[-0.035em] md:text-6xl">
            Open to software engineering roles. Let’s talk.
          </p>
          <a
            href={`mailto:${profile.email}`}
            className="mt-10 flex items-center justify-between border-y border-ink py-5 text-lg transition-colors hover:bg-ink hover:px-4 hover:text-paper md:text-2xl"
          >
            {profile.email} <span aria-hidden="true">↗</span>
          </a>
          <div className="mt-8 flex flex-wrap gap-6 font-mono text-xs uppercase tracking-[0.14em]">
            <a href={profile.resume} target="_blank" rel="noreferrer" className={linkClass}>Download résumé</a>
            <a href={profile.github} target="_blank" rel="noreferrer" className={linkClass}>GitHub</a>
            <a href={profile.linkedin} target="_blank" rel="noreferrer" className={linkClass}>LinkedIn</a>
          </div>
        </Section>
        </div>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 border-t border-line px-6 py-8 font-mono text-xs uppercase tracking-[0.14em] text-muted">
        <span>© {new Date().getFullYear()} {profile.name}</span>
        <a href="#top" className="hover:text-ink">Back to top ↑</a>
      </footer>
    </>
  );
}
