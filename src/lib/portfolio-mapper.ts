import {
  DEV_ROLES_CYCLE,
  type FaqItem,
  type JournalArticle,
  type ProcessStep,
  type ProjectItem,
  type ProjectMediaItem,
  type ServiceItem,
} from "@/components/portfolio/data";
import { computeReadTime } from "./read-time";

export type PortfolioLoadStatus = "loading" | "ready" | "error";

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
  skillsSubtitle: string;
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
  type: "work" | "education";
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
  status: PortfolioLoadStatus;
  error: string | null;
  isLoaded: boolean;
}

export interface RawPortfolioRecords {
  sections: Record<string, unknown>[];
  projects: Record<string, unknown>[];
  services: Record<string, unknown>[];
  processSteps: Record<string, unknown>[];
  notes: Record<string, unknown>[];
  faqs: Record<string, unknown>[];
  experiences: Record<string, unknown>[];
  education: Record<string, unknown>[];
  skills: Record<string, unknown>[];
  stats: Record<string, unknown>[];
  settings: Record<string, string>;
}

const EMPTY_PROFILE: PortfolioProfile = {
  brandName: "Adam.",
  fullName: "Adam Ghazy Al Falah",
  firstName: "Adam",
  role: "",
  heroRoles: DEV_ROLES_CYCLE,
  heroIntro: "",
  photoUrl: "",
  aboutHeading: "About Me",
  aboutStatement: "",
  aboutBioParagraphs: [],
  email: "",
  phone: "",
  location: "",
  linkedin: "",
  github: "",
};

const EMPTY_SECTION_COPY: SectionCopy = {
  projectsTitle: "All projects",
  projectsSubtitle: "",
  servicesTitle: "Areas of focus",
  servicesSubtitle: "",
  processTitle: "",
  processSubtitle: "",
  notesTitle: "Engineering notes",
  notesSubtitle: "",
  experienceTitle: "Experience & Education",
  experienceSubtitle: "",
  skillsTitle: "Tech stack & tools",
  skillsSubtitle: "",
  contactTitle: "Let's connect",
  contactSubtitle: "",
  contactAvailability: "",
  footerTitle: "Let's work together.",
  footerSubtitle: "",
};

export function createEmptyPortfolioData(
  status: PortfolioLoadStatus,
  error: string | null = null
): LivePortfolioData {
  return {
    profile: { ...EMPTY_PROFILE },
    sectionCopy: { ...EMPTY_SECTION_COPY },
    projects: [],
    services: [],
    processSteps: [],
    notes: [],
    faqs: [],
    experiences: [],
    stats: [],
    coreStack: [],
    toolkit: [],
    status,
    error,
    isLoaded: status !== "loading",
  };
}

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

export function mapDbProject(p: Record<string, unknown>, idx: number): ProjectItem {
  const title = sanitizePunctuation(asTrimmedString(p.title) || `Project ${idx + 1}`);
  const tags = Array.isArray(p.tags)
    ? (p.tags as unknown[])
        .map((t) => sanitizePunctuation(asTrimmedString(t)))
        .filter(Boolean)
    : asTrimmedString(p.tags)
        .split(",")
        .map((s) => sanitizePunctuation(s.trim()))
        .filter(Boolean);

  const role = sanitizePunctuation(asTrimmedString(p.role));
  const explicitCategory = sanitizePunctuation(asTrimmedString(p.category));
  const category = explicitCategory || inferCategory(tags, role);
  const year = sanitizePunctuation(asTrimmedString(p.year));

  const rawMedia = Array.isArray(p.media) ? (p.media as Record<string, unknown>[]) : [];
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
  const approach = sanitizePunctuation(asTrimmedString(p.solution));
  const result = sanitizePunctuation(asTrimmedString(p.impact));

  const architecture =
    sanitizePunctuation(asTrimmedString(p.architecture)) || tags.slice(0, 2).join(" + ");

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
    repoName: title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""),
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
    detailImageUrl: asTrimmedString(p.detail_image_url) || undefined,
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
}

export function mapDbNote(n: Record<string, unknown>, idx: number): JournalArticle | null {
  const title = sanitizePunctuation(asTrimmedString(n.title));
  if (!title) return null;

  const id = String(n.id ?? idx + 1);
  const rawTheme = asTrimmedString(n.visual_theme) as JournalArticle["visualTheme"];
  const visualTheme = NOTE_THEMES.includes(rawTheme)
    ? rawTheme
    : NOTE_THEMES[idx % NOTE_THEMES.length];

  const content = sanitizePunctuation(asTrimmedString(n.content));
  // Always derive read time honestly from actual content length (empty when no content)
  const readTime = computeReadTime(content);

  return {
    id,
    slug: asTrimmedString(n.slug) || id,
    title,
    category: sanitizePunctuation(asTrimmedString(n.category) || "Engineering"),
    date: sanitizePunctuation(asTrimmedString(n.date)),
    readTime,
    excerpt: sanitizePunctuation(asTrimmedString(n.excerpt)),
    content,
    imageUrl: asTrimmedString(n.image_url) || undefined,
    featured: Boolean(Number(n.is_featured)),
    visualTheme,
  };
}

export function mapRawPortfolioData(raw: RawPortfolioRecords): LivePortfolioData {
  const {
    sections,
    projects: rawProjects,
    services: rawServices,
    processSteps: rawProcess,
    notes: rawNotes,
    faqs: rawFaqs,
    experiences: rawExperiences,
    education: rawEducation,
    skills: rawSkills,
    stats: rawStats,
    settings,
  } = raw;

  const findSection = (slug: string) => sections.find((s) => s.slug === slug) || {};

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

  const fullName = sanitizePunctuation(asTrimmedString(hero.title) || EMPTY_PROFILE.fullName);
  const firstName = fullName.split(" ")[0] || EMPTY_PROFILE.firstName;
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
  const aboutBioParagraphs = splitBio.length > 0 ? splitBio : aboutSubtitle ? [aboutSubtitle] : [];

  const profile: PortfolioProfile = {
    brandName,
    fullName,
    firstName,
    role: sanitizePunctuation(asTrimmedString(hero.content)),
    heroRoles,
    heroIntro: sanitizePunctuation(asTrimmedString(hero.subtitle)),
    photoUrl: asTrimmedString(hero.image_url),
    aboutHeading: sanitizePunctuation(asTrimmedString(about.title) || EMPTY_PROFILE.aboutHeading),
    aboutStatement: aboutSubtitle,
    aboutBioParagraphs,
    email: asTrimmedString(settings.email),
    phone: asTrimmedString(settings.phone),
    location: sanitizePunctuation(asTrimmedString(settings.location)),
    linkedin: asTrimmedString(settings.linkedin),
    github: asTrimmedString(settings.github),
  };

  const rawProjectsTitle = sanitizePunctuation(asTrimmedString(projectsSec.title));
  const normalizedProjectsTitle =
    rawProjectsTitle === "All Project" || !rawProjectsTitle ? "All projects" : rawProjectsTitle;

  const sectionCopy: SectionCopy = {
    projectsTitle: normalizedProjectsTitle,
    projectsSubtitle: sanitizePunctuation(asTrimmedString(projectsSec.subtitle)),
    servicesTitle: sanitizePunctuation(
      asTrimmedString(servicesSec.title) || EMPTY_SECTION_COPY.servicesTitle
    ),
    servicesSubtitle: sanitizePunctuation(asTrimmedString(servicesSec.subtitle)),
    processTitle: sanitizePunctuation(asTrimmedString(processSec.title)),
    processSubtitle: sanitizePunctuation(asTrimmedString(processSec.subtitle)),
    notesTitle: sanitizePunctuation(
      asTrimmedString(notesSec.title) || EMPTY_SECTION_COPY.notesTitle
    ),
    notesSubtitle: sanitizePunctuation(asTrimmedString(notesSec.subtitle)),
    experienceTitle: sanitizePunctuation(
      asTrimmedString(experienceSec.title) || EMPTY_SECTION_COPY.experienceTitle
    ),
    experienceSubtitle: sanitizePunctuation(asTrimmedString(experienceSec.subtitle)),
    skillsTitle: sanitizePunctuation(
      asTrimmedString(skillsSec.title) || EMPTY_SECTION_COPY.skillsTitle
    ),
    skillsSubtitle: sanitizePunctuation(asTrimmedString(skillsSec.subtitle)),
    contactTitle: sanitizePunctuation(
      asTrimmedString(contactSec.title) || EMPTY_SECTION_COPY.contactTitle
    ),
    contactSubtitle: sanitizePunctuation(asTrimmedString(contactSec.subtitle)),
    contactAvailability: sanitizePunctuation(asTrimmedString(contactSec.content)),
    footerTitle: sanitizePunctuation(
      asTrimmedString(footerSec.title) || EMPTY_SECTION_COPY.footerTitle
    ),
    footerSubtitle: sanitizePunctuation(asTrimmedString(footerSec.subtitle)),
  };

  const projects: ProjectItem[] = rawProjects.map((p, idx) => mapDbProject(p, idx));

  const services: ServiceItem[] = rawServices
    .map((s, idx) => {
      const title = sanitizePunctuation(asTrimmedString(s.title));
      const rawTheme = asTrimmedString(s.visual_theme) as ServiceItem["visualTheme"];
      const visualTheme = SERVICE_THEMES.includes(rawTheme)
        ? rawTheme
        : SERVICE_THEMES[idx % SERVICE_THEMES.length];

      return {
        id: String(s.id ?? idx + 1),
        layerName: `# Focus / ${title || `Capability ${idx + 1}`}`,
        title,
        description: sanitizePunctuation(asTrimmedString(s.description)),
        timeline: sanitizePunctuation(asTrimmedString(s.timeline)),
        visualTheme,
      };
    })
    .filter((s) => Boolean(s.title));

  const processSteps: ProcessStep[] = rawProcess
    .map((step, idx) => {
      const rawAlign = asTrimmedString(step.align);
      const align: "left" | "right" =
        rawAlign === "right"
          ? "right"
          : rawAlign === "left"
            ? "left"
            : idx % 2 === 1
              ? "right"
              : "left";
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

  const notes: JournalArticle[] = rawNotes
    .map((n, idx) => mapDbNote(n, idx))
    .filter((n): n is JournalArticle => n !== null);

  const faqs: FaqItem[] = rawFaqs
    .map((f, idx) => ({
      id: String(f.id ?? idx + 1),
      q: sanitizePunctuation(asTrimmedString(f.question)),
      a: sanitizePunctuation(asTrimmedString(f.answer)),
    }))
    .filter((f) => Boolean(f.q && f.a));

  const experiences: PortfolioExperience[] = [
    ...rawExperiences.map((e) => ({
      period: sanitizePunctuation(asTrimmedString(e.period)),
      role: sanitizePunctuation(asTrimmedString(e.position)),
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
  ].filter((item) => Boolean(item.role || item.company));

  const stats: PortfolioStat[] = rawStats
    .map((s) => ({
      value: sanitizePunctuation(asTrimmedString(s.value)),
      label: sanitizePunctuation(asTrimmedString(s.label)),
    }))
    .filter((s) => Boolean(s.value && s.label))
    .slice(0, 4);

  // Strict C1 rule: ONLY active skills with show_in_hero enabled, strictly respecting CMS sort_order.
  // No hardcoded fallback list, no fallback to non-hero skills.
  const activeSkills = rawSkills.filter(
    (s) => s.is_active === undefined || Boolean(Number(s.is_active))
  );

  const coreStack: string[] = activeSkills
    .filter((s) => Boolean(Number(s.show_in_hero)))
    .map((s) => sanitizePunctuation(asTrimmedString(s.title)))
    .filter(Boolean);

  const toolkit: PortfolioToolkitItem[] = activeSkills
    .map((s) => {
      const name = sanitizePunctuation(asTrimmedString(s.title));
      const explicitBadge = sanitizePunctuation(asTrimmedString(s.badge))
        .slice(0, 3)
        .toUpperCase();
      return {
        badge: explicitBadge || makeBadge(name),
        name,
        note: sanitizePunctuation(asTrimmedString(s.description)),
      };
    })
    .filter((item) => Boolean(item.name));

  return {
    profile,
    sectionCopy,
    projects,
    services,
    processSteps,
    notes,
    faqs,
    experiences,
    stats,
    coreStack,
    toolkit,
    status: "ready",
    error: null,
    isLoaded: true,
  };
}
