import type { Metadata } from "next";
import { ProjectsRoutePage } from "@/components/portfolio/RoutePages";
import { buildAbsoluteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "All projects - Adam Ghazy",
  description:
    "Selected web and mobile applications built across campus platforms, public services, and enterprise operations.",
  alternates: {
    canonical: buildAbsoluteUrl("/projects"),
  },
  openGraph: {
    type: "website",
    url: buildAbsoluteUrl("/projects"),
    title: "All projects - Adam Ghazy",
    description:
      "Selected web and mobile applications built across campus platforms, public services, and enterprise operations.",
  },
};

export default function ProjectsPage() {
  return <ProjectsRoutePage />;
}
