import type { Metadata } from "next";
import { NotesRoutePage } from "@/components/portfolio/RoutePages";

export const metadata: Metadata = {
  title: "Engineering Notes - Adam Ghazy",
  description:
    "Short notes on mobile development, frontend craft, and backend lessons from real projects.",
};

export default function NotesPage() {
  return <NotesRoutePage />;
}
