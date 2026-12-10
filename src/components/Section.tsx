import type { ReactNode } from "react";

type SectionProps = {
  id: string;
  index: string;
  title: string;
  children: ReactNode;
};

export default function Section({ id, index, title, children }: SectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20 border-t border-line py-20 md:py-28">
      <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] md:gap-16">
        <h2 id={`${id}-title`} className="flex items-baseline gap-3 font-mono text-sm uppercase tracking-[0.08em] text-muted md:sticky md:top-24 md:self-start">
          <span>{index}</span>
          <span className="text-ink">{title}</span>
        </h2>
        <div>{children}</div>
      </div>
    </section>
  );
}
