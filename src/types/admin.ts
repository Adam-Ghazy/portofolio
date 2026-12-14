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
  title_id?: string;
  subtitle: string;
  subtitle_id?: string;
  content: string;
  content_id?: string;
  image_url?: string;
  sort_order: number;
  is_active: number;
  updated_at?: string;
}

export interface ProjectMetric {
  value: string;
  label: string;
  label_id?: string;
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
  caption_id?: string;
  sort_order?: number;
  is_active?: number;
}

export interface Project {
  id?: number;
  title: string;
  title_id?: string;
  tagline?: string;
  description: string;
  description_id?: string;
  category?: string;
  architecture?: string;
  paragraph1?: string;
  paragraph1_id?: string;
  paragraph2?: string;
  paragraph2_id?: string;
  problem?: string;
  problem_id?: string;
  solution?: string;
  solution_id?: string;
  impact?: string;
  impact_id?: string;
  contributions?: string;
  contributions_id?: string;
  metrics?: ProjectMetric[];
  code_snippet?: ProjectCodeSnippet | null;
  quote?: ProjectQuote | null;
  image_url?: string;
  visual_type?: string;
  year: string;
  role: string;
  role_id?: string;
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
  tags?: string;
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

export interface SystemItem {
  title: string;
  title_id?: string;
  tagline?: string;
  tagline_id?: string;
  description: string;
  description_id?: string;
  tech?: string;
}

export interface Experience {
  id?: number;
  company: string;
  position: string;
  position_id?: string;
  program?: string;
  program_id?: string;
  location: string;
  period: string;
  description: string;
  description_id?: string;
  systems?: string;
  systems_id?: string;
  technologies: string;
  collaboration?: string;
  collaboration_id?: string;
  sort_order: number;
  is_active: number;
  created_at?: string;
  updated_at?: string;
}

export interface Education {
  id?: number;
  degree: string;
  degree_id?: string;
  institution: string;
  location: string;
  period: string;
  gpa: string;
  description?: string;
  description_id?: string;
  sort_order: number;
  is_active: number;
}

export interface Certification {
  id?: number;
  title: string;
  title_id?: string;
  issuer: string;
  location: string;
  issue_date: string;
  credential_info?: string;
  credential_info_id?: string;
  sort_order: number;
  is_active: number;
}

export interface Skill {
  id?: number;
  title: string;
  description: string;
  description_id?: string;
  icon: string;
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
  label_id?: string;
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
  brand_name?: string;
  site_title: string;
  site_title_id?: string;
  site_description: string;
  site_description_id?: string;
  hero_meta: string;
  hero_meta_id?: string;
  hero_roles?: string;
  footer_tagline: string;
  footer_tagline_id?: string;
  status_left: string;
  status_right: string;
  email: string;
  phone: string;
  linkedin: string;
  github?: string;
  location: string;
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
  | Certification
  | Skill
  | AboutStat;

export interface FormErrors {
  [key: string]: string;
}
