"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type {
  FaqItem,
  JournalArticle,
  ProjectItem,
  SnaplinePage,
} from "./data";
import type {
  PortfolioExperience,
  PortfolioProfile,
  PortfolioStat,
  PortfolioToolkitItem,
  SectionCopy,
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
   Helper: Live Indonesia Western Time (WIB, Asia/Jakarta)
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

function computeTimelineSpan(experiences: PortfolioExperience[]): string | null {
  if (experiences.length === 0) return null;
  const years: number[] = [];
  let hasNow = false;

  for (const exp of experiences) {
    const p = exp.period || "";
    if (/\b(now|present|current)\b/i.test(p)) {
      hasNow = true;
    }
    const matches = p.match(/\b(19|20)\d{2}\b/g);
    if (matches) {
      for (const y of matches) {
        years.push(Number(y));
      }
    }
  }

  if (years.length === 0) return null;
  const earliest = Math.min(...years);
  const latest = Math.max(...years);
  if (hasNow) return `${earliest} - NOW`;
  if (earliest === latest) return `${earliest}`;
  return `${earliest} - ${latest}`;
}

/* ==========================================================================
   1. About Page (/about)
   ========================================================================== */
export function AboutView({
  profile,
  sectionCopy,
  experiences,
  stats,
  toolkit,
  coreStack,
  faqs,
  onNavigate,
}: {
  profile: PortfolioProfile;
  sectionCopy: SectionCopy;
  experiences: PortfolioExperience[];
  stats: PortfolioStat[];
  toolkit: PortfolioToolkitItem[];
  coreStack: string[];
  faqs: FaqItem[];
  onNavigate: (p: SnaplinePage) => void;
}) {
  const timelineSpan = useMemo(() => computeTimelineSpan(experiences), [experiences]);
  const fanStackLabel = coreStack.slice(0, 2).join(" & ") || "Full-Stack";

  return (
    <div className="snapline-container pt-8 pb-24 lg:pt-12 lg:pb-32">
      {/* Split Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 lg:items-center">
        <div className="lg:col-span-7">
          <Reveal>
            <h1 className="text-[52px] sm:text-[84px] xl:text-[112px] font-semibold leading-[0.98] tracking-[-0.06em] text-[#0a0a0a]">
              <SmartGuides wideHorizontal>{profile.aboutHeading}</SmartGuides>
            </h1>

            <div className="mt-8 space-y-4">
              {profile.aboutBioParagraphs.map((paragraph, idx) => (
                <p
                  key={idx}
                  className={
                    idx === 0
                      ? "text-[22px] sm:text-[28px] font-medium leading-[1.32] tracking-[-0.03em] text-[#0a0a0a]"
                      : "text-[18px] sm:text-[21px] font-medium leading-[1.45] tracking-[-0.02em] text-[#605f5f]"
                  }
                >
                  {paragraph}
                </p>
              ))}
            </div>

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
                <span className="text-[11px] font-medium text-[#d6ff3f]">{fanStackLabel}</span>
                <p className="text-[14px] font-medium leading-[1.45] text-white/85">
                  {coreStack.slice(0, 4).join(", ") || "Clean architecture and reliable APIs."}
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
                <span className="text-[11px] font-medium text-[#0a0a0a]/65">
                  {profile.location}
                </span>
                <p className="text-[14px] font-medium text-[#0a0a0a]">{profile.role}</p>
              </div>
            </div>

            {/* Center Portrait Card */}
            <div
              data-snp-select="# Photo Fan / Portrait"
              className="snp-fan-card snp-fan-center relative z-10 h-[340px] w-[256px] rounded-[24px] border-[6px] border-white bg-white overflow-hidden"
              style={{ transform: "rotate(2deg)" }}
            >
              <img
                src={profile.photoUrl}
                alt={profile.fullName}
                className="h-full w-full object-cover object-top"
              />
            </div>

            {sectionCopy.contactAvailability && (
              <div className="absolute -bottom-2 z-20 shadow-lg rounded-full">
                <StatusPill text={sectionCopy.contactAvailability} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4-Metric Engineering Strip (Synced with /api/about-stats) */}
      {stats.length > 0 && (
        <Reveal>
          <div className="mt-24 grid grid-cols-2 lg:grid-cols-4 gap-6 border-y border-[#0a0a0a]/10 py-10">
            {stats.map((m, idx) => (
              <div key={`${m.value}-${m.label}-${idx}`}>
                <p className="snp-tabular text-[44px] sm:text-[54px] font-semibold leading-none tracking-[-0.05em] text-[#0a0a0a]">
                  {m.value}
                </p>
                <p className="mt-2.5 text-[14px] text-[#605f5f]">{m.label}</p>
              </div>
            ))}
          </div>
        </Reveal>
      )}

      {/* Experience & Education Timeline */}
      {experiences.length > 0 && (
        <section className="mt-24">
          <Reveal>
            <div className="flex items-baseline justify-between mb-10">
              <h2 className="text-[36px] sm:text-[48px] font-semibold tracking-[-0.045em] text-[#0a0a0a]">
                {sectionCopy.experienceTitle}
              </h2>
              {timelineSpan && (
                <span className="font-mono text-[12px] text-[#8a8a8a]">{timelineSpan}</span>
              )}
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
      )}

      {/* Tech Stack Matrix */}
      {toolkit.length > 0 && (
        <section className="mt-24">
          <Reveal>
            <h2 className="text-[36px] sm:text-[48px] font-semibold tracking-[-0.045em] text-[#0a0a0a] mb-10">
              {sectionCopy.skillsTitle}
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {toolkit.map((tool, idx) => (
              <Reveal key={`${tool.name}-${idx}`} delay={idx * 50}>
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
                  {tool.note && (
                    <p className="mt-2 text-[14px] leading-[1.55] text-[#605f5f]">{tool.note}</p>
                  )}
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Developer FAQ */}
      {faqs.length > 0 && (
        <section className="mt-28">
          <Reveal>
            <h2 className="text-center text-[36px] sm:text-[48px] font-semibold tracking-[-0.045em] text-[#0a0a0a] mb-12">
              Frequently asked
            </h2>
          </Reveal>
          <FaqAccordion items={faqs} />
        </section>
      )}
    </div>
  );
}

/* ==========================================================================
   2. Engineering Notes / Dev Journal (/journal)
   ========================================================================== */
function NoteCover({ article }: { article: JournalArticle }) {
  if (article.imageUrl) {
    return (
      <img
        src={article.imageUrl}
        alt={article.title}
        className="h-full w-full object-cover"
      />
    );
  }
  return <JournalVisual theme={article.visualTheme} />;
}

export function JournalView({
  sectionCopy,
  notes,
  onOpenNote,
}: {
  sectionCopy: SectionCopy;
  notes: JournalArticle[];
  onOpenNote: (note: JournalArticle) => void;
}) {
  const [filter, setFilter] = useState<string>("All");
  const featured = useMemo(() => notes.find((n) => n.featured) || notes[0], [notes]);
  const restArticles = useMemo(
    () => (featured ? notes.filter((n) => n.id !== featured.id) : []),
    [notes, featured]
  );

  const categories = useMemo(() => {
    const map: Record<string, number> = { All: restArticles.length };
    for (const a of restArticles) {
      if (a.category) {
        map[a.category] = (map[a.category] || 0) + 1;
      }
    }
    const preferred = ["All", "Mobile", "Frontend", "Backend", "DevOps"];
    const extras = Object.keys(map).filter((name) => !preferred.includes(name));
    return [...preferred, ...extras]
      .map((name) => ({
        name,
        count: map[name] || 0,
      }))
      .filter((c) => c.name === "All" || c.count > 0);
  }, [restArticles]);

  const activeFilter = categories.some((c) => c.name === filter) ? filter : "All";
  const filtered =
    activeFilter === "All"
      ? restArticles
      : restArticles.filter((a) => a.category === activeFilter);

  return (
    <section className="snapline-container pt-8 pb-24 lg:pt-12 lg:pb-32">
      <Reveal>
        <h1 className="text-[52px] sm:text-[84px] xl:text-[112px] font-semibold leading-[0.98] tracking-[-0.06em] text-[#0a0a0a]">
          <SmartGuides>
            {sectionCopy.notesTitle}
            <sup className="ml-2 align-top text-[22px] sm:text-[30px] font-medium tracking-normal text-[#8a8a8a] snp-tabular">
              {String(notes.length).padStart(2, "0")}
            </sup>
          </SmartGuides>
        </h1>
        <p className="mt-6 max-w-[540px] text-[16px] leading-[1.58] text-[#605f5f]">
          {sectionCopy.notesSubtitle}
        </p>
      </Reveal>

      {featured ? (
        <>
          {/* Featured Engineering Note */}
          <Reveal>
            <article
              data-snp-select="# Featured Note"
              onClick={() => onOpenNote(featured)}
              className="snp-featured-journal relative mt-12 h-[380px] sm:h-[460px] w-full cursor-pointer overflow-hidden rounded-[22px] bg-[#14171f]"
            >
              <div className="snp-featured-journal-img h-full w-full">
                <NoteCover article={featured} />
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
                  {(featured.date || featured.readTime) && (
                    <span className="font-mono text-[12px] text-white/70">
                      {[featured.date, featured.readTime].filter(Boolean).join(", ")}
                    </span>
                  )}
                </div>
                <h2 className="snp-featured-journal-title mt-4 max-w-[780px] text-[30px] sm:text-[46px] font-semibold leading-[1.08] tracking-[-0.04em]">
                  {featured.title}
                </h2>
                {featured.excerpt && (
                  <p className="mt-3 max-w-[600px] text-[15px] leading-[1.55] text-white/75">
                    {featured.excerpt}
                  </p>
                )}
              </div>
            </article>
          </Reveal>

          {restArticles.length > 0 && (
            <>
              {/* Filter Chips */}
              <div className="mt-12 flex flex-wrap items-center gap-2 pb-8 border-b border-[#0a0a0a]/10">
                {categories.map((cat) => {
                  const active = activeFilter === cat.name;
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
                    <article onClick={() => onOpenNote(article)} className="group cursor-pointer">
                      <div
                        data-snp-select={`# Note / ${article.category}`}
                        className="aspect-[4/3] w-full overflow-hidden rounded-[14px] bg-[#ececec]"
                      >
                        <div
                          className="h-full w-full transition-transform duration-700 group-hover:scale-[1.04]"
                          style={{ transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)" }}
                        >
                          <NoteCover article={article} />
                        </div>
                      </div>
                      <div className="mt-4 flex items-center gap-2.5 text-[12px] text-[#8a8a8a]">
                        <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#0a0a0a] border border-[#0a0a0a]/10">
                          {article.category}
                        </span>
                        {article.date && <span>{article.date}</span>}
                        {article.readTime && <span>{article.readTime}</span>}
                      </div>
                      <h3 className="mt-3 text-[20px] font-semibold leading-[1.25] tracking-[-0.03em] text-[#0a0a0a] group-hover:underline underline-offset-4">
                        {article.title}
                      </h3>
                      {article.excerpt && (
                        <p className="mt-2 text-[14px] leading-[1.55] text-[#605f5f]">
                          {article.excerpt}
                        </p>
                      )}
                    </article>
                  </Reveal>
                ))}
              </div>
            </>
          )}
        </>
      ) : (
        <p className="mt-12 text-[16px] text-[#605f5f]">No notes published yet.</p>
      )}
    </section>
  );
}

/* ==========================================================================
   2B. Note Detail Reader View
   ========================================================================== */
export function NoteDetailView({
  note,
  notes,
  onBack,
  onOpenNote,
}: {
  note: JournalArticle;
  notes: JournalArticle[];
  onBack: () => void;
  onOpenNote: (note: JournalArticle) => void;
}) {
  const paragraphs = useMemo(
    () =>
      (note.content || "")
        .split(/\r?\n\s*\r?\n/)
        .map((block) => block.trim())
        .filter(Boolean),
    [note.content]
  );

  const currentIdx = Math.max(0, notes.findIndex((n) => n.id === note.id));
  const nextNote = notes.length > 1 ? notes[(currentIdx + 1) % notes.length] : null;

  return (
    <article className="snapline-container pt-8 pb-24 lg:pt-12 lg:pb-32">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex cursor-pointer items-center gap-2 text-[14px] font-medium text-[#605f5f] hover:text-[#0a0a0a] transition-colors"
      >
        <span>←</span>
        <span>All notes</span>
      </button>

      <Reveal>
        <div className="mt-8 max-w-[920px]">
          <div className="flex flex-wrap items-center gap-3 text-[13px] text-[#8a8a8a]">
            <span className="rounded-full bg-white px-3 py-1 font-mono text-[11px] font-medium text-[#0a0a0a] border border-[#0a0a0a]/10">
              {note.category}
            </span>
            {note.date && <span>{note.date}</span>}
            {note.readTime && <span>{note.readTime}</span>}
          </div>

          <h1 className="mt-6 text-[40px] sm:text-[64px] xl:text-[78px] font-semibold leading-[1.04] tracking-[-0.05em] text-[#0a0a0a]">
            <SmartGuides wideHorizontal>{note.title}</SmartGuides>
          </h1>

          {note.excerpt && (
            <p className="mt-7 max-w-[720px] text-[19px] sm:text-[22px] leading-[1.45] tracking-[-0.02em] text-[#605f5f]">
              {note.excerpt}
            </p>
          )}
        </div>
      </Reveal>

      {/* Cover Visual */}
      <Reveal>
        <div
          data-snp-select={`# Note / ${note.category}`}
          className="mt-12 aspect-[16/9] w-full overflow-hidden rounded-[20px] bg-[#ececec]"
        >
          <NoteCover article={note} />
        </div>
      </Reveal>

      {/* Full Note Body */}
      {paragraphs.length > 0 && (
        <Reveal>
          <div className="mx-auto mt-16 max-w-[760px] space-y-6 border-t border-[#0a0a0a]/10 pt-10">
            {paragraphs.map((block, idx) => {
              if (block.startsWith("## ")) {
                return (
                  <h2
                    key={idx}
                    className="pt-4 text-[26px] sm:text-[32px] font-semibold leading-[1.2] tracking-[-0.03em] text-[#0a0a0a]"
                  >
                    {block.replace(/^##\s+/, "")}
                  </h2>
                );
              }
              if (block.startsWith("### ")) {
                return (
                  <h3
                    key={idx}
                    className="pt-2 text-[21px] sm:text-[24px] font-semibold leading-[1.25] tracking-[-0.025em] text-[#0a0a0a]"
                  >
                    {block.replace(/^###\s+/, "")}
                  </h3>
                );
              }
              return (
                <p
                  key={idx}
                  className="text-[17px] sm:text-[18px] leading-[1.72] text-[#3a3a3a] whitespace-pre-line"
                >
                  {block}
                </p>
              );
            })}
          </div>
        </Reveal>
      )}

      {/* Next Note Banner */}
      {nextNote && (
        <Reveal>
          <div
            onClick={() => onOpenNote(nextNote)}
            className="snp-next-card mt-24 flex cursor-pointer flex-col sm:flex-row items-start sm:items-center justify-between gap-8 overflow-hidden rounded-[24px] bg-[#0a0a0a] p-8 sm:p-12"
          >
            <div className="max-w-[680px]">
              <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#d6ff3f]">
                Next Note
              </span>
              <h2 className="snp-next-title mt-3 text-[32px] sm:text-[48px] font-semibold leading-[1.08] tracking-[-0.045em]">
                {nextNote.title}
              </h2>
              <p className="mt-4 text-[14px] text-[#9a9a9a]">
                {[nextNote.category, nextNote.date, nextNote.readTime]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </div>

            <div className="snp-next-thumb h-[140px] w-full sm:w-[220px] shrink-0 overflow-hidden rounded-[16px] rotate-3 border border-white/15">
              <NoteCover article={nextNote} />
            </div>
          </div>
        </Reveal>
      )}
    </article>
  );
}

/* ==========================================================================
   3. Contact Page (/contact)
   ========================================================================== */
export function ContactView({
  profile,
  sectionCopy,
  faqs,
}: {
  profile: PortfolioProfile;
  sectionCopy: SectionCopy;
  faqs: FaqItem[];
}) {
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
              <SmartGuides wideHorizontal>{sectionCopy.contactTitle}</SmartGuides>
            </h1>
            <p className="mt-7 max-w-[460px] text-[16px] leading-[1.6] text-[#605f5f]">
              {sectionCopy.contactSubtitle}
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
                { label: "AVAILABILITY", value: sectionCopy.contactAvailability },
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
                        placeholder="Your name"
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
                        placeholder="you@company.com"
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
      {faqs.length > 0 && (
        <section className="mt-28">
          <Reveal>
            <h2 className="text-center text-[36px] sm:text-[48px] font-semibold tracking-[-0.045em] text-[#0a0a0a] mb-12">
              Before you write
            </h2>
          </Reveal>
          <FaqAccordion items={faqs} />
        </section>
      )}
    </div>
  );
}

/* ==========================================================================
   4. Interactive Draggable Dev-Card Pile 404 Page (/404)
   ========================================================================== */
interface PileTransformState {
  id: string;
  x: number;
  y: number;
  rot: number;
  z: number;
  dragging: boolean;
}

const PILE_LAYOUT_PRESETS = [
  {
    id: "c1",
    layerName: "# Layer 01",
    fallbackTag: "MOBILE",
    fallbackTitle: "Project 01",
    fallbackCaption: "Mobile",
    bg: "linear-gradient(155deg, #161c24 0%, #2b3c54 60%, #10141a 100%)",
    x: -90,
    y: 10,
    rot: -14,
    z: 1,
  },
  {
    id: "c2",
    layerName: "# Layer 02",
    fallbackTag: "WEB",
    fallbackTitle: "Project 02",
    fallbackCaption: "Full-Stack",
    bg: "linear-gradient(155deg, #1f241c 0%, #3a4a33 55%, #161914 100%)",
    x: 0,
    y: -8,
    rot: 4,
    z: 2,
  },
  {
    id: "c3",
    layerName: "# Layer 03",
    fallbackTag: "API",
    fallbackTitle: "Project 03",
    fallbackCaption: "Backend",
    bg: "linear-gradient(155deg, #2b1d36 0%, #59337a 55%, #1a1122 100%)",
    x: 92,
    y: 10,
    rot: 15,
    z: 3,
  },
];

function createInitialPileTransforms(): PileTransformState[] {
  return PILE_LAYOUT_PRESETS.map((preset) => ({
    id: preset.id,
    x: preset.x,
    y: preset.y,
    rot: preset.rot,
    z: preset.z,
    dragging: false,
  }));
}

export function NotFound404View({
  projects,
  onNavigate,
}: {
  projects: ProjectItem[];
  onNavigate: (p: SnaplinePage) => void;
}) {
  const [transforms, setTransforms] = useState<PileTransformState[]>(createInitialPileTransforms);
  const topZRef = useRef(5);
  const dragMeta = useRef<{
    id: string;
    lastClientX: number;
    lastClientY: number;
  } | null>(null);

  const cards = useMemo(() => {
    const sample = projects.slice(0, 3);
    return PILE_LAYOUT_PRESETS.map((preset, idx) => {
      const proj = sample[idx];
      const t = transforms[idx];
      return {
        id: preset.id,
        layerName: preset.layerName,
        bg: preset.bg,
        tag: (proj?.stack?.[0] || proj?.category || preset.fallbackTag).toUpperCase(),
        title: proj?.title || preset.fallbackTitle,
        caption: proj?.category || preset.fallbackCaption,
        x: t.x,
        y: t.y,
        rot: t.rot,
        z: t.z,
        dragging: t.dragging,
      };
    });
  }, [projects, transforms]);

  const onPointerDown = (id: string) => (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    topZRef.current += 1;
    const nextZ = topZRef.current;
    dragMeta.current = { id, lastClientX: e.clientX, lastClientY: e.clientY };

    setTransforms((prev) =>
      prev.map((c) => (c.id === id ? { ...c, z: nextZ, dragging: true } : c))
    );
  };

  const onPointerMove = (id: string) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragMeta.current || dragMeta.current.id !== id) return;
    const dx = e.clientX - dragMeta.current.lastClientX;
    const dy = e.clientY - dragMeta.current.lastClientY;
    dragMeta.current.lastClientX = e.clientX;
    dragMeta.current.lastClientY = e.clientY;

    setTransforms((prev) =>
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
    setTransforms((prev) =>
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
              <span className="inline-block w-fit max-w-full truncate rounded bg-[#d6ff3f] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#0a0a0a]">
                {card.tag}
              </span>
              <div>
                <p className="font-mono text-[13px] font-semibold text-white line-clamp-2">
                  {card.title}
                </p>
                <p className="font-mono text-[10px] text-white/70 truncate">{card.caption}</p>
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
        <RadialButton
          variant="outline"
          onClick={() => setTransforms(createInitialPileTransforms())}
        >
          Reset cards
        </RadialButton>
      </div>
    </section>
  );
}
