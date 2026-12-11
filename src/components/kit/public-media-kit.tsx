"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, Plus } from "lucide-react";
import type { KitTheme, PlanTier } from "@/generated/prisma/client";
import { InquiryModal } from "@/components/kit/inquiry-modal";
import type {
  PastCollab,
  RatePackage,
  StatsSnapshot,
} from "@/lib/validators/media-kit";
import { toSafeHttpUrl } from "@/lib/safe-url";
import { formatCompactNumber } from "@/lib/youtube";

export interface PublicMediaKitProps {
  creator: {
    name: string;
    handle: string;
    avatarUrl: string | null;
    planTier: PlanTier;
  };
  mediaKit: {
    headline: string;
    bio: string;
    nicheTags: string[];
    theme: KitTheme;
    youtubeHandle: string | null;
    statsSnapshot: StatsSnapshot;
    ratePackages: RatePackage[];
    pastCollabs: PastCollab[];
  };
  demoMode?: boolean;
}

function getSafeImageCssUrl(rawUrl: string | undefined | null): string | null {
  const safeUrl = toSafeHttpUrl(rawUrl);
  return safeUrl ? safeUrl.replace(/["'()\\]/g, "") : null;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function PublicMediaKit({
  creator,
  mediaKit,
  demoMode = false,
}: PublicMediaKitProps) {
  const [inquiryOpen, setInquiryOpen] = useState(false);

  const stats = mediaKit.statsSnapshot;
  const avatarCssUrl = getSafeImageCssUrl(
    stats.channelAvatar || creator.avatarUrl
  );
  const initials = getInitials(creator.name);

  const statItems: Array<{ label: string; value: string }> = [];
  if (stats.subscribers !== undefined) {
    statItems.push({
      label: "YOUTUBE SUBS",
      value: formatCompactNumber(stats.subscribers),
    });
  }
  if (stats.avgViewsLast10 !== undefined) {
    statItems.push({
      label: "AVG VIEWS / VIDEO",
      value: formatCompactNumber(stats.avgViewsLast10),
    });
  }
  if (stats.instagramFollowers) {
    statItems.push({
      label: "INSTAGRAM",
      value: stats.instagramFollowers,
    });
  }
  if (stats.tiktokFollowers) {
    statItems.push({
      label: "TIKTOK",
      value: stats.tiktokFollowers,
    });
  }

  if (mediaKit.theme === "EDITORIAL_DARK") {
    return (
      <div
        className={`${
          demoMode ? "min-h-[640px]" : "min-h-screen"
        } bg-[#222222] text-[#F5F5F4]`}
      >
        {/* Minimal Centered Masthead */}
        <header className="border-b border-white/10">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#F5F5F4]/70">
              @{creator.handle} • MEDIA KIT
            </span>
            <div className="flex items-center gap-6 text-xs font-medium text-[#F5F5F4]/80">
              <a href="#dark-work" className="hidden hover:text-white sm:inline">
                Work
              </a>
              <a href="#dark-rates" className="hidden hover:text-white sm:inline">
                Rates
              </a>
              <button
                type="button"
                onClick={() => setInquiryOpen(true)}
                className="rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/25"
              >
                Work With Me
              </button>
            </div>
          </div>
        </header>

        {/* Centered Oversized Instrument Serif Hero */}
        <section className="mx-auto max-w-5xl px-4 pb-12 pt-14 text-center sm:px-6 sm:pt-20">
          <h1 className="font-serif text-5xl font-normal italic tracking-tight text-[#F5F5F4] sm:text-7xl lg:text-8xl">
            {creator.name}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base text-[#F5F5F4]/75 sm:text-lg">
            {mediaKit.headline}
          </p>

          <div className="mt-7 flex justify-center">
            <button
              type="button"
              onClick={() => setInquiryOpen(true)}
              className="rounded-lg bg-white/15 px-6 py-2.5 text-sm font-medium text-[#F5F5F4] backdrop-blur-sm transition-colors hover:bg-white/25"
            >
              Work With Me
            </button>
          </div>
        </section>

        {/* Horizontal Visual Gallery Strip */}
        {mediaKit.pastCollabs.length > 0 ? (
          <section
            id="dark-work"
            className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 lg:px-8"
          >
            <div className="flex gap-4 overflow-x-auto pb-4">
              {mediaKit.pastCollabs.map((collab) => {
                const coverUrl = getSafeImageCssUrl(collab.imageUrl);
                return (
                  <div
                    key={collab.id}
                    className="group w-64 shrink-0 space-y-2.5"
                  >
                    <div
                      style={
                        coverUrl
                          ? {
                              backgroundImage: `url("${coverUrl}")`,
                              backgroundSize: "cover",
                              backgroundPosition: "center",
                            }
                          : {
                              backgroundColor: collab.accentColor || "#FDE047",
                            }
                      }
                      className="flex aspect-[4/5] flex-col justify-between rounded-xl p-5"
                    >
                      {!coverUrl ? (
                        <>
                          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#111111]/75">
                            {collab.format}
                          </span>
                          <div>
                            <p className="font-serif text-3xl italic leading-none text-[#111111]">
                              {collab.brandName}
                            </p>
                            <p className="mt-2 text-xs font-semibold text-[#111111]/80">
                              {collab.title}
                            </p>
                          </div>
                        </>
                      ) : null}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#F5F5F4]">
                          {collab.brandName}
                        </p>
                        <p className="truncate text-xs text-[#F5F5F4]/60">
                          {collab.title}
                        </p>
                      </div>
                      {(() => {
                        const safeCollabLink = toSafeHttpUrl(collab.link);
                        return safeCollabLink ? (
                          <a
                            href={safeCollabLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`View ${collab.brandName} collab`}
                            className="shrink-0 text-[#F5F5F4]/70 hover:text-white"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ) : null;
                      })()}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* Sleek Charcoal Stat Strip */}
        {statItems.length > 0 ? (
          <section className="border-y border-white/10">
            <div className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-y divide-white/10 sm:grid-cols-4 sm:divide-y-0">
              {statItems.map((stat) => (
                <div key={stat.label} className="px-6 py-7 text-center">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#F5F5F4]/55">
                    {stat.label}
                  </p>
                  <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-[#F5F5F4] sm:text-3xl">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Editorial Bio + Audience Summary + Dark Rate Package Cards */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#F5F5F4]/60">
                ABOUT
              </p>
              <p className="whitespace-pre-line text-base leading-relaxed text-[#F5F5F4]/85">
                {mediaKit.bio}
              </p>

              {stats.audienceSummary ? (
                <div className="border-l border-white/20 pl-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#F5F5F4]/55">
                    AUDIENCE
                  </p>
                  <p className="mt-1 text-sm text-[#F5F5F4]/80">
                    {stats.audienceSummary}
                  </p>
                </div>
              ) : null}

              {mediaKit.nicheTags.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {mediaKit.nicheTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-white/20 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[#F5F5F4]/80"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            <div id="dark-rates" className="space-y-4 lg:col-span-7">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#F5F5F4]/60">
                WAYS WE CAN WORK TOGETHER
              </p>

              {mediaKit.ratePackages.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-sm text-[#F5F5F4]/70">
                  Custom sponsorship rates available on request. Click Work With
                  Me to share your campaign details.
                </div>
              ) : (
                <div className="space-y-3.5">
                  {mediaKit.ratePackages.map((pkg) => (
                    <div
                      key={pkg.id}
                      className="rounded-2xl border border-white/10 bg-white/[0.04] p-6"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-lg font-medium text-[#F5F5F4]">
                          {pkg.title}
                        </h3>
                        <span className="rounded-full border border-white/20 px-3 py-1 font-mono text-sm tabular-nums text-[#F5F5F4]">
                          {pkg.priceLabel}
                        </span>
                      </div>
                      {pkg.deliverables ? (
                        <p className="mt-2 text-sm text-[#F5F5F4]/80">
                          {pkg.deliverables}
                        </p>
                      ) : null}
                      {pkg.description ? (
                        <p className="mt-1.5 text-xs text-[#F5F5F4]/60">
                          {pkg.description}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Footer + Free Tier Viral Badge */}
        <footer className="border-t border-white/10 py-8">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#F5F5F4]/50">
              @{creator.handle}
            </p>
            {creator.planTier === "FREE" ? (
              <Link
                href="/"
                className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#F5F5F4]/70 underline-offset-4 hover:text-white hover:underline"
              >
                Live Media Kit by Fullcut
              </Link>
            ) : null}
          </div>
        </footer>

        <InquiryModal
          open={inquiryOpen}
          onClose={() => setInquiryOpen(false)}
          handle={creator.handle}
          creatorName={creator.name}
          theme={mediaKit.theme}
          demoMode={demoMode}
        />
      </div>
    );
  }

  /* STUDIO_LIGHT Theme */
  return (
    <div
      className={`${
        demoMode ? "min-h-[640px]" : "min-h-screen"
      } bg-[#FFFFFF] text-[#111111]`}
    >
      {/* Minimal Top Bar + 1px Solid #111111 Hairline Rule */}
      <header className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between border-b border-[#111111] py-5">
          <span className="font-mono text-xs font-medium uppercase tracking-[0.08em]">
            {creator.name}
          </span>

          <nav className="flex items-center gap-6 text-xs font-semibold">
            <a href="#about" className="hidden hover:underline sm:inline">
              About
            </a>
            <a href="#past-work" className="hidden hover:underline sm:inline">
              Past Work
            </a>
            <a href="#rates" className="hidden hover:underline sm:inline">
              Rates
            </a>
            <button
              type="button"
              onClick={() => setInquiryOpen(true)}
              className="rounded-full bg-[#111111] px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            >
              Work With Me
            </button>
          </nav>
        </div>
      </header>

      {/* 2-Column Swiss Layout */}
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Left Sticky Column */}
          <aside id="about" className="lg:col-span-4">
            <div className="space-y-6 lg:sticky lg:top-8">
              {avatarCssUrl ? (
                <div
                  role="img"
                  aria-label={creator.name}
                  style={{
                    backgroundImage: `url("${avatarCssUrl}")`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }}
                  className="h-28 w-28 rounded-2xl border border-[#111111]/15"
                />
              ) : (
                <div className="flex h-28 w-28 items-center justify-center rounded-2xl border border-[#111111] bg-[#FAF9F6] text-3xl font-extrabold tracking-[-0.04em]">
                  {initials}
                </div>
              )}

              <div>
                <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[#111111] sm:text-4xl">
                  {creator.name}
                </h1>
                <p className="mt-1.5 text-sm font-semibold text-[#64646A]">
                  {mediaKit.headline}
                </p>
              </div>

              <p className="whitespace-pre-line text-sm leading-relaxed text-[#64646A]">
                {mediaKit.bio}
              </p>

              {stats.audienceSummary ? (
                <div className="border-t border-[#111111]/15 pt-4">
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[#64646A]">
                    AUDIENCE
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#111111]">
                    {stats.audienceSummary}
                  </p>
                </div>
              ) : null}

              {mediaKit.nicheTags.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {mediaKit.nicheTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-[#111111]/25 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}

              {statItems.length > 0 ? (
                <div className="grid grid-cols-2 gap-3 border-y border-[#111111]/15 py-4">
                  {statItems.map((stat) => (
                    <div key={stat.label}>
                      <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#64646A]">
                        {stat.label}
                      </p>
                      <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#111111]">
                        {stat.value}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}

              <button
                type="button"
                onClick={() => setInquiryOpen(true)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 py-3.5 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5"
              >
                <span>Work With Me</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </aside>

          {/* Right Column: Visual Grid + Rate Cards */}
          <div className="space-y-14 lg:col-span-8">
            <section id="past-work" className="space-y-5">
              <div className="flex items-center justify-between border-b border-[#111111]/15 pb-3">
                <h2 className="font-mono text-xs font-medium uppercase tracking-[0.08em]">
                  PAST BRAND WORK
                </h2>
                <span className="font-mono text-[11px] tabular-nums text-[#64646A]">
                  {mediaKit.pastCollabs.length} FEATURED
                </span>
              </div>

              {mediaKit.pastCollabs.length === 0 ? (
                <div className="rounded-2xl border border-[#111111]/15 bg-[#FAF9F6] p-8 text-sm text-[#64646A]">
                  Recent brand partnerships are being updated. Click Work With
                  Me to request recent campaign examples.
                </div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2">
                  {mediaKit.pastCollabs.map((collab) => {
                    const coverUrl = getSafeImageCssUrl(collab.imageUrl);
                    return (
                      <article key={collab.id} className="space-y-3">
                        <div
                          style={
                            coverUrl
                              ? {
                                  backgroundImage: `url("${coverUrl}")`,
                                  backgroundSize: "cover",
                                  backgroundPosition: "center",
                                }
                              : {
                                  backgroundColor:
                                    collab.accentColor || "#FDE047",
                                }
                          }
                          className="flex aspect-[4/3] flex-col justify-between rounded-2xl border border-[#111111]/15 p-6"
                        >
                          {!coverUrl ? (
                            <>
                              <span className="inline-flex w-fit rounded-full border border-[#111111] bg-white px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em]">
                                {collab.format}
                              </span>
                              <div>
                                <p className="text-2xl font-extrabold tracking-[-0.03em] text-[#111111]">
                                  {collab.brandName}
                                </p>
                              </div>
                            </>
                          ) : null}
                        </div>

                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-base font-bold tracking-[-0.02em]">
                              {collab.brandName} — {collab.title}
                            </h3>
                            <p className="font-mono text-[11px] uppercase tracking-[0.05em] text-[#64646A]">
                              {collab.format}
                            </p>
                          </div>

                          {(() => {
                            const safeCollabLink = toSafeHttpUrl(collab.link);
                            return safeCollabLink ? (
                              <a
                                href={safeCollabLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-medium uppercase tracking-[0.05em] text-[#111111] underline underline-offset-4"
                              >
                                <Plus className="h-3 w-3" />
                                <span>View Post</span>
                              </a>
                            ) : null;
                          })()}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            <section id="rates" className="space-y-5">
              <div className="flex items-center justify-between border-b border-[#111111]/15 pb-3">
                <h2 className="font-mono text-xs font-medium uppercase tracking-[0.08em]">
                  WAYS WE CAN WORK TOGETHER
                </h2>
              </div>

              {mediaKit.ratePackages.length === 0 ? (
                <div className="rounded-2xl border border-[#111111]/15 bg-[#FAF9F6] p-8 text-sm text-[#64646A]">
                  Custom packages available. Send a quick inquiry to discuss
                  pricing and timelines.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {mediaKit.ratePackages.map((pkg) => (
                    <div
                      key={pkg.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#111111]/20 bg-white p-6"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="text-lg font-bold tracking-[-0.02em]">
                            {pkg.title}
                          </h3>
                          <span className="shrink-0 rounded-full border border-[#111111] px-3 py-1 font-mono text-xs font-medium tabular-nums">
                            {pkg.priceLabel}
                          </span>
                        </div>
                        {pkg.deliverables ? (
                          <p className="text-sm font-medium text-[#111111]">
                            {pkg.deliverables}
                          </p>
                        ) : null}
                        {pkg.description ? (
                          <p className="text-xs leading-relaxed text-[#64646A]">
                            {pkg.description}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      {/* Footer + Free Tier Viral Badge */}
      <footer className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#111111]/15 pt-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A]">
            @{creator.handle}
          </p>
          {creator.planTier === "FREE" ? (
            <Link
              href="/"
              className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A] underline-offset-4 hover:text-[#111111] hover:underline"
            >
              Live Media Kit by Fullcut
            </Link>
          ) : null}
        </div>
      </footer>

      <InquiryModal
        open={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
        handle={creator.handle}
        creatorName={creator.name}
        theme={mediaKit.theme}
        demoMode={demoMode}
      />
    </div>
  );
}
