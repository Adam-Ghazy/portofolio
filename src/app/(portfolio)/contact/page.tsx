import type { Metadata } from "next";
import { ContactRoutePage } from "@/components/portfolio/RoutePages";
import { buildAbsoluteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact - Adam Ghazy",
  description:
    "Get in touch with Adam Ghazy Al Falah for full-time software roles or project collaborations.",
  alternates: {
    canonical: buildAbsoluteUrl("/contact"),
  },
  openGraph: {
    type: "website",
    url: buildAbsoluteUrl("/contact"),
    title: "Contact - Adam Ghazy",
    description:
      "Get in touch with Adam Ghazy Al Falah for full-time software roles or project collaborations.",
  },
};

export default function ContactPage() {
  return <ContactRoutePage />;
}
