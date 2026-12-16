import React from "react";
import { PortfolioDataProvider } from "@/components/portfolio/PortfolioDataProvider";
import { PortfolioShell } from "@/components/portfolio/PortfolioShell";

export default function PortfolioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PortfolioDataProvider>
      <PortfolioShell>{children}</PortfolioShell>
    </PortfolioDataProvider>
  );
}
