import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NoteDetailRoutePage } from "@/components/portfolio/RoutePages";
import { getPublishedNoteBySlug } from "@/lib/portfolio-server";
import { buildAbsoluteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { note } = getPublishedNoteBySlug(slug);

  if (!note) {
    return {
      title: "Note Not Found - Adam Ghazy",
      robots: { index: false, follow: false },
    };
  }

  const canonical = buildAbsoluteUrl(`/notes/${encodeURIComponent(note.slug)}`);
  const description = note.excerpt || `${note.title} — engineering note by Adam Ghazy Al Falah.`;
  const ogImages = note.imageUrl
    ? [
        {
          url: note.imageUrl.startsWith("http")
            ? note.imageUrl
            : buildAbsoluteUrl(note.imageUrl),
          alt: note.title,
        },
      ]
    : undefined;

  return {
    title: `${note.title} - Adam Ghazy`,
    description,
    alternates: { canonical },
    openGraph: {
      type: "article",
      url: canonical,
      title: `${note.title} - Adam Ghazy`,
      description,
      images: ogImages,
    },
    twitter: {
      card: ogImages ? "summary_large_image" : "summary",
      title: `${note.title} - Adam Ghazy`,
      description,
    },
  };
}

export default async function NoteDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { note, error } = getPublishedNoteBySlug(slug);

  if (error) {
    return <NoteDetailRoutePage slug={slug} serverError={error} />;
  }

  if (!note) {
    notFound();
  }

  return <NoteDetailRoutePage slug={note.slug} initialNote={note} />;
}
