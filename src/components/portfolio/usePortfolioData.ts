"use client";

import { useEffect, useState } from "react";
import {
  createEmptyPortfolioData,
  mapRawPortfolioData,
  sanitizePunctuation,
  type LivePortfolioData,
  type PortfolioExperience,
  type PortfolioLoadStatus,
  type PortfolioProfile,
  type PortfolioStat,
  type PortfolioToolkitItem,
  type SectionCopy,
} from "@/lib/portfolio-mapper";

export {
  sanitizePunctuation,
  type LivePortfolioData,
  type PortfolioExperience,
  type PortfolioLoadStatus,
  type PortfolioProfile,
  type PortfolioStat,
  type PortfolioToolkitItem,
  type SectionCopy,
};

async function fetchJsonArray(
  url: string
): Promise<{ ok: boolean; data: Record<string, unknown>[] }> {
  try {
    const res = await fetch(url);
    if (!res.ok) return { ok: false, data: [] };
    const data = await res.json();
    return { ok: true, data: Array.isArray(data) ? data : [] };
  } catch {
    return { ok: false, data: [] };
  }
}

async function fetchJsonObject(
  url: string
): Promise<{ ok: boolean; data: Record<string, string> }> {
  try {
    const res = await fetch(url);
    if (!res.ok) return { ok: false, data: {} };
    const data = await res.json();
    return {
      ok: true,
      data: data && typeof data === "object" && !Array.isArray(data) ? data : {},
    };
  } catch {
    return { ok: false, data: {} };
  }
}

export function usePortfolioData(initialData?: LivePortfolioData): LivePortfolioData {
  const [fetchedData, setFetchedData] = useState<LivePortfolioData>(() =>
    createEmptyPortfolioData("loading")
  );

  useEffect(() => {
    if (initialData) return;

    let active = true;

    Promise.all([
      fetchJsonArray("/api/sections"),
      fetchJsonArray("/api/projects"),
      fetchJsonArray("/api/services"),
      fetchJsonArray("/api/process"),
      fetchJsonArray("/api/notes"),
      fetchJsonArray("/api/faqs"),
      fetchJsonArray("/api/experiences"),
      fetchJsonArray("/api/education"),
      fetchJsonArray("/api/skills"),
      fetchJsonArray("/api/about-stats"),
      fetchJsonObject("/api/settings"),
    ]).then(
      ([
        sections,
        projects,
        services,
        processSteps,
        notes,
        faqs,
        experiences,
        education,
        skills,
        stats,
        settings,
      ]) => {
        if (!active) return;

        const results = [
          sections,
          projects,
          services,
          processSteps,
          notes,
          faqs,
          experiences,
          education,
          skills,
          stats,
          settings,
        ];
        const anySucceeded = results.some((r) => r.ok);
        if (!anySucceeded) {
          setFetchedData(
            createEmptyPortfolioData(
              "error",
              "Portfolio content could not be loaded right now. Please try again later."
            )
          );
          return;
        }

        setFetchedData(
          mapRawPortfolioData({
            sections: sections.data,
            projects: projects.data,
            services: services.data,
            processSteps: processSteps.data,
            notes: notes.data,
            faqs: faqs.data,
            experiences: experiences.data,
            education: education.data,
            skills: skills.data,
            stats: stats.data,
            settings: settings.data,
          })
        );
      }
    );

    return () => {
      active = false;
    };
  }, [initialData]);

  return initialData ?? fetchedData;
}
