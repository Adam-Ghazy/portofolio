import type { Metadata } from "next";
import { NoteDetailRoutePage } from "@/components/portfolio/RoutePages";

export const metadata: Metadata = {
  title: "Engineering Note - Adam Ghazy",
  description: "Technical write-up on mobile, frontend, and backend development.",
};

export default async function NoteDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <NoteDetailRoutePage slug={slug} />;
}
