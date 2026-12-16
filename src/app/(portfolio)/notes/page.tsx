import type { Metadata } from "next";
import { NotesRoutePage } from "@/components/portfolio/RoutePages";
import { buildAbsoluteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Engineering Notes - Adam Ghazy",
  description:
    "Short notes on mobile development, frontend craft, and backend lessons from real projects.",
  alternates: {
    canonical: buildAbsoluteUrl("/notes"),
  },
  openGraph: {
    type: "website",
    url: buildAbsoluteUrl("/notes"),
    title: "Engineering Notes - Adam Ghazy",
    description:
      "Short notes on mobile development, frontend craft, and backend lessons from real projects.",
  },
};

export default function NotesPage() {
  return <NotesRoutePage />;
}
