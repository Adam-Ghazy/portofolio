export type PortfolioPage =
  | "home"
  | "work"
  | "case-study"
  | "about"
  | "journal"
  | "note"
  | "contact"
  | "404";

export interface ProjectMediaItem {
  id?: number | string;
  url: string;
  media_type: "image" | "video" | string;
  caption?: string;
  sort_order?: number;
}

export interface ProjectItem {
  id: string;
  num: string;
  title: string;
  repoName: string;
  category: string;
  year: string;
  stack: string[];
  summary: string;
  role: string;
  architecture: string;
  impact: string;
  tagline: string;
  visualType: "pulsepay" | "trackflow" | "devkit" | "gatekeeper" | "fieldops" | "metricpulse";
  imageUrl?: string;
  detailImageUrl?: string;
  media?: ProjectMediaItem[];
  link?: string;
  overview: string;
  challenge: string;
  approach: string;
  result: string;
  codeSnippet?: {
    filename: string;
    language: string;
    code: string;
  };
  metrics: { value: string; label: string }[];
  quote?: { text: string; author: string; role: string };
}

export interface ServiceItem {
  id: string;
  layerName: string;
  title: string;
  description: string;
  timeline: string;
  tags?: string[];
  visualTheme: "mobile" | "frontend" | "backend" | "performance";
}

export interface ProcessStep {
  id?: string;
  num: string;
  phase: string;
  triggerLabel: string;
  title: string;
  description: string;
  align: "left" | "right";
  visualTheme: "architecture" | "build" | "qa" | "deploy";
}

export interface JournalArticle {
  id: string;
  slug: string;
  title: string;
  category: string;
  date: string;
  readTime: string;
  excerpt: string;
  content: string;
  imageUrl?: string;
  featured?: boolean;
  visualTheme: "offline" | "lcp" | "laravel" | "motion" | "migrations";
}

export interface FaqItem {
  id?: string;
  q: string;
  a: string;
}

export const DEV_ROLES_CYCLE = [
  "Mobile Developer",
  "Frontend Developer",
  "Backend Developer",
  "Full-Stack Developer",
];
