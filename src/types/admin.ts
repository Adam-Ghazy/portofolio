// Shared Admin Dashboard & API Types

export type Tab =
  | 'sections'
  | 'projects'
  | 'services'
  | 'process'
  | 'notes'
  | 'faqs'
  | 'experiences'
  | 'education'
  | 'skills'
  | 'stats'
  | 'messages'
  | 'settings';

export interface Section {
  id?: number;
  slug: string;
  title: string;
  subtitle: string;
  content: string;
  image_url?: string;
  sort_order: number;
  is_active: number;
  updated_at?: string;
}

export interface ProjectMetric {
  value: string;
  label: string;
}

export interface ProjectCodeSnippet {
  filename: string;
  language: string;
  code: string;
}

export interface ProjectQuote {
  text: string;
  author: string;
  role: string;
}

export interface ProjectMedia {
  id?: number;
  project_id?: number;
  media_type: 'image' | 'video' | string;
  url: string;
  caption?: string;
  sort_order?: number;
  is_active?: number;
}

export interface Project {
  id?: number;
  title: string;
  tagline?: string;
  description: string;
  category?: string;
  architecture?: string;
  paragraph1?: string;
  problem?: string;
  solution?: string;
  impact?: string;
  metrics?: ProjectMetric[];
  code_snippet?: ProjectCodeSnippet | null;
  quote?: ProjectQuote | null;
  image_url?: string;
  detail_image_url?: string;
  visual_type?: string;
  year: string;
  role: string;
  tags: string;
  link?: string;
  media?: ProjectMedia[];
  sort_order: number;
  is_active: number;
  created_at?: string;
  updated_at?: string;
}

export interface Service {
  id?: number;
  title: string;
  description: string;
  timeline: string;
  visual_theme: string;
  sort_order: number;
  is_active: number;
  created_at?: string;
  updated_at?: string;
}

export interface ProcessStep {
  id?: number;
  num: string;
  phase: string;
  trigger_label: string;
  title: string;
  description: string;
  align: 'left' | 'right' | string;
  visual_theme: string;
  sort_order: number;
  is_active: number;
  created_at?: string;
  updated_at?: string;
}

export interface NoteItem {
  id?: number;
  slug: string;
  title: string;
  category: string;
  date: string;
  read_time: string;
  excerpt: string;
  content: string;
  image_url?: string;
  visual_theme: string;
  is_featured: number;
  sort_order: number;
  is_active: number;
  created_at?: string;
  updated_at?: string;
}

export interface FaqItem {
  id?: number;
  question: string;
  answer: string;
  sort_order: number;
  is_active: number;
  created_at?: string;
  updated_at?: string;
}

export interface Experience {
  id?: number;
  company: string;
  position: string;
  period: string;
  description: string;
  sort_order: number;
  is_active: number;
  created_at?: string;
  updated_at?: string;
}

export interface Education {
  id?: number;
  degree: string;
  institution: string;
  period: string;
  description?: string;
  sort_order: number;
  is_active: number;
}

export interface Skill {
  id?: number;
  title: string;
  description: string;
  badge?: string;
  show_in_hero?: number;
  sort_order: number;
  is_active: number;
  created_at?: string;
}

export interface AboutStat {
  id?: number;
  value: string;
  label: string;
  sort_order: number;
  is_active: number;
}

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  is_read: number;
  created_at: string;
}

export interface Settings {
  brand_name: string;
  hero_roles: string;
  email: string;
  location: string;
  github: string;
  linkedin: string;
  [key: string]: string | undefined;
}

export type AdminData =
  | Section
  | Project
  | Service
  | ProcessStep
  | NoteItem
  | FaqItem
  | Experience
  | Education
  | Skill
  | AboutStat;

export interface FormErrors {
  [key: string]: string;
}
