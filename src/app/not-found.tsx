import { PortfolioDataProvider } from "@/components/portfolio/PortfolioDataProvider";
import { PortfolioShell } from "@/components/portfolio/PortfolioShell";
import { NotFoundRoutePage } from "@/components/portfolio/RoutePages";
import { getPublicPortfolioData } from "@/lib/portfolio-server";

export const dynamic = "force-dynamic";

export default function NotFound() {
  const initialData = getPublicPortfolioData();
  return (
    <PortfolioDataProvider initialData={initialData}>
      <PortfolioShell hideFooter>
        <NotFoundRoutePage />
      </PortfolioShell>
    </PortfolioDataProvider>
  );
}
