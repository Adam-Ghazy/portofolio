import type { Metadata } from "next";
import { ContactRoutePage } from "@/components/portfolio/RoutePages";

export const metadata: Metadata = {
  title: "Contact - Adam Ghazy",
  description:
    "Get in touch with Adam Ghazy Al Falah for full-time software roles or project collaborations.",
};

export default function ContactPage() {
  return <ContactRoutePage />;
}
