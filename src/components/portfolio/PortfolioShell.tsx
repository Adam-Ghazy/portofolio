"use client";

import React, { useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { PortfolioPage } from "./data";
import { getPageHref, pathnameToPortfolioPage } from "./routes";
import {
  FigmaSelectionOverlay,
  FloatingTopHeader,
  RadialLink,
  SmartGuides,
} from "./Primitives";
import { useWibTime } from "./SecondaryViews";
import { usePortfolioContext } from "./PortfolioDataProvider";

export function PortfolioShell({
  children,
  hideFooter = false,
}: {
  children: React.ReactNode;
  hideFooter?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, sectionCopy } = usePortfolioContext();
  const wibTime = useWibTime();

  const activePage = pathnameToPortfolioPage(pathname || "/");

  const navigate = useCallback(
    (next: PortfolioPage) => {
      router.push(getPageHref(next));
    },
    [router]
  );

  // Avoid repeating the availability sentence verbatim when it duplicates Contact availability
  const footerSummary =
    sectionCopy.footerSubtitle &&
    sectionCopy.footerSubtitle.toLowerCase() !== sectionCopy.contactAvailability.toLowerCase()
      ? sectionCopy.footerSubtitle
      : "";

  return (
    <div className="portfolio-root">
      {/* Skip to main content link for keyboard and screen-reader users */}
      <a href="#main-content" className="pf-skip-link">
        Skip to main content
      </a>

      {/* Global Live Selection Box (disabled automatically under prefers-reduced-motion) */}
      <FigmaSelectionOverlay />

      {/* Top Floating Pill Header */}
      <FloatingTopHeader
        activePage={activePage}
        onNavigate={navigate}
        brandName={profile.brandName}
      />

      {/* Main Dynamic Route Content */}
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>

      {/* Global Dark Rounded CTA + Footer Island */}
      {!hideFooter && (
        <footer className="w-full px-3 sm:px-4 pb-4 pt-6 lg:pt-8">
          <div className="overflow-hidden rounded-[24px] bg-[#0a0a0a] pt-14 pb-6 sm:pt-20 text-[#f4f4f4]">
            <div className="mx-auto max-w-[1680px] px-6 sm:px-12 lg:px-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                {/* Left CTA: one primary CTA and one email link */}
                <div className="lg:col-span-7">
                  <h2 className="text-[42px] sm:text-[62px] xl:text-[74px] font-semibold leading-[1] tracking-[-0.055em] sm:whitespace-nowrap">
                    <SmartGuides wideHorizontal>{sectionCopy.footerTitle}</SmartGuides>
                  </h2>
                  {footerSummary && (
                    <p className="mt-6 max-w-[460px] text-[15px] leading-[1.6] text-[#b3b3b3]">
                      {footerSummary}
                    </p>
                  )}
                  <div className="mt-8 flex flex-wrap gap-3">
                    <RadialLink variant="lime" href="/contact">
                      Get in touch
                    </RadialLink>
                    {profile.email && (
                      <RadialLink variant="dark-outline" href={`mailto:${profile.email}`}>
                        {profile.email}
                      </RadialLink>
                    )}
                  </div>
                </div>

                {/* Right 3 Navigation Columns (no duplicate email link) */}
                <div className="lg:col-span-5 grid grid-cols-3 gap-6 text-[14px]">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#a3a3a3]">
                      Pages
                    </p>
                    <ul className="mt-4 space-y-2.5">
                      {(
                        [
                          ["Home", "/"],
                          ["Projects", "/projects"],
                          ["About", "/about"],
                          ["Notes", "/notes"],
                        ] as const
                      ).map(([label, href]) => (
                        <li key={label}>
                          <Link
                            href={href}
                            className="text-[#e0e0e0] hover:text-[#d6ff3f] transition-colors"
                          >
                            {label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#a3a3a3]">
                      Explore
                    </p>
                    <ul className="mt-4 space-y-2.5">
                      <li>
                        <Link
                          href="/about#experience"
                          className="text-[#e0e0e0] hover:text-[#d6ff3f] transition-colors"
                        >
                          Experience
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="/about#skills"
                          className="text-[#e0e0e0] hover:text-[#d6ff3f] transition-colors"
                        >
                          Tech Stack
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="/contact"
                          className="text-[#e0e0e0] hover:text-[#d6ff3f] transition-colors"
                        >
                          Contact
                        </Link>
                      </li>
                    </ul>
                  </div>

                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#a3a3a3]">
                      Social
                    </p>
                    <ul className="mt-4 space-y-2.5 text-[#e0e0e0]">
                      {profile.github && (
                        <li>
                          <a
                            href={profile.github}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-[#d6ff3f] transition-colors"
                          >
                            GitHub
                          </a>
                        </li>
                      )}
                      {profile.linkedin && (
                        <li>
                          <a
                            href={profile.linkedin}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-[#d6ff3f] transition-colors"
                          >
                            LinkedIn
                          </a>
                        </li>
                      )}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Utility Row */}
              <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-[12px] text-[#a3a3a3]">
                <span>© 2026 {profile.fullName}</span>
                {profile.location && (
                  <span className="pf-tabular">
                    {wibTime} in {profile.location.split(",")[0]}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                  className="cursor-pointer text-[#e0e0e0] hover:text-[#d6ff3f] transition-colors"
                >
                  Back to top ↑
                </button>
              </div>
            </div>

            {/* Edge-to-edge Charcoal Watermark */}
            <div className="mt-6 select-none overflow-hidden px-4 text-center" aria-hidden="true">
              <p className="text-[15.5vw] xl:text-[220px] font-semibold leading-[0.82] tracking-[-0.06em] text-[#1c1c1c]">
                {profile.fullName.split(" ").slice(0, 2).join(" ")}
              </p>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
