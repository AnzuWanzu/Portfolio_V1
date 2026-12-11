import { useState } from "react";
import { profile } from "../content";
import { scrollToTop } from "../scrollToTop";
import type { Theme } from "../useTheme";

const links = ["About", "Experience", "Projects", "Skills", "Contact"];

type HeaderProps = { theme: Theme; onToggleTheme: () => void };

export default function Header({ theme, onToggleTheme }: HeaderProps) {
  const [open, setOpen] = useState(false);
  const next = theme === "dark" ? "light" : "dark";

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <a href="#top" onClick={scrollToTop} className="font-mono text-base font-medium tracking-tight" aria-label={`${profile.name}, home`}>
          angie samson
        </a>

        <nav
          id="primary-nav"
          aria-label="Primary"
          className={`${open ? "flex" : "hidden"} absolute inset-x-0 top-16 flex-col gap-6 border-b border-line bg-paper px-6 py-8 lg:static lg:flex lg:flex-row lg:items-center lg:gap-8 lg:border-0 lg:bg-transparent lg:p-0`}
        >
          {links.map((link) => (
            <a
              key={link}
              href={`#${link.toLowerCase()}`}
              onClick={() => setOpen(false)}
              className="font-mono text-sm uppercase tracking-[0.08em] text-muted transition-colors hover:text-ink"
            >
              {link}
            </a>
          ))}
          <a
            href={profile.resume}
            target="_blank"
            rel="noreferrer"
            className="w-max border border-ink px-4 py-2 font-mono text-sm uppercase tracking-[0.08em] transition-colors hover:bg-ink hover:text-paper"
          >
            Résumé ↗
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${next} mode`}
            className="grid size-10 place-items-center border border-line font-mono text-base transition-colors hover:border-ink"
          >
            {theme === "dark" ? "☼" : "☾"}
          </button>
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="primary-nav"
            aria-label="Toggle navigation"
            className="grid size-10 place-items-center border border-line font-mono text-base lg:hidden"
          >
            {open ? "✕" : "≡"}
          </button>
        </div>
      </div>
    </header>
  );
}
