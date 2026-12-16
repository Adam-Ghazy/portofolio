import type { Metadata } from "next";
import { ProjectsRoutePage } from "@/components/portfolio/RoutePages";

export const metadata: Metadata = {
  title: "Projects - Adam Ghazy",
  description:
    "Selected web and mobile applications built across campus platforms, public services, and enterprise operations.",
};

export default function ProjectsPage() {
  return <ProjectsRoutePage />;
}
