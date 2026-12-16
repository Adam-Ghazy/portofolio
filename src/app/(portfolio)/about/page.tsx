import type { Metadata } from "next";
import { AboutRoutePage } from "@/components/portfolio/RoutePages";
import { buildAbsoluteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About - Adam Ghazy",
  description:
    "Background, work experience, education, areas of focus, and tech stack of Adam Ghazy Al Falah.",
  alternates: {
    canonical: buildAbsoluteUrl("/about"),
  },
  openGraph: {
    type: "profile",
    url: buildAbsoluteUrl("/about"),
    title: "About - Adam Ghazy",
    description:
      "Background, work experience, education, areas of focus, and tech stack of Adam Ghazy Al Falah.",
  },
};

export default function AboutPage() {
  return <AboutRoutePage />;
}
