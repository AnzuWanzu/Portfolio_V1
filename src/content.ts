export const profile = {
  name: "Mary Angeline Samson",
  shortName: "Angie",
  role: "Full-stack Software Engineer",
  location: "Bukidnon, Philippines",
  email: "m.angelinesamson@gmail.com",
  github: "https://github.com/AnzuWanzu",
  linkedin: "https://www.linkedin.com/in/mary-angeline-samson-15728b210/",
  resume: "/Samson_Dec2026.pdf",
  summary:
    "Hi, I’m Angie! I’m a junior full-stack software engineer based in Bukidnon, Philippines. I work on a national device registry platform at a startup, across the frontend, backend, and CI/CD. Outside work, I build websites for personal clients and keep learning more about CI pipelines and infrastructure.",
  about: [
    "I studied Computer Engineering at Mapúa University and have been building for the web ever since. Most of my work is in TypeScript, React, Node/Express, and PostgreSQL, and I picked up Django and Python during my internships at Cortico and Manulife.",
    "I enjoy the parts that keep a product dependable: writing tests, setting up CI, and figuring out why a page is slow. Lately I’ve been learning more about cloud infrastructure, mostly on AWS.",
  ],
};

export type Experience = {
  period: string;
  role: string;
  company: string;
  location: string;
  points: string[];
};

export const experience: Experience[] = [
  {
    period: "Aug 2026 – Present",
    role: "Full-stack Software Engineer",
    company: "Private startup · National device registry platform",
    location: "Remote",
    points: [
      "Built and shipped features end to end for a national device registry platform in a TypeScript Nx monorepo, from React, Vite, and Tailwind interfaces to the Express 5 and OpenAPI services behind them, and review teammates' pull requests.",
      "Built role-based review and approval workflows secured with OIDC and RBAC, backed by type-safe Kysely queries on PostgreSQL and schema migrations with database-enforced constraints that protect the integrity of registry records.",
    ],
  },
  {
    period: "Sep – Dec 2025",
    role: "Full-stack Developer Intern",
    company: "Cortico Health Technologies",
    location: "British Columbia, Canada (Remote)",
    points: [
      "Designed and built Plugin Notes, a React and Django note-taking feature for medical office assistants, and presented it to stakeholders for the product roadmap.",
      "Audited and improved page performance with Lighthouse, and automated a manual data-collection workflow with web scraping.",
      "Wrote PyTest and Jest unit tests for features across the Django and React stack.",
    ],
  },
  {
    period: "Sep 2024 – May 2025",
    role: "Software Engineering Intern",
    company: "Manulife IT Delivery Center Asia",
    location: "Makati, Philippines",
    points: [
      "Built Index 2.0, an Azure Function using Azure AI OCR and GPT-4 to parse health insurance documents into JSON, replacing fragile regex parsing.",
      "Built Express.js services for the Group Benefits team that connected legacy SOAP endpoints to the main platform.",
      "Shipped production Express.js features and bug fixes, with unit tests and code reviews.",
    ],
  },
];

export const education = {
  school: "Mapúa University",
  degree: "BS Computer Engineering",
  date: "Feb 2026",
};

export type Project = {
  title: string;
  label: string;
  period?: string;
  description: string;
  stack: string[];
  href: string;
  live?: string;
};

export const projects: Project[] = [
  {
    title: "Shortly",
    label: "URL shortener platform",
    period: "2026",
    description:
      "A URL shortener with verified accounts and cache-first Redis redirects, deployed to a local Kubernetes cluster behind Kong and NGINX, with security scanning in CI.",
    stack: ["TypeScript", "Express 5", "React", "PostgreSQL", "Redis", "Kubernetes"],
    href: "https://github.com/AnzuWanzu/Shortly",
  },
  {
    title: "Scryvant",
    label: "D&D session companion",
    description:
      "An interactive D&D 5e character sheet with guided character creation, level-ups, in-session tracking, and a 3D miniature you can rotate. Rules are calculated on the server, and AI suggestions need your approval before they apply.",
    stack: ["TypeScript", "React", "Three.js", "MongoDB"],
    href: "https://github.com/AnzuWanzu/Scryvant",
  },
  {
    title: "Basil’s",
    label: "Mock restaurant website",
    description:
      "A mock website for a fictional farm-to-table restaurant, built as a design and development showcase, with the menu, reservations, and a map. Fully responsive across screen sizes and deployed on Vercel.",
    stack: ["TypeScript", "Next.js", "React", "Tailwind", "Motion"],
    href: "https://github.com/AnzuWanzu/Basil",
    live: "https://basils-bukidnon.vercel.app/",
  },
];

export const skills: { title: string; items: string[] }[] = [
  { title: "Languages", items: ["TypeScript", "JavaScript", "SQL", "Python"] },
  { title: "Frontend", items: ["React", "Vite", "Tailwind CSS", "TanStack Query"] },
  { title: "Backend & data", items: ["Node.js", "Express", "Django", "FastAPI", "PostgreSQL", "Kysely", "Redis", "MongoDB", "Prisma"] },
  { title: "Infrastructure", items: ["Docker", "Kubernetes", "GitHub Actions", "AWS", "Azure Functions", "NGINX", "Keycloak / OIDC", "Nx"] },
  { title: "Testing", items: ["Vitest", "Playwright", "Jest", "PyTest", "k6"] },
  { title: "AI tools", items: ["Claude Code", "Codex", "Grok"] },
];
