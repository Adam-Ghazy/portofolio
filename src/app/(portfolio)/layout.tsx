import React from "react";
import { PortfolioDataProvider } from "@/components/portfolio/PortfolioDataProvider";
import { PortfolioShell } from "@/components/portfolio/PortfolioShell";
import { getPublicPortfolioData } from "@/lib/portfolio-server";

export const dynamic = "force-dynamic";

export default function PortfolioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const initialData = getPublicPortfolioData();
  return (
    <PortfolioDataProvider initialData={initialData}>
      <PortfolioShell>{children}</PortfolioShell>
    </PortfolioDataProvider>
  );
}
