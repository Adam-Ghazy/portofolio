import type { Metadata } from "next";
import { AboutRoutePage } from "@/components/portfolio/RoutePages";

export const metadata: Metadata = {
  title: "About - Adam Ghazy",
  description:
    "Background, work experience, education, and tech stack of Adam Ghazy Al Falah.",
};

export default function AboutPage() {
  return <AboutRoutePage />;
}
