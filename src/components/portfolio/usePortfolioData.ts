"use client";

import { useEffect, useState } from "react";
import {
  CORE_STACK,
  DEV_ROLES_CYCLE,
  EXPERIENCE_ITEMS,
  FAQ_ITEMS,
  JOURNAL_ARTICLES,
  PROCESS_STEPS,
  PROJECTS,
  SERVICES,
  TOOLKIT_ITEMS,
  type FaqItem,
  type JournalArticle,
  type ProcessStep,
  type ProjectItem,
  type ProjectMediaItem,
  type ServiceItem,
} from "./data";

export interface PortfolioProfile {
  brandName: string;
  fullName: string;
  firstName: string;
  role: string;
  heroRoles: string[];
  heroIntro: string;
  photoUrl: string;
  aboutHeading: string;
  aboutStatement: string;
  aboutBioParagraphs: string[];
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
  experienceSubtitle: string;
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
  type?: "work" | "education";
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
  services: ServiceItem[];
  processSteps: ProcessStep[];
  notes: JournalArticle[];
  faqs: FaqItem[];
  experiences: PortfolioExperience[];
  stats: PortfolioStat[];
  coreStack: string[];
  toolkit: PortfolioToolkitItem[];
  isLoaded: boolean;
}

const DEFAULT_PROFILE: PortfolioProfile = {
  brandName: "Adam.",
  fullName: "Adam Ghazy Al Falah",
  firstName: "Adam",
  role: "Mobile, Frontend & Backend Developer",
  heroRoles: DEV_ROLES_CYCLE,
  heroIntro:
    "I build mobile and web applications with Flutter, Next.js, and Laravel, turning everyday workflows into clean, reliable software.",
  photoUrl: "/uploads/profile_hero.jpg",
  aboutHeading: "About me",
  aboutStatement:
    "From first concept to final launch, I build web and mobile apps that feel effortless, run reliably and simplify everyday workflows.",
  aboutBioParagraphs: [
    "I'm Adam Ghazy Al Falah, a Mobile, Frontend, and Backend Developer based in East Java, Indonesia. I focus on turning manual operational workflows into fast, reliable digital products across Android, web, and REST APIs.",
    "As an Informatics Engineering graduate from Politeknik Elektronika Negeri Surabaya (PENS), I have shipped production applications for PT. Industri Kereta Api (Persero), local government offices, and campus platforms using Flutter, Next.js, TypeScript, and Laravel.",
  ],
  email: "ghozyalfalah02@gmail.com",
  phone: "",
  location: "Madiun, Indonesia",
  linkedin: "https://www.linkedin.com/in/adamghazy",
  github: "https://github.com/ghozyalfalah",
};

const DEFAULT_SECTION_COPY: SectionCopy = {
  projectsTitle: "All Project",
  projectsSubtitle:
    "Web and mobile applications I have built across campus platforms, public services, and enterprise operations.",
  servicesTitle: "Areas of focus.",
  servicesSubtitle:
    "End-to-end software development across mobile apps, modern web interfaces, and dependable backend APIs.",
  processTitle: "How I build software.",
  processSubtitle:
    "A structured workflow from understanding the problem to shipping reliable applications.",
  notesTitle: "Engineering notes",
  notesSubtitle:
    "Short notes on mobile development, frontend craft, and backend lessons from real projects.",
  experienceTitle: "Experience & Education",
  experienceSubtitle:
    "Hands-on software engineering experience and formal informatics education.",
  skillsTitle: "Tech stack & tools",
  contactTitle: "Let's connect",
  contactSubtitle:
    "Open to full-time Mobile, Frontend, or Full-Stack Developer roles, as well as thoughtful project collaborations. Send a message and I will get back to you promptly.",
  contactAvailability: "Open to full-time roles & collaborations",
  footerTitle: "Let's work together.",
  footerSubtitle:
    "Open to full-time Mobile, Frontend, or Full-Stack roles, as well as selected freelance projects.",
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

const SERVICE_THEMES: ServiceItem["visualTheme"][] = [
  "mobile",
  "frontend",
  "backend",
  "performance",
];

const PROCESS_THEMES: ProcessStep["visualTheme"][] = [
  "architecture",
  "build",
  "qa",
  "deploy",
];

const NOTE_THEMES: JournalArticle["visualTheme"][] = [
  "offline",
  "lcp",
  "laravel",
  "motion",
  "migrations",
];

export function sanitizePunctuation(text: string): string {
  return text.replace(/[·]/g, ",").replace(/[—–]/g, "-").replace(/;/g, ",");
}

function asTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function tryParseJson<T>(value: unknown): T | null {
  if (value == null) return null;
  if (typeof value === "object") return value as T;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    try {
      return JSON.parse(trimmed) as T;
    } catch {
      return null;
    }
  }
  return null;
}

function inferCategory(tags: string[], role: string): string {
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

function firstSentence(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  const match = trimmed.match(/^[^.!?]+[.!?]?/);
  const sentence = (match ? match[0] : trimmed).trim();
  return sentence.length > 72 ? `${sentence.slice(0, 69).trimEnd()}...` : sentence;
}

function makeBadge(title: string): string {
  const letters = title
    .split(/[\s/&+-]+/)
    .map((w) => w.replace(/[^a-zA-Z0-9]/g, "")[0] || "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
  if (letters.length >= 2) return letters;
  const compact = title.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase();
  return compact || "DV";
}

function mapDbProjects(rawProjects: Record<string, unknown>[]): ProjectItem[] {
  if (rawProjects.length === 0) return PROJECTS;

  return rawProjects.map((p, idx) => {
    const title = sanitizePunctuation(asTrimmedString(p.title) || `Project ${idx + 1}`);
    const tags = Array.isArray(p.tags)
      ? (p.tags as unknown[])
          .map((t) => sanitizePunctuation(asTrimmedString(t)))
          .filter(Boolean)
      : asTrimmedString(p.tags)
          .split(",")
          .map((s) => sanitizePunctuation(s.trim()))
          .filter(Boolean);

    const role = sanitizePunctuation(asTrimmedString(p.role) || "Software Developer");
    const explicitCategory = sanitizePunctuation(asTrimmedString(p.category));
    const category = explicitCategory || inferCategory(tags, role);
    const year = sanitizePunctuation(asTrimmedString(p.year) || "");

    const rawMedia = Array.isArray(p.media)
      ? (p.media as Record<string, unknown>[])
      : [];
    const media: ProjectMediaItem[] = rawMedia
      .map((m, mIdx) => ({
        id: (m.id as number | string | undefined) ?? mIdx,
        url: asTrimmedString(m.url),
        media_type: asTrimmedString(m.media_type) || "image",
        caption: sanitizePunctuation(asTrimmedString(m.caption)),
        sort_order: typeof m.sort_order === "number" ? m.sort_order : mIdx,
      }))
      .filter((m) => Boolean(m.url))
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

    const explicitImage = asTrimmedString(p.image_url);
    const imageUrl = explicitImage || media[0]?.url || undefined;

    const rawMetrics = tryParseJson<{ value?: string; label?: string }[]>(p.metrics);
    const metrics = Array.isArray(rawMetrics)
      ? rawMetrics
          .map((m) => ({
            value: sanitizePunctuation(asTrimmedString(m?.value)),
            label: sanitizePunctuation(asTrimmedString(m?.label)),
          }))
          .filter((m) => Boolean(m.value || m.label))
      : [];

    const desc = sanitizePunctuation(asTrimmedString(p.description));
    const tagline = sanitizePunctuation(asTrimmedString(p.tagline)) || desc;
    const overview = sanitizePunctuation(asTrimmedString(p.paragraph1)) || desc;
    const challenge = sanitizePunctuation(asTrimmedString(p.problem));
    const approach =
      sanitizePunctuation(asTrimmedString(p.solution)) ||
      sanitizePunctuation(asTrimmedString(p.paragraph2));
    const result = sanitizePunctuation(asTrimmedString(p.impact));

    const architecture =
      sanitizePunctuation(asTrimmedString(p.architecture)) ||
      tags.slice(0, 2).join(" + ") ||
      "Modular Architecture";

    const impactSummary = sanitizePunctuation(
      metrics[0]
        ? [metrics[0].value, metrics[0].label].filter(Boolean).join(" ")
        : result
          ? firstSentence(result)
          : year
    );

    const parsedSnippet = tryParseJson<{
      filename?: string;
      language?: string;
      code?: string;
    }>(p.code_snippet);
    const codeSnippet =
      parsedSnippet && typeof parsedSnippet.code === "string" && parsedSnippet.code.trim()
        ? {
            filename: sanitizePunctuation(asTrimmedString(parsedSnippet.filename) || "snippet"),
            language: sanitizePunctuation(asTrimmedString(parsedSnippet.language) || "text"),
            code: parsedSnippet.code,
          }
        : undefined;

    const parsedQuote = tryParseJson<{
      text?: string;
      author?: string;
      role?: string;
    }>(p.quote);
    const quote =
      parsedQuote && asTrimmedString(parsedQuote.text)
        ? {
            text: sanitizePunctuation(asTrimmedString(parsedQuote.text)),
            author: sanitizePunctuation(asTrimmedString(parsedQuote.author)),
            role: sanitizePunctuation(asTrimmedString(parsedQuote.role)),
          }
        : undefined;

    const rawVisual = asTrimmedString(p.visual_type) as ProjectItem["visualType"];
    const visualType = VISUAL_TYPES.includes(rawVisual)
      ? rawVisual
      : VISUAL_TYPES[idx % VISUAL_TYPES.length];

    const link = asTrimmedString(p.link) || undefined;

    return {
      id: String(p.id ?? idx + 1),
      num: String(idx + 1).padStart(2, "0"),
      title,
      repoName: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      category,
      year,
      stack: tags,
      summary: desc || tagline,
      role,
      architecture,
      impact: impactSummary,
      tagline,
      visualType,
      imageUrl,
      media,
      link,
      overview,
      challenge,
      approach,
      result,
      codeSnippet,
      metrics,
      quote,
    };
  });
}

function mapDbServices(rawServices: Record<string, unknown>[]): ServiceItem[] {
  if (rawServices.length === 0) return SERVICES;

  const mapped = rawServices
    .map((s, idx) => {
      const title = sanitizePunctuation(asTrimmedString(s.title));
      const rawTheme = asTrimmedString(s.visual_theme) as ServiceItem["visualTheme"];
      const visualTheme = SERVICE_THEMES.includes(rawTheme)
        ? rawTheme
        : SERVICE_THEMES[idx % SERVICE_THEMES.length];

      return {
        id: String(s.id ?? idx + 1),
        layerName: `# Service / ${title || `Capability ${idx + 1}`}`,
        title,
        description: sanitizePunctuation(asTrimmedString(s.description)),
        timeline: sanitizePunctuation(asTrimmedString(s.timeline)),
        visualTheme,
      };
    })
    .filter((s) => Boolean(s.title));

  return mapped.length > 0 ? mapped : SERVICES;
}

function mapDbProcess(rawProcess: Record<string, unknown>[]): ProcessStep[] {
  if (rawProcess.length === 0) return PROCESS_STEPS;

  const mapped = rawProcess
    .map((step, idx) => {
      const rawAlign = asTrimmedString(step.align);
      const align: "left" | "right" =
        rawAlign === "right" ? "right" : rawAlign === "left" ? "left" : idx % 2 === 1 ? "right" : "left";
      const rawTheme = asTrimmedString(step.visual_theme) as ProcessStep["visualTheme"];
      const visualTheme = PROCESS_THEMES.includes(rawTheme)
        ? rawTheme
        : PROCESS_THEMES[idx % PROCESS_THEMES.length];

      return {
        id: String(step.id ?? idx + 1),
        num: sanitizePunctuation(asTrimmedString(step.num) || String(idx + 1).padStart(2, "0")),
        phase: sanitizePunctuation(asTrimmedString(step.phase)),
        triggerLabel: sanitizePunctuation(asTrimmedString(step.trigger_label)),
        title: sanitizePunctuation(asTrimmedString(step.title)),
        description: sanitizePunctuation(asTrimmedString(step.description)),
        align,
        visualTheme,
      };
    })
    .filter((step) => Boolean(step.title));

  return mapped.length > 0 ? mapped : PROCESS_STEPS;
}

function mapDbNotes(rawNotes: Record<string, unknown>[]): JournalArticle[] {
  if (rawNotes.length === 0) return JOURNAL_ARTICLES;

  const mapped = rawNotes
    .map((n, idx) => {
      const id = String(n.id ?? idx + 1);
      const title = sanitizePunctuation(asTrimmedString(n.title));
      const rawTheme = asTrimmedString(n.visual_theme) as JournalArticle["visualTheme"];
      const visualTheme = NOTE_THEMES.includes(rawTheme)
        ? rawTheme
        : NOTE_THEMES[idx % NOTE_THEMES.length];

      return {
        id,
        slug: asTrimmedString(n.slug) || id,
        title,
        category: sanitizePunctuation(asTrimmedString(n.category) || "Engineering"),
        date: sanitizePunctuation(asTrimmedString(n.date)),
        readTime: sanitizePunctuation(asTrimmedString(n.read_time)),
        excerpt: sanitizePunctuation(asTrimmedString(n.excerpt)),
        content: sanitizePunctuation(asTrimmedString(n.content)),
        imageUrl: asTrimmedString(n.image_url) || undefined,
        featured: Boolean(Number(n.is_featured)),
        visualTheme,
      };
    })
    .filter((n) => Boolean(n.title));

  return mapped.length > 0 ? mapped : JOURNAL_ARTICLES;
}

function mapDbFaqs(rawFaqs: Record<string, unknown>[]): FaqItem[] {
  if (rawFaqs.length === 0) return FAQ_ITEMS;

  const mapped = rawFaqs
    .map((f, idx) => ({
      id: String(f.id ?? idx + 1),
      q: sanitizePunctuation(asTrimmedString(f.question)),
      a: sanitizePunctuation(asTrimmedString(f.answer)),
    }))
    .filter((f) => Boolean(f.q && f.a));

  return mapped.length > 0 ? mapped : FAQ_ITEMS;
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
    services: SERVICES,
    processSteps: PROCESS_STEPS,
    notes: JOURNAL_ARTICLES,
    faqs: FAQ_ITEMS,
    experiences: EXPERIENCE_ITEMS,
    stats: DEFAULT_STATS,
    coreStack: CORE_STACK,
    toolkit: TOOLKIT_ITEMS,
    isLoaded: false,
  });

  useEffect(() => {
    let active = true;

    Promise.all([
      safeGetArray("/api/sections"),
      safeGetArray("/api/projects"),
      safeGetArray("/api/services"),
      safeGetArray("/api/process"),
      safeGetArray("/api/notes"),
      safeGetArray("/api/faqs"),
      safeGetArray("/api/experiences"),
      safeGetArray("/api/education"),
      safeGetArray("/api/skills"),
      safeGetArray("/api/about-stats"),
      safeGetObject("/api/settings"),
    ]).then(
      ([
        sections,
        rawProjects,
        rawServices,
        rawProcess,
        rawNotes,
        rawFaqs,
        rawExperiences,
        rawEducation,
        rawSkills,
        rawStats,
        settings,
      ]) => {
        if (!active) return;

        const findSection = (slug: string) =>
          sections.find((s) => s.slug === slug) || {};

        const hasHeroRecord = sections.some((s) => s.slug === "hero");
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
          asTrimmedString(hero.title) || DEFAULT_PROFILE.fullName
        );
        const firstName = fullName.split(" ")[0] || DEFAULT_PROFILE.firstName;
        const brandName =
          sanitizePunctuation(asTrimmedString(settings.brand_name)) || `${firstName}.`;

        const parsedRoles = asTrimmedString(settings.hero_roles)
          .split(/\r?\n/)
          .map((r) => sanitizePunctuation(r.trim()))
          .filter(Boolean);
        const heroRoles = parsedRoles.length > 0 ? parsedRoles : DEV_ROLES_CYCLE;

        const aboutSubtitle = sanitizePunctuation(asTrimmedString(about.subtitle));
        const aboutContent = asTrimmedString(about.content);
        const splitBio = aboutContent
          .split(/\r?\n\s*\r?\n/)
          .map((p) => sanitizePunctuation(p.trim()))
          .filter(Boolean);
        const aboutBioParagraphs =
          splitBio.length > 0
            ? splitBio
            : aboutSubtitle
              ? [aboutSubtitle]
              : DEFAULT_PROFILE.aboutBioParagraphs;

        const profile: PortfolioProfile = {
          brandName,
          fullName,
          firstName,
          role: sanitizePunctuation(asTrimmedString(hero.content) || DEFAULT_PROFILE.role),
          heroRoles,
          heroIntro: sanitizePunctuation(
            asTrimmedString(hero.subtitle) || DEFAULT_PROFILE.heroIntro
          ),
          photoUrl: hasHeroRecord
            ? asTrimmedString(hero.image_url)
            : DEFAULT_PROFILE.photoUrl,
          aboutHeading: sanitizePunctuation(
            asTrimmedString(about.title) || DEFAULT_PROFILE.aboutHeading
          ),
          aboutStatement: aboutSubtitle || DEFAULT_PROFILE.aboutStatement,
          aboutBioParagraphs,
          email: asTrimmedString(settings.email) || DEFAULT_PROFILE.email,
          phone: asTrimmedString(settings.phone) || DEFAULT_PROFILE.phone,
          location: sanitizePunctuation(
            asTrimmedString(settings.location) || DEFAULT_PROFILE.location
          ),
          linkedin: asTrimmedString(settings.linkedin) || DEFAULT_PROFILE.linkedin,
          github: asTrimmedString(settings.github) || DEFAULT_PROFILE.github,
        };

        const sectionCopy: SectionCopy = {
          projectsTitle: sanitizePunctuation(
            asTrimmedString(projectsSec.title) || DEFAULT_SECTION_COPY.projectsTitle
          ),
          projectsSubtitle: sanitizePunctuation(
            asTrimmedString(projectsSec.subtitle) || DEFAULT_SECTION_COPY.projectsSubtitle
          ),
          servicesTitle: sanitizePunctuation(
            asTrimmedString(servicesSec.title) || DEFAULT_SECTION_COPY.servicesTitle
          ),
          servicesSubtitle: sanitizePunctuation(
            asTrimmedString(servicesSec.subtitle) || DEFAULT_SECTION_COPY.servicesSubtitle
          ),
          processTitle: sanitizePunctuation(
            asTrimmedString(processSec.title) || DEFAULT_SECTION_COPY.processTitle
          ),
          processSubtitle: sanitizePunctuation(
            asTrimmedString(processSec.subtitle) || DEFAULT_SECTION_COPY.processSubtitle
          ),
          notesTitle: sanitizePunctuation(
            asTrimmedString(notesSec.title) || DEFAULT_SECTION_COPY.notesTitle
          ),
          notesSubtitle: sanitizePunctuation(
            asTrimmedString(notesSec.subtitle) || DEFAULT_SECTION_COPY.notesSubtitle
          ),
          experienceTitle: sanitizePunctuation(
            asTrimmedString(experienceSec.title) || DEFAULT_SECTION_COPY.experienceTitle
          ),
          experienceSubtitle: sanitizePunctuation(
            asTrimmedString(experienceSec.subtitle) || DEFAULT_SECTION_COPY.experienceSubtitle
          ),
          skillsTitle: sanitizePunctuation(
            asTrimmedString(skillsSec.title) || DEFAULT_SECTION_COPY.skillsTitle
          ),
          contactTitle: sanitizePunctuation(
            asTrimmedString(contactSec.title) || DEFAULT_SECTION_COPY.contactTitle
          ),
          contactSubtitle: sanitizePunctuation(
            asTrimmedString(contactSec.subtitle) || DEFAULT_SECTION_COPY.contactSubtitle
          ),
          contactAvailability: sanitizePunctuation(
            asTrimmedString(contactSec.content) || DEFAULT_SECTION_COPY.contactAvailability
          ),
          footerTitle: sanitizePunctuation(
            asTrimmedString(footerSec.title) || DEFAULT_SECTION_COPY.footerTitle
          ),
          footerSubtitle: sanitizePunctuation(
            asTrimmedString(footerSec.subtitle) || DEFAULT_SECTION_COPY.footerSubtitle
          ),
        };

        const mappedProjects = mapDbProjects(rawProjects);
        const mappedServices = mapDbServices(rawServices);
        const mappedProcess = mapDbProcess(rawProcess);
        const mappedNotes = mapDbNotes(rawNotes);
        const mappedFaqs = mapDbFaqs(rawFaqs);

        const mappedExp: PortfolioExperience[] = [
          ...rawExperiences.map((e) => ({
            period: sanitizePunctuation(asTrimmedString(e.period)),
            role: sanitizePunctuation(asTrimmedString(e.position) || "Software Developer"),
            company: sanitizePunctuation(asTrimmedString(e.company)),
            detail: sanitizePunctuation(asTrimmedString(e.description)),
            type: "work" as const,
          })),
          ...rawEducation.map((ed) => ({
            period: sanitizePunctuation(asTrimmedString(ed.period)),
            role: sanitizePunctuation(asTrimmedString(ed.degree)),
            company: sanitizePunctuation(asTrimmedString(ed.institution)),
            detail: sanitizePunctuation(asTrimmedString(ed.description)),
            type: "education" as const,
          })),
        ];

        const mappedStats: PortfolioStat[] =
          rawStats.length > 0
            ? rawStats.slice(0, 4).map((s) => ({
                value: sanitizePunctuation(asTrimmedString(s.value)),
                label: sanitizePunctuation(asTrimmedString(s.label)),
              }))
            : DEFAULT_STATS;

        const heroSkills = rawSkills
          .filter((s) => s.show_in_hero !== 0 && s.show_in_hero !== false)
          .map((s) => sanitizePunctuation(asTrimmedString(s.title)))
          .filter(Boolean);

        const allSkillTitles = rawSkills
          .map((s) => sanitizePunctuation(asTrimmedString(s.title)))
          .filter(Boolean);

        const coreStack =
          heroSkills.length > 0
            ? heroSkills.slice(0, 7)
            : allSkillTitles.length > 0
              ? allSkillTitles.slice(0, 7)
              : CORE_STACK;

        const mappedToolkit: PortfolioToolkitItem[] =
          rawSkills.length > 0
            ? rawSkills.slice(0, 8).map((s) => {
                const name = sanitizePunctuation(asTrimmedString(s.title) || "Tool");
                const explicitBadge = sanitizePunctuation(asTrimmedString(s.badge))
                  .slice(0, 3)
                  .toUpperCase();
                return {
                  badge: explicitBadge || makeBadge(name),
                  name,
                  note: sanitizePunctuation(asTrimmedString(s.description)),
                };
              })
            : TOOLKIT_ITEMS;

        setData({
          profile,
          sectionCopy,
          projects: mappedProjects,
          services: mappedServices,
          processSteps: mappedProcess,
          notes: mappedNotes,
          faqs: mappedFaqs,
          experiences: mappedExp.length > 0 ? mappedExp : EXPERIENCE_ITEMS,
          stats: mappedStats,
          coreStack,
          toolkit: mappedToolkit,
          isLoaded: true,
        });
      }
    );

    return () => {
      active = false;
    };
  }, []);

  return data;
}
