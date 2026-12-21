import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectDetailRoutePage } from "@/components/portfolio/RoutePages";
import { getPublishedProjectById } from "@/lib/portfolio-server";
import { buildAbsoluteUrl } from "@/lib/site-url";
import { isVideoUrl } from "@/lib/media-formats";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const { project } = getPublishedProjectById(id);

  if (!project) {
    return {
      title: "Project Not Found - Adam Ghazy",
      robots: { index: false, follow: false },
    };
  }

  const canonical = buildAbsoluteUrl(`/projects/${encodeURIComponent(project.id)}`);
  const description =
    project.tagline ||
    project.summary ||
    project.overview ||
    `${project.title} engineering case study.`;
  const detailImageUrl = project.detailImageUrl || project.imageUrl;
  const ogImages =
    detailImageUrl && !isVideoUrl(detailImageUrl)
      ? [
          {
            url: detailImageUrl.startsWith("http")
              ? detailImageUrl
              : buildAbsoluteUrl(detailImageUrl),
            alt: project.title,
          },
        ]
      : undefined;

  return {
    title: `${project.title} - Adam Ghazy`,
    description,
    alternates: { canonical },
    openGraph: {
      type: "article",
      url: canonical,
      title: `${project.title} - Adam Ghazy`,
      description,
      images: ogImages,
    },
    twitter: {
      card: ogImages ? "summary_large_image" : "summary",
      title: `${project.title} - Adam Ghazy`,
      description,
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { project, error } = getPublishedProjectById(id);

  if (error) {
    return <ProjectDetailRoutePage projectId={id} serverError={error} />;
  }

  if (!project) {
    notFound();
  }

  return <ProjectDetailRoutePage projectId={project.id} initialProject={project} />;
}
