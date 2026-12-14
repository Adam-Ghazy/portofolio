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
  photoUrl: string;
  aboutStatement: string;
  aboutBioPrimary: string;
  aboutBioSecondary: string;
  email: string;
  location: string;
  linkedin: string;
  github: string;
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

export interface LivePortfolioData {
  profile: PortfolioProfile;
  projects: ProjectItem[];
  experiences: PortfolioExperience[];
  coreStack: string[];
  toolkit: PortfolioToolkitItem[];
}

const DEFAULT_PROFILE: PortfolioProfile = {
  fullName: "Adam Ghazy Al Falah",
  firstName: "Adam",
  role: "Mobile, Frontend & Backend Developer",
  photoUrl: "/uploads/profile_hero.jpg",
  aboutStatement:
    "From clean relational schemas to 60fps mobile interfaces, I engineer reliable software that feels fast, scales cleanly and solves real operational problems.",
  aboutBioPrimary:
    "I'm Adam Ghazy Al Falah, a Mobile, Frontend & Backend Developer based in East Java, Indonesia.",
  aboutBioSecondary:
    "A PENS graduate focused on shipping practical production software with Flutter, Next.js, TypeScript, Laravel, and clean REST APIs.",
  email: "adam@ghazy.dev",
  location: "Madiun, Indonesia",
  linkedin: "https://www.linkedin.com/in/adamghazy",
  github: "https://github.com",
};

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
  if (joined.includes("flutter") || joined.includes("mobile") || joined.includes("android") || joined.includes("ios")) {
    return "Mobile";
  }
  if (joined.includes("api") || joined.includes("laravel") || joined.includes("backend")) {
    if (joined.includes("next") || joined.includes("react") || joined.includes("full")) {
      return "Full-Stack";
    }
    return "Backend / API";
  }
  if (joined.includes("react") || joined.includes("next") || joined.includes("ui") || joined.includes("frontend")) {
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
    projects: PROJECTS,
    experiences: EXPERIENCE_ITEMS,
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
      safeGetObject("/api/settings"),
    ]).then(([sections, rawProjects, rawExperiences, rawEducation, rawSkills, settings]) => {
      if (!active) return;

      const findSection = (slug: string) =>
        sections.find((s) => s.slug === slug) || {};

      const hero = findSection("hero");
      const about = findSection("about");

      const fullName = sanitizePunctuation(
        (hero.title as string) || DEFAULT_PROFILE.fullName
      );
      const firstName = fullName.split(" ")[0] || DEFAULT_PROFILE.firstName;

      const profile: PortfolioProfile = {
        fullName,
        firstName,
        role: sanitizePunctuation((hero.content as string) || DEFAULT_PROFILE.role),
        photoUrl: (hero.image_url as string) || DEFAULT_PROFILE.photoUrl,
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
        location: sanitizePunctuation(settings.location || DEFAULT_PROFILE.location),
        linkedin: settings.linkedin || DEFAULT_PROFILE.linkedin,
        github: settings.github || DEFAULT_PROFILE.github,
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
                overview: sanitizePunctuation(
                  (p.paragraph1 as string) || desc
                ),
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
        projects: mappedProjects,
        experiences: mappedExp.length > 0 ? mappedExp : EXPERIENCE_ITEMS,
        coreStack: skillTitles.length > 0 ? skillTitles.slice(0, 7) : CORE_STACK,
        toolkit: mappedToolkit,
      });
    });

    return () => {
      active = false;
    };
  }, []);

  return data;
}
