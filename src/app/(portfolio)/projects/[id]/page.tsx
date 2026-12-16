import type { Metadata } from "next";
import { ProjectDetailRoutePage } from "@/components/portfolio/RoutePages";

export const metadata: Metadata = {
  title: "Project Case Study - Adam Ghazy",
  description:
    "Engineering case study detailing problem, architecture, implementation, and measurable results.",
};

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProjectDetailRoutePage projectId={id} />;
}
