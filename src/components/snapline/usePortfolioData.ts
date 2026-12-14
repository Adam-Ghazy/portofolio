"use client";

import { useEffect, useState } from "react";
import {
  CORE_STACK,
  EXPERIENCE_ITEMS,
  PROJECTS,
  TOOLKIT_ITEMS,
  type ProjectItem,
} from "./data";

export interface PortfolioProfile {
  fullName: string;
  firstName: string;
  role: string;
  heroIntro: string;
  photoUrl: string;
  aboutHeading: string;
  aboutStatement: string;
  aboutBioPrimary: string;
  aboutBioSecondary: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
}

export interface SectionCopy {
  projectsTitle: string;
  projectsSubtitle: string;
  servicesTitle: string;
  servicesSubtitle: string;
  processTitle: string;
  processSubtitle: string;
  notesTitle: string;
  notesSubtitle: string;
  experienceTitle: string;
  skillsTitle: string;
  contactTitle: string;
  contactSubtitle: string;
  contactAvailability: string;
  footerTitle: string;
  footerSubtitle: string;
}

export interface PortfolioExperience {
  period: string;
  role: string;
  company: string;
  detail: string;
}

export interface PortfolioToolkitItem {
  badge: string;
  name: string;
  note: string;
}

export interface PortfolioStat {
  value: string;
  label: string;
}

export interface LivePortfolioData {
  profile: PortfolioProfile;
  sectionCopy: SectionCopy;
  projects: ProjectItem[];
  experiences: PortfolioExperience[];
  stats: PortfolioStat[];
  coreStack: string[];
  toolkit: PortfolioToolkitItem[];
}

const DEFAULT_PROFILE: PortfolioProfile = {
  fullName: "Adam Ghazy Al Falah",
  firstName: "Adam",
  role: "Mobile, Frontend & Backend Developer",
  heroIntro:
    "I build resilient mobile apps, fast Next.js frontends, and clean Laravel REST APIs, turning messy business workflows into type-safe software that ships smoothly.",
  photoUrl: "/uploads/profile_hero.jpg",
  aboutHeading: "About me",
  aboutStatement:
    "From clean relational schemas to 60fps mobile interfaces, I engineer reliable software that feels fast, scales cleanly and solves real operational problems.",
  aboutBioPrimary:
    "I'm Adam Ghazy Al Falah, a Mobile, Frontend & Backend Developer based in East Java, Indonesia.",
  aboutBioSecondary:
    "A PENS graduate focused on shipping practical production software with Flutter, Next.js, TypeScript, Laravel, and clean REST APIs.",
  email: "adam@ghazy.dev",
  phone: "",
  location: "Madiun, Indonesia",
  linkedin: "https://www.linkedin.com/in/adamghazy",
  github: "https://github.com",
};

const DEFAULT_SECTION_COPY: SectionCopy = {
  projectsTitle: "Selected projects",
  projectsSubtitle:
    "Production mobile apps, full-stack web dashboards, UI libraries, and hardened REST APIs built with clean architecture and measurable latency budgets.",
  servicesTitle: "What I can build for you",
  servicesSubtitle:
    "End-to-end engineering from mobile screens to backend APIs, written to stay readable and fast long after launch day.",
  processTitle: "How I take code to production",
  processSubtitle:
    "A clear engineering path from schema design to deployment, wired like a delivery pipeline.",
  notesTitle: "Notes on code & architecture",
  notesSubtitle:
    "Practical write-ups on Flutter offline sync, Next.js rendering performance, Laravel API architecture, and frontend motion craft.",
  experienceTitle: "Experience & Background",
  skillsTitle: "Tech stack & tools",
  contactTitle: "Get in touch",
  contactSubtitle:
    "Need a developer to ship a Flutter app, Next.js product, or Laravel API, or hiring for your engineering team? Drop a short brief and I'll reply within 24 hours.",
  contactAvailability: "Open for projects & full-time",
  footerTitle: "Let's build together.",
  footerSubtitle:
    "Looking for a developer to engineer your next mobile app, web dashboard, or API, or join your team? Let's talk architecture and timelines.",
};

const DEFAULT_STATS: PortfolioStat[] = [
  { value: "1+ yr", label: "Hands-on Experience" },
  { value: "3+", label: "Production Systems Built" },
  { value: "300+", label: "Active Users Served" },
  { value: "2", label: "Play Store Apps Published" },
];

const VISUAL_TYPES: ProjectItem["visualType"][] = [
  "pulsepay",
  "trackflow",
  "devkit",
  "gatekeeper",
  "fieldops",
  "metricpulse",
];

function sanitizePunctuation(text: string): string {
  return text.replace(/[·]/g, ",").replace(/[—–]/g, "-").replace(/;/g, ",");
}

function inferCategory(tags: string[], role: string): ProjectItem["category"] {
  const joined = `${tags.join(" ")} ${role}`.toLowerCase();
  if (
    joined.includes("flutter") ||
    joined.includes("mobile") ||
    joined.includes("android") ||
    joined.includes("ios")
  ) {
    return "Mobile";
  }
  if (joined.includes("api") || joined.includes("laravel") || joined.includes("backend")) {
    if (joined.includes("next") || joined.includes("react") || joined.includes("full")) {
      return "Full-Stack";
    }
    return "Backend / API";
  }
  if (
    joined.includes("react") ||
    joined.includes("next") ||
    joined.includes("ui") ||
    joined.includes("frontend")
  ) {
    return "Frontend";
  }
  return "Full-Stack";
}

async function safeGetArray(url: string): Promise<Record<string, unknown>[]> {
  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

async function safeGetObject(url: string): Promise<Record<string, string>> {
  try {
    const res = await fetch(url);
    if (!res.ok) return {};
    const data = await res.json();
    return data && typeof data === "object" && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}

export function usePortfolioData(): LivePortfolioData {
  const [data, setData] = useState<LivePortfolioData>({
    profile: DEFAULT_PROFILE,
    sectionCopy: DEFAULT_SECTION_COPY,
    projects: PROJECTS,
    experiences: EXPERIENCE_ITEMS,
    stats: DEFAULT_STATS,
    coreStack: CORE_STACK,
    toolkit: TOOLKIT_ITEMS,
  });

  useEffect(() => {
    let active = true;

    Promise.all([
      safeGetArray("/api/sections"),
      safeGetArray("/api/projects"),
      safeGetArray("/api/experiences"),
      safeGetArray("/api/education"),
      safeGetArray("/api/skills"),
      safeGetArray("/api/about-stats"),
      safeGetObject("/api/settings"),
    ]).then(
      ([sections, rawProjects, rawExperiences, rawEducation, rawSkills, rawStats, settings]) => {
        if (!active) return;

        const findSection = (slug: string) =>
          sections.find((s) => s.slug === slug) || {};

        const hero = findSection("hero");
        const about = findSection("about");
        const projectsSec = findSection("projects");
        const servicesSec = findSection("services");
        const processSec = findSection("process");
        const notesSec = findSection("notes");
        const experienceSec = findSection("experience");
        const skillsSec = findSection("skills");
        const contactSec = findSection("contact");
        const footerSec = findSection("footer");

        const fullName = sanitizePunctuation(
          (hero.title as string) || DEFAULT_PROFILE.fullName
        );
        const firstName = fullName.split(" ")[0] || DEFAULT_PROFILE.firstName;

        const profile: PortfolioProfile = {
          fullName,
          firstName,
          role: sanitizePunctuation((hero.content as string) || DEFAULT_PROFILE.role),
          heroIntro: sanitizePunctuation((hero.subtitle as string) || DEFAULT_PROFILE.heroIntro),
          photoUrl: (hero.image_url as string) || DEFAULT_PROFILE.photoUrl,
          aboutHeading: sanitizePunctuation((about.title as string) || DEFAULT_PROFILE.aboutHeading),
          aboutStatement: sanitizePunctuation(
            (about.subtitle as string) || DEFAULT_PROFILE.aboutStatement
          ),
          aboutBioPrimary: sanitizePunctuation(
            (about.subtitle as string) || DEFAULT_PROFILE.aboutBioPrimary
          ),
          aboutBioSecondary: sanitizePunctuation(
            (about.content as string) || DEFAULT_PROFILE.aboutBioSecondary
          ),
          email: settings.email || DEFAULT_PROFILE.email,
          phone: settings.phone || DEFAULT_PROFILE.phone,
          location: sanitizePunctuation(settings.location || DEFAULT_PROFILE.location),
          linkedin: settings.linkedin || DEFAULT_PROFILE.linkedin,
          github: settings.github || DEFAULT_PROFILE.github,
        };

        const sectionCopy: SectionCopy = {
          projectsTitle: sanitizePunctuation(
            (projectsSec.title as string) || DEFAULT_SECTION_COPY.projectsTitle
          ),
          projectsSubtitle: sanitizePunctuation(
            (projectsSec.subtitle as string) || DEFAULT_SECTION_COPY.projectsSubtitle
          ),
          servicesTitle: sanitizePunctuation(
            (servicesSec.title as string) || DEFAULT_SECTION_COPY.servicesTitle
          ),
          servicesSubtitle: sanitizePunctuation(
            (servicesSec.subtitle as string) || DEFAULT_SECTION_COPY.servicesSubtitle
          ),
          processTitle: sanitizePunctuation(
            (processSec.title as string) || DEFAULT_SECTION_COPY.processTitle
          ),
          processSubtitle: sanitizePunctuation(
            (processSec.subtitle as string) || DEFAULT_SECTION_COPY.processSubtitle
          ),
          notesTitle: sanitizePunctuation(
            (notesSec.title as string) || DEFAULT_SECTION_COPY.notesTitle
          ),
          notesSubtitle: sanitizePunctuation(
            (notesSec.subtitle as string) || DEFAULT_SECTION_COPY.notesSubtitle
          ),
          experienceTitle: sanitizePunctuation(
            (experienceSec.title as string) || DEFAULT_SECTION_COPY.experienceTitle
          ),
          skillsTitle: sanitizePunctuation(
            (skillsSec.title as string) || DEFAULT_SECTION_COPY.skillsTitle
          ),
          contactTitle: sanitizePunctuation(
            (contactSec.title as string) || DEFAULT_SECTION_COPY.contactTitle
          ),
          contactSubtitle: sanitizePunctuation(
            (contactSec.subtitle as string) || DEFAULT_SECTION_COPY.contactSubtitle
          ),
          contactAvailability: sanitizePunctuation(
            (contactSec.content as string) || DEFAULT_SECTION_COPY.contactAvailability
          ),
          footerTitle: sanitizePunctuation(
            (footerSec.title as string) || DEFAULT_SECTION_COPY.footerTitle
          ),
          footerSubtitle: sanitizePunctuation(
            (footerSec.subtitle as string) ||
              DEFAULT_SECTION_COPY.footerSubtitle
          ),
        };

        const mappedProjects: ProjectItem[] =
          rawProjects.length > 0
            ? rawProjects.map((p, idx) => {
                const title = sanitizePunctuation((p.title as string) || `Project ${idx + 1}`);
                const tags = ((p.tags as string) || "")
                  .split(",")
                  .map((s) => sanitizePunctuation(s.trim()))
                  .filter(Boolean);
                const role = sanitizePunctuation((p.role as string) || "Software Developer");
                const category = inferCategory(tags, role);
                const mediaList = Array.isArray(p.media)
                  ? (p.media as { url?: string }[])
                  : [];
                const imageUrl = mediaList[0]?.url || (p.image_url as string) || undefined;
                const rawMetrics = Array.isArray(p.metrics)
                  ? (p.metrics as { value?: string; label?: string }[])
                  : [];
                const metrics =
                  rawMetrics.length > 0
                    ? rawMetrics
                        .filter((m) => m.value)
                        .map((m) => ({
                          value: sanitizePunctuation(m.value || ""),
                          label: sanitizePunctuation(m.label || "Outcome"),
                        }))
                    : [
                        { value: (p.year as string) || "2025", label: "Release year" },
                        { value: `${Math.max(1, tags.length)}`, label: "Core technologies" },
                        { value: "Prod", label: "Deployment status" },
                      ];

                const desc = sanitizePunctuation(
                  (p.description as string) ||
                    "Production software engineered for clarity, speed, and maintainability."
                );

                return {
                  id: String(p.id ?? idx + 1),
                  num: String(idx + 1).padStart(2, "0"),
                  title,
                  repoName: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
                  category,
                  year: sanitizePunctuation((p.year as string) || "2025"),
                  stack: tags.length > 0 ? tags : ["Flutter", "Next.js", "REST API"],
                  summary: desc,
                  role,
                  architecture: tags.slice(0, 2).join(" + ") || "Modular Architecture",
                  impact: sanitizePunctuation(
                    metrics[0]?.value ? `${metrics[0].value} ${metrics[0].label}` : "Production"
                  ),
                  tagline: desc,
                  visualType: VISUAL_TYPES[idx % VISUAL_TYPES.length],
                  imageUrl,
                  link: (p.link as string) || undefined,
                  overview: sanitizePunctuation((p.paragraph1 as string) || desc),
                  challenge: sanitizePunctuation(
                    (p.problem as string) ||
                      "Streamlining operational complexity while keeping the interface responsive and dependable."
                  ),
                  approach: sanitizePunctuation(
                    (p.solution as string) ||
                      (p.paragraph2 as string) ||
                      "Engineered modular architecture with clean state flow, typed contracts, and real-device validation."
                  ),
                  result: sanitizePunctuation(
                    (p.impact as string) ||
                      "Shipped reliably to production with measurable speed and usability improvements."
                  ),
                  metrics,
                };
              })
            : PROJECTS;

        const mappedExp: PortfolioExperience[] = [
          ...rawExperiences.map((e) => ({
            period: sanitizePunctuation((e.period as string) || "2024 - NOW"),
            role: sanitizePunctuation((e.position as string) || "Software Developer"),
            company: sanitizePunctuation((e.company as string) || ""),
            detail: sanitizePunctuation((e.description as string) || ""),
          })),
          ...rawEducation.map((ed) => ({
            period: sanitizePunctuation((ed.period as string) || ""),
            role: sanitizePunctuation((ed.degree as string) || ""),
            company: sanitizePunctuation((ed.institution as string) || ""),
            detail: sanitizePunctuation((ed.description as string) || ""),
          })),
        ];

        const mappedStats: PortfolioStat[] =
          rawStats.length > 0
            ? rawStats.slice(0, 4).map((s) => ({
                value: sanitizePunctuation((s.value as string) || ""),
                label: sanitizePunctuation((s.label as string) || ""),
              }))
            : DEFAULT_STATS;

        const skillTitles = rawSkills
          .map((s) => sanitizePunctuation((s.title as string) || "").trim())
          .filter(Boolean);

        const mappedToolkit: PortfolioToolkitItem[] =
          rawSkills.length > 0
            ? rawSkills.slice(0, 6).map((s) => {
                const name = sanitizePunctuation((s.title as string) || "Tool");
                const badge = name
                  .split(/\s+/)
                  .map((w) => w[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();
                return {
                  badge: badge || "DV",
                  name,
                  note: sanitizePunctuation(
                    (s.description as string) || "Production engineering stack."
                  ),
                };
              })
            : TOOLKIT_ITEMS;

        setData({
          profile,
          sectionCopy,
          projects: mappedProjects,
          experiences: mappedExp.length > 0 ? mappedExp : EXPERIENCE_ITEMS,
          stats: mappedStats,
          coreStack: skillTitles.length > 0 ? skillTitles.slice(0, 7) : CORE_STACK,
          toolkit: mappedToolkit,
        });
      }
    );

    return () => {
      active = false;
    };
  }, []);

  return data;
}
