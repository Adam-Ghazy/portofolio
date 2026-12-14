"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  FAQ_ITEMS,
  JOURNAL_ARTICLES,
  type SnaplinePage,
} from "./data";
import type {
  PortfolioExperience,
  PortfolioProfile,
  PortfolioToolkitItem,
} from "./usePortfolioData";
import {
  FaqAccordion,
  RadialButton,
  Reveal,
  SmartGuides,
  StatusPill,
} from "./Primitives";
import { JournalVisual } from "./Visuals";

/* ==========================================================================
   Helper: Live Indonesia Western Time (WIB — Asia/Jakarta)
   ========================================================================== */
export function useWibTime() {
  const [time, setTime] = useState("12:00");
  useEffect(() => {
    const format = () => {
      try {
        const s = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Jakarta",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(new Date());
        setTime(s);
      } catch {
        setTime("12:00");
      }
    };
    format();
    const id = window.setInterval(format, 15000);
    return () => window.clearInterval(id);
  }, []);
  return time;
}

/* ==========================================================================
   1. About Page (/about)
   ========================================================================== */
export function AboutView({
  profile,
  experiences,
  toolkit,
  onNavigate,
}: {
  profile: PortfolioProfile;
  experiences: PortfolioExperience[];
  toolkit: PortfolioToolkitItem[];
  onNavigate: (p: SnaplinePage) => void;
}) {
  return (
    <div className="snapline-container pt-8 pb-24 lg:pt-12 lg:pb-32">
      {/* Split Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 lg:items-center">
        <div className="lg:col-span-7">
          <Reveal>
            <h1 className="text-[52px] sm:text-[84px] xl:text-[112px] font-semibold leading-[0.98] tracking-[-0.06em] text-[#0a0a0a]">
              <SmartGuides wideHorizontal>About me</SmartGuides>
            </h1>
            <p className="mt-8 text-[22px] sm:text-[28px] font-medium leading-[1.32] tracking-[-0.03em]">
              <span className="text-[#0a0a0a]">{profile.aboutBioPrimary} </span>
              <span className="text-[#8a8a8a]">{profile.aboutBioSecondary}</span>
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <RadialButton variant="solid" onClick={() => onNavigate("contact")}>
                Work with me
              </RadialButton>
              <RadialButton variant="outline" onClick={() => onNavigate("work")}>
                Inspect projects
              </RadialButton>
            </div>
          </Reveal>
        </div>

        {/* Interactive 3-Card Dev / Photo Fan */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="snp-fan-wrap relative h-[410px] w-full max-w-[360px] flex items-center justify-center cursor-pointer">
            {/* Left Card */}
            <div
              className="snp-fan-card snp-fan-left absolute h-[320px] w-[240px] rounded-[24px] border-[5px] border-white bg-[#13151b] overflow-hidden"
              style={{ transform: "translate(-18px, 10px) rotate(-5deg)" }}
            >
              <div className="h-full w-full p-5 flex flex-col justify-between">
                <span className="text-[11px] font-medium text-[#d6ff3f]">Flutter &amp; Next.js</span>
                <p className="text-[14px] font-medium leading-[1.45] text-white/85">
                  Clean architecture, fast interfaces, and reliable APIs.
                </p>
              </div>
            </div>

            {/* Right Card */}
            <div
              className="snp-fan-card snp-fan-right absolute h-[320px] w-[240px] rounded-[24px] border-[5px] border-white bg-[#d8e1d5] overflow-hidden"
              style={{ transform: "translate(20px, 12px) rotate(6deg)" }}
            >
              <div
                className="h-full w-full p-5 flex flex-col justify-between"
                style={{
                  background: "linear-gradient(150deg, #e7ede4 0%, #aebca8 100%)",
                }}
              >
                <span className="text-[11px] font-medium text-[#0a0a0a]/65">Madiun, Surabaya</span>
                <p className="text-[14px] font-medium text-[#0a0a0a]">
                  PENS Software Engineering alumnus shipping real-world mobile &amp; web systems.
                </p>
              </div>
            </div>

            {/* Center Portrait Card */}
            <div
              data-snp-select="# Photo Fan / Portrait"
              className="snp-fan-card snp-fan-center relative z-10 h-[340px] w-[256px] rounded-[24px] border-[6px] border-white bg-white overflow-hidden"
              style={{ transform: "rotate(2deg)" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={profile.photoUrl}
                alt={profile.fullName}
                className="h-full w-full object-cover object-top"
              />
            </div>

            <div className="absolute -bottom-2 z-20 shadow-lg rounded-full">
              <StatusPill text="Open to remote & Indonesia roles" />
            </div>
          </div>
        </div>
      </div>

      {/* 4-Metric Engineering Strip */}
      <Reveal>
        <div className="mt-24 grid grid-cols-2 lg:grid-cols-4 gap-6 border-y border-[#0a0a0a]/10 py-10">
          {[
            { num: "1+", label: "Year production engineering" },
            { num: "15+", label: "Shipped apps, portals & APIs" },
            { num: "99.9%", label: "Target production uptime" },
            { num: "4", label: "Core stacks (Mobile → API)" },
          ].map((m) => (
            <div key={m.label}>
              <p className="snp-tabular text-[44px] sm:text-[54px] font-semibold leading-none tracking-[-0.05em] text-[#0a0a0a]">
                {m.num}
              </p>
              <p className="mt-2.5 text-[14px] text-[#605f5f]">{m.label}</p>
            </div>
          ))}
        </div>
      </Reveal>

      {/* Experience & Education Timeline */}
      <section className="mt-24">
        <Reveal>
          <div className="flex items-baseline justify-between mb-10">
            <h2 className="text-[36px] sm:text-[48px] font-semibold tracking-[-0.045em] text-[#0a0a0a]">
              Experience &amp; Background
            </h2>
            <span className="font-mono text-[12px] text-[#8a8a8a]">2021 - NOW</span>
          </div>
        </Reveal>

        <div className="divide-y divide-[#0a0a0a]/10 border-y border-[#0a0a0a]/10">
          {experiences.map((item, idx) => (
            <Reveal key={`${item.company}-${item.role}-${idx}`} delay={idx * 60}>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 py-7 items-baseline">
                <span className="md:col-span-3 font-mono text-[12px] text-[#8a8a8a]">
                  {item.period}
                </span>
                <div className="md:col-span-4">
                  <p className="text-[18px] font-semibold tracking-[-0.02em] text-[#0a0a0a]">
                    {item.role}
                  </p>
                  <p className="text-[14px] text-[#605f5f]">{item.company}</p>
                </div>
                <p className="md:col-span-5 text-[14px] leading-[1.6] text-[#605f5f]">
                  {item.detail}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Tech Stack Matrix */}
      <section className="mt-24">
        <Reveal>
          <h2 className="text-[36px] sm:text-[48px] font-semibold tracking-[-0.045em] text-[#0a0a0a] mb-10">
            Tech stack &amp; tools
          </h2>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {toolkit.map((tool, idx) => (
            <Reveal key={tool.name} delay={idx * 50}>
              <div
                data-snp-select={`# Stack / ${tool.name}`}
                className="rounded-[18px] bg-white p-6 border border-[#0a0a0a]/8"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-[#0a0a0a] text-[14px] font-semibold text-[#d6ff3f]">
                  {tool.badge}
                </div>
                <h3 className="mt-5 text-[18px] font-semibold tracking-[-0.025em] text-[#0a0a0a]">
                  {tool.name}
                </h3>
                <p className="mt-2 text-[14px] leading-[1.55] text-[#605f5f]">{tool.note}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Developer FAQ */}
      <section className="mt-28">
        <Reveal>
          <h2 className="text-center text-[36px] sm:text-[48px] font-semibold tracking-[-0.045em] text-[#0a0a0a] mb-12">
            Frequently asked
          </h2>
        </Reveal>
        <FaqAccordion items={FAQ_ITEMS} />
      </section>
    </div>
  );
}

/* ==========================================================================
   2. Engineering Notes / Dev Journal (/journal)
   ========================================================================== */
export function JournalView() {
  const [filter, setFilter] = useState<string>("All");
  const featured = JOURNAL_ARTICLES[0];
  const restArticles = JOURNAL_ARTICLES.slice(1);

  const categories = useMemo(() => {
    const map: Record<string, number> = { All: restArticles.length };
    for (const a of restArticles) {
      map[a.category] = (map[a.category] || 0) + 1;
    }
    return ["All", "Mobile", "Frontend", "Backend", "DevOps"].map((name) => ({
      name,
      count: map[name] || 0,
    }));
  }, [restArticles]);

  const filtered =
    filter === "All" ? restArticles : restArticles.filter((a) => a.category === filter);

  return (
    <section className="snapline-container pt-8 pb-24 lg:pt-12 lg:pb-32">
      <Reveal>
        <h1 className="text-[52px] sm:text-[84px] xl:text-[112px] font-semibold leading-[0.98] tracking-[-0.06em] text-[#0a0a0a]">
          <SmartGuides>
            Dev Notes
            <sup className="ml-2 align-top text-[22px] sm:text-[30px] font-medium tracking-normal text-[#8a8a8a] snp-tabular">
              0{JOURNAL_ARTICLES.length}
            </sup>
          </SmartGuides>
        </h1>
        <p className="mt-6 max-w-[540px] text-[16px] leading-[1.58] text-[#605f5f]">
          Practical write-ups on Flutter offline sync, Next.js rendering performance, Laravel API
          architecture, and frontend motion craft.
        </p>
      </Reveal>

      {/* Featured Engineering Note */}
      <Reveal>
        <article
          data-snp-select="# Featured Note"
          className="snp-featured-journal relative mt-12 h-[380px] sm:h-[460px] w-full cursor-pointer overflow-hidden rounded-[22px]"
        >
          <div className="snp-featured-journal-img h-full w-full">
            <JournalVisual theme={featured.visualTheme} />
          </div>
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.82) 76%)",
            }}
          />
          <div className="absolute inset-x-0 bottom-0 p-7 sm:p-12 text-white">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-[#d6ff3f] px-3 py-1 font-mono text-[11px] font-semibold text-[#0a0a0a]">
                Latest, {featured.category}
              </span>
              <span className="font-mono text-[12px] text-white/70">
                {featured.date}, {featured.readTime}
              </span>
            </div>
            <h2 className="snp-featured-journal-title mt-4 max-w-[780px] text-[30px] sm:text-[46px] font-semibold leading-[1.08] tracking-[-0.04em]">
              {featured.title}
            </h2>
            <p className="mt-3 max-w-[600px] text-[15px] leading-[1.55] text-white/75">
              {featured.excerpt}
            </p>
          </div>
        </article>
      </Reveal>

      {/* Filter Chips */}
      <div className="mt-12 flex flex-wrap items-center gap-2 pb-8 border-b border-[#0a0a0a]/10">
        {categories.map((cat) => {
          const active = filter === cat.name;
          return (
            <button
              key={cat.name}
              type="button"
              onClick={() => setFilter(cat.name)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-medium transition-colors duration-300"
              style={{
                backgroundColor: active ? "#0a0a0a" : "#ffffff",
                color: active ? "#ffffff" : "#0a0a0a",
                border: active ? "1px solid #0a0a0a" : "1px solid rgba(10,10,10,0.1)",
              }}
            >
              <span>{cat.name}</span>
              <span className="snp-tabular opacity-50">{cat.count}</span>
            </button>
          );
        })}
      </div>

      {/* Notes Grid */}
      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filtered.map((article, idx) => (
          <Reveal key={article.id} delay={idx * 60}>
            <article className="group cursor-pointer">
              <div
                data-snp-select={`# Note / ${article.category}`}
                className="aspect-[4/3] w-full overflow-hidden rounded-[14px]"
              >
                <div
                  className="h-full w-full transition-transform duration-700 group-hover:scale-[1.04]"
                  style={{ transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)" }}
                >
                  <JournalVisual theme={article.visualTheme} />
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2.5 text-[12px] text-[#8a8a8a]">
                <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#0a0a0a] border border-[#0a0a0a]/10">
                  {article.category}
                </span>
                <span>{article.date}</span>
                <span>{article.readTime}</span>
              </div>
              <h3 className="mt-3 text-[20px] font-semibold leading-[1.25] tracking-[-0.03em] text-[#0a0a0a] group-hover:underline underline-offset-4">
                {article.title}
              </h3>
              <p className="mt-2 text-[14px] leading-[1.55] text-[#605f5f]">{article.excerpt}</p>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ==========================================================================
   3. Contact Page (/contact)
   ========================================================================== */
export function ContactView({ profile }: { profile: PortfolioProfile }) {
  const wibTime = useWibTime();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [projectType, setProjectType] = useState("Mobile App (Flutter)");
  const [engagement, setEngagement] = useState("Fixed Sprint");
  const [timeline, setTimeline] = useState("Immediately");
  const [notes, setNotes] = useState("");
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setErrorMsg(null);
    const subject = `${projectType} (${engagement}, ${timeline})`;
    const message = [company ? `Company: ${company}` : "", notes].filter(Boolean).join("\n\n");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject,
          message: message || subject,
        }),
      });
      if (res.ok) {
        setSubmitted(true);
        setName("");
        setEmail("");
        setCompany("");
        setNotes("");
      } else {
        const data = await res.json().catch(() => ({}));
        setErrorMsg((data as { error?: string }).error || "Could not send message right now.");
      }
    } catch {
      setErrorMsg("Network error. Please try emailing directly.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="snapline-container pt-8 pb-24 lg:pt-12 lg:pb-32">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 items-start">
        {/* Left Column */}
        <div className="lg:col-span-6">
          <Reveal>
            <h1 className="text-[52px] sm:text-[80px] xl:text-[104px] font-semibold leading-[0.98] tracking-[-0.06em] text-[#0a0a0a]">
              <SmartGuides wideHorizontal>Get in touch</SmartGuides>
            </h1>
            <p className="mt-7 max-w-[460px] text-[16px] leading-[1.6] text-[#605f5f]">
              Need a developer to ship a Flutter app, Next.js product, or Laravel API, or hiring
              for your engineering team? Drop a short brief and I&apos;ll reply within 24 hours.
            </p>

            <a
              href={`mailto:${profile.email}`}
              className="mt-8 inline-block text-[24px] sm:text-[32px] font-semibold tracking-[-0.035em] text-[#0a0a0a] underline decoration-[#0a0a0a]/25 underline-offset-8 hover:decoration-[#0a0a0a] transition-colors"
            >
              {profile.email}
            </a>

            <div className="mt-12 divide-y divide-[#0a0a0a]/10 border-y border-[#0a0a0a]/10 max-w-[480px]">
              {[
                { label: "BASED IN", value: profile.location },
                { label: "LOCAL TIME", value: `${wibTime} WIB` },
                { label: "AVAILABILITY", value: "Open for projects & full-time" },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between py-4 text-[14px]"
                >
                  <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#8a8a8a]">
                    {row.label}
                  </span>
                  <span className="snp-tabular font-medium text-[#0a0a0a]">{row.value}</span>
                </div>
              ))}
            </div>
          </Reveal>
        </div>

        {/* Right Column: Dark Contact Form Card */}
        <div className="lg:col-span-6">
          <Reveal delay={80}>
            <div className="rounded-[24px] bg-[#0a0a0a] p-7 sm:p-10 text-[#f4f4f4]">
              {submitted ? (
                <div className="py-16 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#d6ff3f] text-[22px] font-bold text-[#0a0a0a]">
                    ✓
                  </div>
                  <h2 className="mt-6 text-[28px] font-semibold tracking-[-0.03em]">
                    Message received
                  </h2>
                  <p className="mx-auto mt-3 max-w-[360px] text-[15px] text-[#9a9a9a]">
                    Thanks for reaching out. Your note has been saved and I will get back to you
                    shortly.
                  </p>
                  <div className="mt-8">
                    <RadialButton variant="lime" onClick={() => setSubmitted(false)}>
                      Send another message
                    </RadialButton>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[12px] font-medium text-[#9a9a9a] mb-2">
                        Name
                      </label>
                      <input
                        required
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Budi Santoso"
                        className="w-full rounded-[12px] bg-[#161616] px-4 py-3 text-[14px] text-[#f4f4f4] placeholder:text-[#666] border border-white/15 focus:border-[#d6ff3f] focus:outline-none transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-medium text-[#9a9a9a] mb-2">
                        Email
                      </label>
                      <input
                        required
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="budi@startup.id"
                        className="w-full rounded-[12px] bg-[#161616] px-4 py-3 text-[14px] text-[#f4f4f4] placeholder:text-[#666] border border-white/15 focus:border-[#d6ff3f] focus:outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12px] font-medium text-[#9a9a9a] mb-2">
                      Company or website
                    </label>
                    <input
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="https://company.com"
                      className="w-full rounded-[12px] bg-[#161616] px-4 py-3 text-[14px] text-[#f4f4f4] placeholder:text-[#666] border border-white/15 focus:border-[#d6ff3f] focus:outline-none transition-colors"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[12px] font-medium text-[#9a9a9a] mb-2">
                        Project type
                      </label>
                      <select
                        value={projectType}
                        onChange={(e) => setProjectType(e.target.value)}
                        className="w-full rounded-[12px] bg-[#161616] px-3.5 py-3 text-[14px] text-[#f4f4f4] border border-white/15 focus:border-[#d6ff3f] focus:outline-none"
                      >
                        <option>Mobile App (Flutter)</option>
                        <option>Full-Stack Web</option>
                        <option>Backend / REST API</option>
                        <option>Full-Time Role</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[12px] font-medium text-[#9a9a9a] mb-2">
                        Engagement
                      </label>
                      <select
                        value={engagement}
                        onChange={(e) => setEngagement(e.target.value)}
                        className="w-full rounded-[12px] bg-[#161616] px-3.5 py-3 text-[14px] text-[#f4f4f4] border border-white/15 focus:border-[#d6ff3f] focus:outline-none"
                      >
                        <option>Fixed Sprint</option>
                        <option>Monthly Contract</option>
                        <option>Full-Time</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[12px] font-medium text-[#9a9a9a] mb-2">
                        Timeline
                      </label>
                      <select
                        value={timeline}
                        onChange={(e) => setTimeline(e.target.value)}
                        className="w-full rounded-[12px] bg-[#161616] px-3.5 py-3 text-[14px] text-[#f4f4f4] border border-white/15 focus:border-[#d6ff3f] focus:outline-none"
                      >
                        <option>Immediately</option>
                        <option>Next month</option>
                        <option>Flexible</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12px] font-medium text-[#9a9a9a] mb-2">
                      Project notes
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Stack requirements, goals, or role details..."
                      className="w-full resize-none rounded-[12px] bg-[#161616] px-4 py-3 text-[14px] text-[#f4f4f4] placeholder:text-[#666] border border-white/15 focus:border-[#d6ff3f] focus:outline-none transition-colors"
                    />
                  </div>

                  {errorMsg && (
                    <p className="text-[13px] text-[#ff6b81]">{errorMsg}</p>
                  )}

                  <RadialButton
                    type="submit"
                    variant="lime"
                    disabled={sending}
                    className="w-full py-4 text-[15px] font-semibold"
                  >
                    {sending ? "Sending..." : "Send enquiry"}
                  </RadialButton>
                </form>
              )}
            </div>
          </Reveal>
        </div>
      </div>

      {/* FAQ */}
      <section className="mt-28">
        <Reveal>
          <h2 className="text-center text-[36px] sm:text-[48px] font-semibold tracking-[-0.045em] text-[#0a0a0a] mb-12">
            Before you write
          </h2>
        </Reveal>
        <FaqAccordion items={FAQ_ITEMS} />
      </section>
    </div>
  );
}

/* ==========================================================================
   4. Interactive Draggable Dev-Card Pile 404 Page (/404)
   ========================================================================== */
interface PileCardState {
  id: string;
  layerName: string;
  tag: string;
  title: string;
  caption: string;
  bg: string;
  x: number;
  y: number;
  rot: number;
  z: number;
  dragging: boolean;
}

const INITIAL_PILE: PileCardState[] = [
  {
    id: "c1",
    layerName: "# Layer 01",
    tag: "FLUTTER",
    title: "PulsePay",
    caption: "Offline POS",
    bg: "linear-gradient(155deg, #161c24 0%, #2b3c54 60%, #10141a 100%)",
    x: -90,
    y: 10,
    rot: -14,
    z: 1,
    dragging: false,
  },
  {
    id: "c2",
    layerName: "# Layer 02",
    tag: "NEXT.JS",
    title: "TrackFlow",
    caption: "Live Ops",
    bg: "linear-gradient(155deg, #1f241c 0%, #3a4a33 55%, #161914 100%)",
    x: 0,
    y: -8,
    rot: 4,
    z: 2,
    dragging: false,
  },
  {
    id: "c3",
    layerName: "# Layer 03",
    tag: "LARAVEL",
    title: "Gatekeeper",
    caption: "REST API",
    bg: "linear-gradient(155deg, #2b1d36 0%, #59337a 55%, #1a1122 100%)",
    x: 92,
    y: 10,
    rot: 15,
    z: 3,
    dragging: false,
  },
];

export function NotFound404View({ onNavigate }: { onNavigate: (p: SnaplinePage) => void }) {
  const [cards, setCards] = useState<PileCardState[]>(INITIAL_PILE);
  const topZRef = useRef(5);
  const dragMeta = useRef<{
    id: string;
    lastClientX: number;
    lastClientY: number;
  } | null>(null);

  const onPointerDown = (id: string) => (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    topZRef.current += 1;
    const nextZ = topZRef.current;
    dragMeta.current = { id, lastClientX: e.clientX, lastClientY: e.clientY };

    setCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, z: nextZ, dragging: true } : c))
    );
  };

  const onPointerMove = (id: string) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragMeta.current || dragMeta.current.id !== id) return;
    const dx = e.clientX - dragMeta.current.lastClientX;
    const dy = e.clientY - dragMeta.current.lastClientY;
    dragMeta.current.lastClientX = e.clientX;
    dragMeta.current.lastClientY = e.clientY;

    setCards((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const nextRot = Math.max(-25, Math.min(25, c.rot * 0.85 + dx * 0.6));
        return {
          ...c,
          x: c.x + dx,
          y: c.y + dy,
          rot: nextRot,
        };
      })
    );
  };

  const onPointerUp = (id: string) => () => {
    if (!dragMeta.current || dragMeta.current.id !== id) return;
    dragMeta.current = null;
    setCards((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              dragging: false,
              rot: Math.max(-16, Math.min(16, c.rot)),
            }
          : c
      )
    );
  };

  return (
    <section className="snapline-container flex min-h-[78vh] flex-col items-center justify-center py-16 text-center">
      {/* Draggable Dev Snapshot Pile */}
      <div className="relative mb-2 h-[175px] w-full max-w-[360px] flex items-center justify-center">
        {cards.map((card) => (
          <div
            key={card.id}
            data-snp-select={card.layerName}
            onPointerDown={onPointerDown(card.id)}
            onPointerMove={onPointerMove(card.id)}
            onPointerUp={onPointerUp(card.id)}
            onPointerCancel={onPointerUp(card.id)}
            style={{
              zIndex: card.z,
              touchAction: "none",
              cursor: card.dragging ? "grabbing" : "grab",
              transform: `translate3d(${card.x}px, ${card.y}px, 0) rotate(${card.rot}deg) scale(${card.dragging ? 1.07 : 1})`,
              transition: card.dragging
                ? "box-shadow 0.2s ease"
                : "transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s ease",
              boxShadow: card.dragging
                ? "0 34px 60px -18px rgba(0,0,0,0.52)"
                : "0 24px 44px -20px rgba(0,0,0,0.45)",
            }}
            className="absolute h-[164px] w-[132px] select-none rounded-[12px] border-[4px] border-white overflow-hidden"
          >
            <div
              className="flex h-full w-full flex-col justify-between p-3 text-left"
              style={{ background: card.bg }}
            >
              <span className="inline-block w-fit rounded bg-[#d6ff3f] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#0a0a0a]">
                {card.tag}
              </span>
              <div>
                <p className="font-mono text-[13px] font-semibold text-white">{card.title}</p>
                <p className="font-mono text-[10px] text-white/70">{card.caption}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Giant 404 on Smart Guides */}
      <div className="relative w-full max-w-[960px] flex justify-center">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-4 sm:left-12 top-0 bottom-0 w-px bg-[#ff3b5c]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-3 h-px bg-[#ff3b5c]"
        />
        <h1 className="select-none text-[130px] sm:text-[210px] lg:text-[250px] font-semibold leading-[0.88] tracking-[-0.06em] text-[#0a0a0a] snp-tabular">
          404
        </h1>
      </div>

      <p className="mt-7 max-w-[460px] text-[15px] leading-[1.6] text-[#605f5f]">
        This page wandered off. Shuffle the cards while you&apos;re here, then let&apos;s get you
        back to something worth exploring.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <RadialButton variant="solid" onClick={() => onNavigate("home")}>
          Back home
        </RadialButton>
        <RadialButton variant="outline" onClick={() => onNavigate("work")}>
          See the work
        </RadialButton>
        <RadialButton variant="outline" onClick={() => setCards(INITIAL_PILE)}>
          Reset cards
        </RadialButton>
      </div>
    </section>
  );
}
