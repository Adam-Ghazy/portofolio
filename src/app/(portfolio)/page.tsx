import type { Metadata } from "next";
import { HomeRoutePage } from "@/components/portfolio/RoutePages";
import { buildAbsoluteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Adam Ghazy - Portfolio",
  description:
    "Personal portfolio of Adam Ghazy Al Falah, a Mobile, Frontend & Backend Developer building practical web and mobile applications with Flutter, Next.js, and Laravel.",
  alternates: {
    canonical: buildAbsoluteUrl("/"),
  },
  openGraph: {
    type: "website",
    url: buildAbsoluteUrl("/"),
    title: "Adam Ghazy - Portfolio",
    description:
      "Personal portfolio of Adam Ghazy Al Falah, a Mobile, Frontend & Backend Developer building practical web and mobile applications with Flutter, Next.js, and Laravel.",
  },
};

export default function HomePage() {
  return <HomeRoutePage />;
}
