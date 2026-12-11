"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Video,
} from "lucide-react";
import type { KitTheme, PlanTier } from "@/generated/prisma/client";
import { formatShortDate } from "@/lib/format";
import {
  pastCollabSchema,
  ratePackageSchema,
  statsSnapshotSchema,
  type PastCollab,
  type RatePackage,
  type StatsSnapshot,
} from "@/lib/validators/media-kit";
import { formatCompactNumber } from "@/lib/youtube";
import { z } from "zod";

interface MediaKitRecord {
  id: string;
  userId: string;
  headline: string;
  bio: string;
  nicheTags: string[];
  theme: KitTheme;
  youtubeHandle: string | null;
  youtubeChannelId: string | null;
  statsSnapshot: unknown;
  statsSyncedAt: string | null;
  ratePackages: unknown;
  pastCollabs: unknown;
  isPublished: boolean;
  updatedAt: string;
}

interface MediaKitApiResponse {
  mediaKit: MediaKitRecord;
  user: {
    name: string | null;
    handle: string;
    avatarUrl: string | null;
    planTier: PlanTier;
  };
}

const ACCENT_SWATCHES = [
  { hex: "#FDE047", label: "Citrus Yellow" },
  { hex: "#FF6B4A", label: "Coral" },
  { hex: "#2DD4BF", label: "Mint" },
  { hex: "#F472B6", label: "Soft Pink" },
] as const;

async function fetchMediaKit(): Promise<MediaKitApiResponse> {
  const response = await fetch("/api/media-kit", { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Could not load your Live Media Kit.");
  }
  return (await response.json()) as MediaKitApiResponse;
}

function parseStats(raw: unknown): StatsSnapshot {
  const parsed = statsSnapshotSchema.safeParse(raw);
  return parsed.success ? parsed.data : {};
}

function parsePackages(raw: unknown): RatePackage[] {
  const parsed = z.array(ratePackageSchema).safeParse(raw);
  return parsed.success ? parsed.data : [];
}

function parseCollabs(raw: unknown): PastCollab[] {
  const parsed = z.array(pastCollabSchema).safeParse(raw);
  return parsed.success ? parsed.data : [];
}

function createId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function MediaKitEditorForm({
  initialMediaKit,
  user,
}: {
  initialMediaKit: MediaKitRecord;
  user: MediaKitApiResponse["user"];
}) {
  const queryClient = useQueryClient();

  const initialStats = parseStats(initialMediaKit.statsSnapshot);
  const [isPublished, setIsPublished] = useState(initialMediaKit.isPublished);
  const [theme, setTheme] = useState<KitTheme>(initialMediaKit.theme);
  const [headline, setHeadline] = useState(initialMediaKit.headline);
  const [bio, setBio] = useState(initialMediaKit.bio);
  const [nicheTags, setNicheTags] = useState<string[]>(
    initialMediaKit.nicheTags
  );
  const [newTagInput, setNewTagInput] = useState("");

  const [youtubeInput, setYoutubeInput] = useState(
    initialMediaKit.youtubeHandle ?? ""
  );
  const [subscribersInput, setSubscribersInput] = useState(
    initialStats.subscribers !== undefined
      ? String(initialStats.subscribers)
      : ""
  );
  const [avgViewsInput, setAvgViewsInput] = useState(
    initialStats.avgViewsLast10 !== undefined
      ? String(initialStats.avgViewsLast10)
      : ""
  );
  const [instagramFollowers, setInstagramFollowers] = useState(
    initialStats.instagramFollowers ?? ""
  );
  const [tiktokFollowers, setTiktokFollowers] = useState(
    initialStats.tiktokFollowers ?? ""
  );
  const [audienceSummary, setAudienceSummary] = useState(
    initialStats.audienceSummary ?? ""
  );

  const [ratePackages, setRatePackages] = useState<RatePackage[]>(() =>
    parsePackages(initialMediaKit.ratePackages)
  );
  const [pastCollabs, setPastCollabs] = useState<PastCollab[]>(() =>
    parseCollabs(initialMediaKit.pastCollabs)
  );

  const [originUrl, setOriginUrl] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [syncingYoutube, setSyncingYoutube] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [youtubeMsg, setYoutubeMsg] = useState<{
    tone: "error" | "success";
    text: string;
  } | null>(null);

  useEffect(() => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const timer = window.setTimeout(() => {
      setOriginUrl(origin);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const publicPath = `/kit/${user.handle}`;
  const publicFullUrl = originUrl ? `${originUrl}${publicPath}` : publicPath;

  function markDirty() {
    setIsDirty(true);
    setSavedNotice(false);
  }

  async function handleCopyPublicUrl() {
    try {
      await navigator.clipboard.writeText(publicFullUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  }

  function handleAddTag() {
    const trimmed = newTagInput.trim();
    if (!trimmed || nicheTags.length >= 8) return;
    if (
      nicheTags.some(
        (existing) => existing.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setNewTagInput("");
      return;
    }
    setNicheTags((prev) => [...prev, trimmed.slice(0, 30)]);
    setNewTagInput("");
    markDirty();
  }

  async function handleSyncYouTube() {
    setYoutubeMsg(null);
    if (!youtubeInput.trim()) {
      setYoutubeMsg({
        tone: "error",
        text: "Enter your YouTube @handle or channel URL first.",
      });
      return;
    }

    setSyncingYoutube(true);
    try {
      const response = await fetch("/api/media-kit/sync-youtube", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ youtubeInput: youtubeInput.trim() }),
      });

      const data = (await response.json()) as {
        mediaKit?: MediaKitRecord;
        error?: string;
      };

      if (!response.ok || !data.mediaKit) {
        setYoutubeMsg({
          tone: "error",
          text: data.error ?? "Could not sync YouTube stats right now.",
        });
        return;
      }

      const synced = parseStats(data.mediaKit.statsSnapshot);
      if (synced.subscribers !== undefined) {
        setSubscribersInput(String(synced.subscribers));
      }
      if (synced.avgViewsLast10 !== undefined) {
        setAvgViewsInput(String(synced.avgViewsLast10));
      }
      if (data.mediaKit.youtubeHandle) {
        setYoutubeInput(data.mediaKit.youtubeHandle);
      }

      await queryClient.invalidateQueries({ queryKey: ["media-kit"] });
      setYoutubeMsg({
        tone: "success",
        text: "YouTube stats synced! Your Media Kit numbers are live.",
      });
    } catch {
      setYoutubeMsg({
        tone: "error",
        text: "Network error while syncing YouTube stats.",
      });
    } finally {
      setSyncingYoutube(false);
    }
  }

  function handleAddStarterPackages() {
    setRatePackages([
      {
        id: createId("pkg"),
        title: "Dedicated 60s YouTube Integration",
        priceLabel: "$1,500",
        deliverables: "60–90s mid-roll shoutout + pinned comment link",
        description:
          "Warm, story-driven integration filmed in my normal studio setup.",
      },
      {
        id: createId("pkg"),
        title: "Short-Form Reel / TikTok + Raw Cut",
        priceLabel: "$650",
        deliverables: "1 vertical video (30–45s) + clean organic posting",
        description:
          "Great for product demos and unboxing. Paid ad usage priced separately.",
      },
    ]);
    markDirty();
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    setSavedNotice(false);
    setSaving(true);

    const parsedSubs = Number(subscribersInput);
    const parsedAvgViews = Number(avgViewsInput);

    const nextStatsSnapshot: StatsSnapshot = {
      ...initialStats,
      subscribers:
        subscribersInput.trim() !== "" && Number.isFinite(parsedSubs)
          ? Math.max(0, parsedSubs)
          : undefined,
      avgViewsLast10:
        avgViewsInput.trim() !== "" && Number.isFinite(parsedAvgViews)
          ? Math.max(0, parsedAvgViews)
          : undefined,
      instagramFollowers: instagramFollowers.trim() || undefined,
      tiktokFollowers: tiktokFollowers.trim() || undefined,
      audienceSummary: audienceSummary.trim() || undefined,
    };

    try {
      const response = await fetch("/api/media-kit", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headline: headline.trim(),
          bio: bio.trim(),
          nicheTags,
          theme,
          youtubeHandle: youtubeInput.trim() || null,
          isPublished,
          statsSnapshot: nextStatsSnapshot,
          ratePackages,
          pastCollabs,
        }),
      });

      const data = (await response.json()) as {
        mediaKit?: MediaKitRecord;
        error?: string;
      };

      if (!response.ok || !data.mediaKit) {
        setErrorMsg(
          data.error ?? "Could not save your Media Kit. Please check your inputs."
        );
        return;
      }

      setIsDirty(false);
      setSavedNotice(true);
      await queryClient.invalidateQueries({ queryKey: ["media-kit"] });
    } catch {
      setErrorMsg("Network error while saving your Media Kit.");
    } finally {
      setSaving(false);
    }
  }

  const syncedSubs = initialStats.subscribers;
  const syncedAvgViews = initialStats.avgViewsLast10;

  return (
    <form onSubmit={handleSave} className="space-y-6 pb-20">
      {/* Top Action Strip */}
      <div className="card-soft space-y-6 p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-[#111111] sm:text-3xl">
              Your Live Media Kit
            </h1>
            <p className="mt-1 text-sm text-[#64646A]">
              One clean link brands can browse—and send collaboration inquiries
              straight into Your Brand Deals.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setIsPublished((prev) => !prev);
                markDirty();
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                isPublished
                  ? "bg-[#D1FAE5] text-[#047857]"
                  : "bg-slate-100 text-[#64646A]"
              }`}
            >
              {isPublished ? (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Published</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Hidden</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyPublicUrl}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#111111] hover:bg-[#F4F6FA]"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#10B981]" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#2563EB]" />
                  <span>Copy {publicPath}</span>
                </>
              )}
            </button>

            <a
              href={publicPath}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              <span>Open Live Page</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Theme Switcher Cards */}
        <div className="space-y-2.5">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#64646A]">
            Choose Your Public Theme
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setTheme("STUDIO_LIGHT");
                markDirty();
              }}
              className={`flex items-center gap-4 rounded-2xl border p-4 text-left transition-all ${
                theme === "STUDIO_LIGHT"
                  ? "border-[#2563EB] bg-[#EFF6FF]/60 ring-2 ring-[#2563EB]/20"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex h-16 w-20 shrink-0 flex-col justify-between rounded-xl border border-[#111111]/20 bg-white p-2">
                <div className="h-1.5 w-full border-b border-[#111111]" />
                <div className="grid grid-cols-3 gap-1">
                  <div className="col-span-1 h-7 rounded-xs bg-slate-200" />
                  <div className="col-span-2 grid grid-cols-2 gap-1">
                    <div className="h-7 rounded-xs bg-[#FDE047]" />
                    <div className="h-7 rounded-xs bg-[#FF6B4A]" />
                  </div>
                </div>
              </div>
              <div>
                <p className="text-sm font-bold text-[#111111]">
                  Studio Light
                </p>
                <p className="mt-0.5 text-xs text-[#64646A]">
                  Crisp white Swiss design grid with sticky bio rail and hairline
                  accents.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setTheme("EDITORIAL_DARK");
                markDirty();
              }}
              className={`flex items-center gap-4 rounded-2xl border p-4 text-left transition-all ${
                theme === "EDITORIAL_DARK"
                  ? "border-[#2563EB] bg-[#EFF6FF]/60 ring-2 ring-[#2563EB]/20"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex h-16 w-20 shrink-0 flex-col justify-between rounded-xl bg-[#222222] p-2">
                <div className="mx-auto h-1.5 w-8 rounded-full bg-white/40" />
                <div className="mx-auto font-serif text-xs italic text-[#F5F5F4]">
                  Editorial
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <div className="h-3 rounded-xs bg-white/20" />
                  <div className="h-3 rounded-xs bg-white/30" />
                  <div className="h-3 rounded-xs bg-white/20" />
                </div>
              </div>
              <div>
                <p className="text-sm font-bold text-[#111111]">
                  Editorial Dark
                </p>
                <p className="mt-0.5 text-xs text-[#64646A]">
                  Deep charcoal canvas with oversized Instrument Serif display
                  type and visual strip.
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="rounded-2xl bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
        >
          {errorMsg}
        </div>
      ) : null}

      {/* Section 1: Identity & Bio */}
      <section className="card-soft space-y-5 p-6 sm:p-7">
        <div>
          <h2 className="text-lg font-bold tracking-[-0.02em] text-[#111111]">
            1. Identity &amp; Bio
          </h2>
          <p className="mt-0.5 text-xs text-[#64646A]">
            Tell brands what you make and who watches—no stiff corporate speak
            needed.
          </p>
        </div>

        <div>
          <label
            htmlFor="kit-headline"
            className="block text-xs font-semibold text-[#111111]"
          >
            Headline
          </label>
          <input
            id="kit-headline"
            type="text"
            required
            maxLength={120}
            value={headline}
            onChange={(event) => {
              setHeadline(event.target.value);
              markDirty();
            }}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-4 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="kit-bio"
            className="block text-xs font-semibold text-[#111111]"
          >
            About you
          </label>
          <textarea
            id="kit-bio"
            rows={4}
            required
            minLength={10}
            maxLength={1000}
            value={bio}
            onChange={(event) => {
              setBio(event.target.value);
              markDirty();
            }}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-4 py-2.5 text-sm leading-relaxed text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="kit-niche-input"
            className="block text-xs font-semibold text-[#111111]"
          >
            Niche tags ({nicheTags.length}/8)
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            {nicheTags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F6FA] px-3 py-1 font-mono text-xs text-[#111111]"
              >
                <span>{tag}</span>
                <button
                  type="button"
                  aria-label={`Remove ${tag}`}
                  onClick={() => {
                    setNicheTags((prev) => prev.filter((item) => item !== tag));
                    markDirty();
                  }}
                  className="text-[#64646A] hover:text-[#EF4444]"
                >
                  ×
                </button>
              </span>
            ))}
          </div>

          <div className="mt-3 flex gap-2">
            <input
              id="kit-niche-input"
              type="text"
              maxLength={30}
              value={newTagInput}
              onChange={(event) => setNewTagInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleAddTag();
                }
              }}
              placeholder="Add tag (e.g., Desk Setup, Tech, UGC)"
              className="flex-1 rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2 text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              disabled={nicheTags.length >= 8 || !newTagInput.trim()}
              onClick={handleAddTag}
              className="rounded-xl bg-[#111111] px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
            >
              Add tag
            </button>
          </div>
        </div>
      </section>

      {/* Section 2: Live Channel Numbers */}
      <section className="card-soft space-y-5 p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-[-0.02em] text-[#111111]">
              2. Live Channel Numbers
            </h2>
            <p className="mt-0.5 text-xs text-[#64646A]">
              Sync your YouTube channel automatically, or enter your stats for
              YouTube, Instagram, and TikTok below.
            </p>
          </div>

          {initialMediaKit.statsSyncedAt ? (
            <span className="rounded-full bg-[#D1FAE5] px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.05em] text-[#047857]">
              SYNCED {formatShortDate(initialMediaKit.statsSyncedAt)}
            </span>
          ) : null}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Video className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#EF4444]" />
            <input
              type="text"
              value={youtubeInput}
              onChange={(event) => {
                setYoutubeInput(event.target.value);
                markDirty();
              }}
              placeholder="@yourhandle or https://youtube.com/@yourhandle"
              aria-label="YouTube handle or URL"
              className="w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 py-2.5 pl-10 pr-4 font-mono text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={syncingYoutube}
            onClick={() => void handleSyncYouTube()}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            {syncingYoutube ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            <span>
              {syncingYoutube ? "Syncing..." : "Sync YouTube Stats"}
            </span>
          </button>
        </div>

        {youtubeMsg ? (
          <div
            role={youtubeMsg.tone === "error" ? "alert" : "status"}
            className={`rounded-xl px-4 py-2.5 text-xs font-medium ${
              youtubeMsg.tone === "error"
                ? "bg-[#FEF3C7] text-[#92400E]"
                : "bg-[#D1FAE5] text-[#065F46]"
            }`}
          >
            {youtubeMsg.text}
          </div>
        ) : null}

        {syncedSubs !== undefined || syncedAvgViews !== undefined ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-[#F4F6FA] p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#64646A]">
                VERIFIED YOUTUBE SUBSCRIBERS
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#111111]">
                {syncedSubs !== undefined
                  ? formatCompactNumber(syncedSubs)
                  : "—"}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F4F6FA] p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#64646A]">
                AVG VIEWS (LAST 10 VIDEOS)
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#111111]">
                {syncedAvgViews !== undefined
                  ? formatCompactNumber(syncedAvgViews)
                  : "—"}
              </p>
            </div>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-[#111111]">
              YouTube subscribers
            </label>
            <input
              type="number"
              min={0}
              value={subscribersInput}
              onChange={(event) => {
                setSubscribersInput(event.target.value);
                markDirty();
              }}
              placeholder="64200"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2 font-mono text-sm tabular-nums text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111111]">
              Avg views / video
            </label>
            <input
              type="number"
              min={0}
              value={avgViewsInput}
              onChange={(event) => {
                setAvgViewsInput(event.target.value);
                markDirty();
              }}
              placeholder="18500"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2 font-mono text-sm tabular-nums text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111111]">
              Instagram followers (optional)
            </label>
            <input
              type="text"
              maxLength={30}
              value={instagramFollowers}
              onChange={(event) => {
                setInstagramFollowers(event.target.value);
                markDirty();
              }}
              placeholder="e.g., 42K"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2 font-mono text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111111]">
              TikTok followers (optional)
            </label>
            <input
              type="text"
              maxLength={30}
              value={tiktokFollowers}
              onChange={(event) => {
                setTiktokFollowers(event.target.value);
                markDirty();
              }}
              placeholder="e.g., 85K"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2 font-mono text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#111111]">
            Who watches your content? (1-line summary)
          </label>
          <input
            type="text"
            maxLength={160}
            value={audienceSummary}
            onChange={(event) => {
              setAudienceSummary(event.target.value);
              markDirty();
            }}
            placeholder="Mostly 22–38 creative professionals in the US & UK building home studios"
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-4 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />
        </div>
      </section>

      {/* Section 3: Rate Packages */}
      <section className="card-soft space-y-5 p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-[-0.02em] text-[#111111]">
              3. Ways Brands Can Work With You
            </h2>
            <p className="mt-0.5 text-xs text-[#64646A]">
              Give brands clear starting packages so negotiations start warmer.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {ratePackages.length === 0 ? (
              <button
                type="button"
                onClick={handleAddStarterPackages}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FAF9F6] px-3.5 py-2 text-xs font-semibold text-[#111111] hover:bg-[#FDE047]/40"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
                <span>Add starter packages</span>
              </button>
            ) : null}

            <button
              type="button"
              disabled={ratePackages.length >= 8}
              onClick={() => {
                setRatePackages((prev) => [
                  ...prev,
                  {
                    id: createId("pkg"),
                    title: "",
                    priceLabel: "",
                    deliverables: "",
                    description: "",
                  },
                ]);
                markDirty();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#111111] px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add package</span>
            </button>
          </div>
        </div>

        {ratePackages.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-[#64646A]">
            No packages listed yet—click &ldquo;Add starter packages&rdquo; or
            add a custom package.
          </div>
        ) : (
          <div className="space-y-4">
            {ratePackages.map((pkg, index) => (
              <div
                key={pkg.id}
                className="space-y-3 rounded-2xl border border-slate-100 bg-[#F4F6FA]/60 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.05em] text-[#64646A]">
                    PACKAGE {index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setRatePackages((prev) =>
                        prev.filter((item) => item.id !== pkg.id)
                      );
                      markDirty();
                    }}
                    aria-label={`Remove package ${index + 1}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#64646A] hover:bg-[#FEE2E2] hover:text-[#EF4444]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={pkg.title}
                    onChange={(event) => {
                      const val = event.target.value;
                      setRatePackages((prev) =>
                        prev.map((item) =>
                          item.id === pkg.id ? { ...item, title: val } : item
                        )
                      );
                      markDirty();
                    }}
                    placeholder="Title (e.g., Dedicated Video)"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none sm:col-span-2"
                  />
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={pkg.priceLabel}
                    onChange={(event) => {
                      const val = event.target.value;
                      setRatePackages((prev) =>
                        prev.map((item) =>
                          item.id === pkg.id
                            ? { ...item, priceLabel: val }
                            : item
                        )
                      );
                      markDirty();
                    }}
                    placeholder="Price (e.g., $1,200)"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                  />
                </div>

                <input
                  type="text"
                  maxLength={200}
                  value={pkg.deliverables}
                  onChange={(event) => {
                    const val = event.target.value;
                    setRatePackages((prev) =>
                      prev.map((item) =>
                        item.id === pkg.id
                          ? { ...item, deliverables: val }
                          : item
                      )
                    );
                    markDirty();
                  }}
                  placeholder="What's included (e.g., 60s YouTube mid-roll + pinned link)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#111111] focus:border-[#2563EB] focus:outline-none"
                />

                <input
                  type="text"
                  maxLength={300}
                  value={pkg.description}
                  onChange={(event) => {
                    const val = event.target.value;
                    setRatePackages((prev) =>
                      prev.map((item) =>
                        item.id === pkg.id
                          ? { ...item, description: val }
                          : item
                      )
                    );
                    markDirty();
                  }}
                  placeholder="Short note (optional)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#64646A] focus:border-[#2563EB] focus:outline-none"
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 4: Past Brand Work */}
      <section className="card-soft space-y-5 p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-[-0.02em] text-[#111111]">
              4. Past Brand Work
            </h2>
            <p className="mt-0.5 text-xs text-[#64646A]">
              Show off favorite brand partnerships—even without a cover photo,
              your accent color tile looks crisp.
            </p>
          </div>

          <button
            type="button"
            disabled={pastCollabs.length >= 12}
            onClick={() => {
              setPastCollabs((prev) => [
                ...prev,
                {
                  id: createId("collab"),
                  brandName: "",
                  title: "",
                  format: "YouTube Integration",
                  accentColor:
                    ACCENT_SWATCHES[prev.length % ACCENT_SWATCHES.length].hex,
                  imageUrl: "",
                  link: "",
                },
              ]);
              markDirty();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111111] px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add collab</span>
          </button>
        </div>

        {pastCollabs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-[#64646A]">
            No past collabs showcased yet—add 2 or 3 favorites so brands can see
            your style right away.
          </div>
        ) : (
          <div className="space-y-4">
            {pastCollabs.map((collab, index) => (
              <div
                key={collab.id}
                className="space-y-3 rounded-2xl border border-slate-100 bg-[#F4F6FA]/60 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.05em] text-[#64646A]">
                    COLLAB {index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPastCollabs((prev) =>
                        prev.filter((item) => item.id !== collab.id)
                      );
                      markDirty();
                    }}
                    aria-label={`Remove collab ${index + 1}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#64646A] hover:bg-[#FEE2E2] hover:text-[#EF4444]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={collab.brandName}
                    onChange={(event) => {
                      const val = event.target.value;
                      setPastCollabs((prev) =>
                        prev.map((item) =>
                          item.id === collab.id
                            ? { ...item, brandName: val }
                            : item
                        )
                      );
                      markDirty();
                    }}
                    placeholder="Brand (e.g., Luma Audio)"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={collab.title}
                    onChange={(event) => {
                      const val = event.target.value;
                      setPastCollabs((prev) =>
                        prev.map((item) =>
                          item.id === collab.id
                            ? { ...item, title: val }
                            : item
                        )
                      );
                      markDirty();
                    }}
                    placeholder="Campaign title"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none sm:col-span-2"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    maxLength={50}
                    value={collab.format}
                    onChange={(event) => {
                      const val = event.target.value;
                      setPastCollabs((prev) =>
                        prev.map((item) =>
                          item.id === collab.id
                            ? { ...item, format: val }
                            : item
                        )
                      );
                      markDirty();
                    }}
                    placeholder="Format (e.g., YouTube Integration)"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#111111] focus:border-[#2563EB] focus:outline-none"
                  />
                  <input
                    type="url"
                    value={collab.link ?? ""}
                    onChange={(event) => {
                      const val = event.target.value;
                      setPastCollabs((prev) =>
                        prev.map((item) =>
                          item.id === collab.id ? { ...item, link: val } : item
                        )
                      );
                      markDirty();
                    }}
                    placeholder="Video / post link (optional)"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#111111] focus:border-[#2563EB] focus:outline-none"
                  />
                  <input
                    type="url"
                    value={collab.imageUrl ?? ""}
                    onChange={(event) => {
                      const val = event.target.value;
                      setPastCollabs((prev) =>
                        prev.map((item) =>
                          item.id === collab.id
                            ? { ...item, imageUrl: val }
                            : item
                        )
                      );
                      markDirty();
                    }}
                    placeholder="Cover image URL (optional)"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#111111] focus:border-[#2563EB] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <span className="font-mono text-[10px] uppercase tracking-[0.05em] text-[#64646A]">
                    Tile accent:
                  </span>
                  <div className="flex items-center gap-2">
                    {ACCENT_SWATCHES.map((swatch) => {
                      const selected =
                        (collab.accentColor || "#FDE047") === swatch.hex;
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          title={swatch.label}
                          aria-label={swatch.label}
                          onClick={() => {
                            setPastCollabs((prev) =>
                              prev.map((item) =>
                                item.id === collab.id
                                  ? { ...item, accentColor: swatch.hex }
                                  : item
                              )
                            );
                            markDirty();
                          }}
                          style={{ backgroundColor: swatch.hex }}
                          className={`h-6 w-6 rounded-full border transition-transform ${
                            selected
                              ? "scale-110 border-[#111111] ring-2 ring-[#111111]/25"
                              : "border-[#111111]/20"
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Sticky Save Bar */}
      <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/95 px-5 py-3.5 shadow-[0_14px_40px_rgba(15,23,42,0.12)] backdrop-blur-md">
        <div className="flex items-center gap-2 text-xs font-medium">
          {savedNotice ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#047857]">
              <Check className="h-4 w-4" />
              <span>Saved! Your Live Media Kit is updated.</span>
            </span>
          ) : isDirty ? (
            <span className="text-[#B45309]">You have unsaved changes</span>
          ) : (
            <span className="text-[#64646A]">All changes saved</span>
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(37,99,235,0.18)] hover:bg-[#1D4ED8] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? "Saving..." : "Save Media Kit"}</span>
        </button>
      </div>
    </form>
  );
}

export function MediaKitClient() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["media-kit"],
    queryFn: fetchMediaKit,
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="card-soft h-52 animate-pulse bg-white/80" />
        <div className="card-soft h-72 animate-pulse bg-white/80" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="card-soft p-8 text-center">
        <p className="text-sm font-bold text-[#111111]">
          Couldn&apos;t load your Live Media Kit editor right now.
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-4 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <MediaKitEditorForm
      key={data.mediaKit.updatedAt}
      initialMediaKit={data.mediaKit}
      user={data.user}
    />
  );
}
