import { PortfolioDataProvider } from "@/components/portfolio/PortfolioDataProvider";
import { PortfolioShell } from "@/components/portfolio/PortfolioShell";
import { NotFoundRoutePage } from "@/components/portfolio/RoutePages";

export default function NotFound() {
  return (
    <PortfolioDataProvider>
      <PortfolioShell hideFooter>
        <NotFoundRoutePage />
      </PortfolioShell>
    </PortfolioDataProvider>
  );
}
