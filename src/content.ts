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
    "Hi, I’m Angie! I’m a full-stack engineer based in Bukidnon, Philippines. These days I build web portals and APIs for a national registry that helps block lost and stolen phones, and on the side I tinker with infrastructure, D&D tools, and my mom’s restaurant site.",
  about: [
    "I studied Computer Engineering at Mapúa University and have been building for the web ever since. Most of my work is in TypeScript, React, Node/Express, and PostgreSQL, and I picked up Django and Python during my internships at Cortico and Manulife.",
    "I enjoy the parts that keep a product dependable: writing tests, setting up CI, and figuring out why a page is slow. Lately I’ve been learning more about cloud infrastructure, mostly on AWS. I work best on teams where people share what they know and care about the people using what we build.",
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
    company: "Private startup · National Device Identity Registry",
    location: "Manila (Remote)",
    points: [
      "Shipped 90 merged pull requests and reviewed 24 more across a TypeScript Nx/pnpm monorepo and a React 19/Vite/Tailwind platform for a national IMEI registry that blocks lost and stolen devices.",
      "Built the multi-role Case Management portal end to end: case wizards, analyst review, maker-checker approvals, evidence storage, and auto-expiring drafts, on Express 5, OpenAPI, Keycloak OIDC/RBAC, and PostgreSQL.",
      "Automated whitelist/blacklist synchronization across three mobile network operators, with retry and reconciliation handling.",
      "Added changed-files lint gates, AWS Amplify CSP and cache headers, and k6 load tests up to 300 virtual users.",
    ],
  },
  {
    period: "Sep – Dec 2025",
    role: "Full-stack Developer Intern",
    company: "Cortico Health Technologies",
    location: "British Columbia, Canada (Remote)",
    points: [
      "Designed and built Plugin Notes, a React and Django note-taking feature for medical office assistants with messaging, file management, and workflow automation, presented to stakeholders for the roadmap.",
      "Audited and improved page performance with Lighthouse, and automated a manual data-collection workflow with web scraping.",
      "Wrote PyTest and Jest unit tests across the stack in a Dockerized workflow.",
    ],
  },
  {
    period: "Sep 2024 – May 2025",
    role: "Software Engineering Intern",
    company: "Manulife IT Delivery Center Asia",
    location: "Makati, Philippines",
    points: [
      "Built Index 2.0, an Azure Function using Azure AI OCR and GPT-4 to parse health insurance documents into JSON, replacing fragile regex parsing.",
      "Joined the Group Benefits team to build Express.js services connecting legacy SOAP endpoints to the main platform.",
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
      "A full-stack URL shortener in an Nx/pnpm monorepo with Argon2 hashing, HMAC email verification, and cache-first Redis redirects. Deployed to Kubernetes (kind) behind Kong and NGINX, with CodeQL, Gitleaks, and Trivy in CI.",
    stack: ["TypeScript", "Express 5", "React 19", "PostgreSQL", "Redis", "Kubernetes"],
    href: "https://github.com/AnzuWanzu/Shortly",
  },
  {
    title: "Scryvant",
    label: "D&D session companion",
    description:
      "An interactive SRD 5.2.1 character sheet with guided creation, level progression, play-state controls, and an orbitable 3D miniature. Server-side rules math and review-before-accept AI suggestions.",
    stack: ["TypeScript", "React", "Three.js", "MongoDB", "Gemini"],
    href: "https://github.com/AnzuWanzu/Scryvant",
  },
  {
    title: "Basil’s",
    label: "Restaurant website",
    description:
      "A farm-to-table restaurant site with a draggable story deck, categorized menu, reservation flow, and embedded map. Responsive from phone to ultrawide, deployed on Vercel.",
    stack: ["TypeScript", "Next.js", "React 19", "Tailwind", "Motion"],
    href: "https://github.com/AnzuWanzu/Basil",
    live: "https://basils-bukidnon.vercel.app/",
  },
];

export const skills: { title: string; items: string[] }[] = [
  { title: "Languages", items: ["TypeScript", "JavaScript", "SQL", "Python"] },
  { title: "Frontend", items: ["React 19", "Vite", "Tailwind CSS", "TanStack Query", "React Router", "Figma"] },
  { title: "Backend & data", items: ["Node.js", "Express 5", "Django", "FastAPI", "REST / OpenAPI", "PostgreSQL", "Redis", "MongoDB", "Kysely", "Prisma", "Zod"] },
  { title: "Infra & security", items: ["GitHub Actions", "Docker", "Kubernetes", "Kong", "NGINX", "AWS Amplify", "Azure Functions", "Keycloak / OIDC", "Nx", "pnpm"] },
  { title: "Testing", items: ["Vitest", "Playwright", "Jest", "PyTest", "Supertest", "Testing Library", "k6", "Grafana Cloud"] },
];
