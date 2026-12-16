"use client";

import React, { useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { PortfolioPage } from "./data";
import { getPageHref, pathnameToPortfolioPage } from "./routes";
import {
  FigmaSelectionOverlay,
  FloatingTopHeader,
  RadialButton,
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

  return (
    <div className="portfolio-root">
      {/* Global Live Selection Box */}
      <FigmaSelectionOverlay />

      {/* Top Floating Pill Header */}
      <FloatingTopHeader
        activePage={activePage}
        onNavigate={navigate}
        brandName={profile.brandName}
      />

      {/* Main Dynamic Route Content */}
      <main>{children}</main>

      {/* Global Dark Rounded CTA + Footer Island */}
      {!hideFooter && (
        <footer className="w-full px-3 sm:px-4 pb-4 pt-6 lg:pt-8">
          <div className="overflow-hidden rounded-[24px] bg-[#0a0a0a] pt-14 pb-6 sm:pt-20 text-[#f4f4f4]">
            <div className="mx-auto max-w-[1680px] px-6 sm:px-12 lg:px-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                {/* Left CTA */}
                <div className="lg:col-span-7">
                  <h2 className="text-[42px] sm:text-[62px] xl:text-[74px] font-semibold leading-[1] tracking-[-0.055em] sm:whitespace-nowrap">
                    <SmartGuides wideHorizontal>{sectionCopy.footerTitle}</SmartGuides>
                  </h2>
                  <p className="mt-6 max-w-[460px] text-[15px] leading-[1.6] text-[#9a9a9a]">
                    {sectionCopy.footerSubtitle}
                  </p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <RadialButton variant="lime" onClick={() => navigate("contact")}>
                      Get in touch
                    </RadialButton>
                    <RadialButton
                      variant="dark-outline"
                      onClick={() => {
                        window.location.href = `mailto:${profile.email}`;
                      }}
                    >
                      {profile.email}
                    </RadialButton>
                  </div>
                </div>

                {/* Right 3 Navigation Columns */}
                <div className="lg:col-span-5 grid grid-cols-3 gap-6 text-[14px]">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#6e6e6e]">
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
                            className="text-[#d8d8d8] hover:text-[#d6ff3f] transition-colors"
                          >
                            {label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#6e6e6e]">
                      Explore
                    </p>
                    <ul className="mt-4 space-y-2.5">
                      <li>
                        <Link
                          href="/about#experience"
                          className="text-[#d8d8d8] hover:text-[#d6ff3f] transition-colors"
                        >
                          Experience
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="/about#skills"
                          className="text-[#d8d8d8] hover:text-[#d6ff3f] transition-colors"
                        >
                          Tech Stack
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="/contact"
                          className="text-[#d8d8d8] hover:text-[#d6ff3f] transition-colors"
                        >
                          Contact
                        </Link>
                      </li>
                    </ul>
                  </div>

                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#6e6e6e]">
                      Social
                    </p>
                    <ul className="mt-4 space-y-2.5 text-[#d8d8d8]">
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
                      <li>
                        <a
                          href={`mailto:${profile.email}`}
                          className="hover:text-[#d6ff3f] transition-colors"
                        >
                          Email
                        </a>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Utility Row */}
              <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-[12px] text-[#8a8a8a]">
                <span>© 2026 {profile.fullName}</span>
                <span className="pf-tabular">
                  {wibTime} in {profile.location.split(",")[0]}
                </span>
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                  className="cursor-pointer text-[#d8d8d8] hover:text-[#d6ff3f] transition-colors"
                >
                  Back to top ↑
                </button>
              </div>
            </div>

            {/* Edge-to-edge Charcoal Watermark */}
            <div className="mt-6 select-none overflow-hidden px-4 text-center">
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
