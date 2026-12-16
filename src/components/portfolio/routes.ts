import type { JournalArticle, ProjectItem, PortfolioPage } from "./data";

export const PAGE_ROUTES: Record<PortfolioPage, string> = {
  home: "/",
  work: "/projects",
  "case-study": "/projects",
  about: "/about",
  journal: "/notes",
  note: "/notes",
  contact: "/contact",
  "404": "/404",
};

export function getPageHref(page: PortfolioPage): string {
  return PAGE_ROUTES[page] || "/";
}

export function getProjectHref(project: Pick<ProjectItem, "id">): string {
  return `/projects/${encodeURIComponent(project.id)}`;
}

export function getNoteHref(note: Pick<JournalArticle, "slug" | "id">): string {
  return `/notes/${encodeURIComponent(note.slug || note.id)}`;
}

export function pathnameToPortfolioPage(pathname: string): PortfolioPage {
  if (!pathname || pathname === "/") return "home";
  if (pathname === "/projects" || pathname === "/work") return "work";
  if (pathname.startsWith("/projects/")) return "case-study";
  if (pathname === "/about" || pathname.startsWith("/about/")) return "about";
  if (pathname === "/notes" || pathname === "/journal") return "journal";
  if (pathname.startsWith("/notes/")) return "note";
  if (pathname === "/contact" || pathname.startsWith("/contact/")) return "contact";
  return "404";
}
