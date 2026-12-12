export class YouTubeServiceError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "YouTubeServiceError";
    this.status = status;
  }
}

export interface YouTubeChannelStats {
  channelId: string;
  youtubeHandle: string;
  channelTitle: string;
  channelAvatar: string;
  subscribers: number;
  totalViews: number;
  avgViewsLast10: number;
}

export function formatCompactNumber(n: number): string {
  if (!Number.isFinite(n) || n < 0) return "0";
  if (n >= 1_000_000) {
    const formatted = (n / 1_000_000).toFixed(1).replace(/\.0$/, "");
    return `${formatted}M`;
  }
  if (n >= 1_000) {
    const formatted = (n / 1_000).toFixed(1).replace(/\.0$/, "");
    return `${formatted}K`;
  }
  return String(Math.round(n));
}

type ParsedYouTubeQuery =
  | { kind: "id"; value: string }
  | { kind: "forHandle"; value: string }
  | { kind: "forUsername"; value: string };

export function parseYouTubeInput(rawInput: string): ParsedYouTubeQuery {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new YouTubeServiceError(
      400,
      "Enter your YouTube @handle or channel URL first."
    );
  }

  if (trimmed.startsWith("UC") && /^UC[a-zA-Z0-9_-]{20,}$/.test(trimmed)) {
    return { kind: "id", value: trimmed };
  }

  if (trimmed.startsWith("@")) {
    return { kind: "forHandle", value: trimmed };
  }

  if (trimmed.includes("youtube.com") || trimmed.includes("youtu.be")) {
    try {
      const normalizedUrl = trimmed.startsWith("http")
        ? trimmed
        : `https://${trimmed}`;
      const url = new URL(normalizedUrl);
      const parts = url.pathname.split("/").filter(Boolean);

      if (parts[0]?.startsWith("@")) {
        return { kind: "forHandle", value: parts[0] };
      }

      if (parts[0] === "channel" && parts[1]) {
        return { kind: "id", value: parts[1] };
      }

      if (parts[0] === "c" && parts[1]) {
        return { kind: "forHandle", value: `@${parts[1]}` };
      }

      if (parts[0] === "user" && parts[1]) {
        return { kind: "forUsername", value: parts[1] };
      }

      if (parts[0]) {
        return {
          kind: "forHandle",
          value: parts[0].startsWith("@") ? parts[0] : `@${parts[0]}`,
        };
      }
    } catch {
      throw new YouTubeServiceError(
        400,
        "That YouTube link doesn't look quite right. Try pasting https://youtube.com/@yourhandle."
      );
    }
  }

  return { kind: "forHandle", value: `@${trimmed.replace(/^@+/, "")}` };
}

interface YouTubeChannelApiItem {
  id?: string;
  snippet?: {
    title?: string;
    customUrl?: string;
    thumbnails?: {
      high?: { url?: string };
      medium?: { url?: string };
      default?: { url?: string };
    };
  };
  statistics?: {
    subscriberCount?: string;
    viewCount?: string;
  };
  contentDetails?: {
    relatedPlaylists?: {
      uploads?: string;
    };
  };
}

interface YouTubePlaylistItem {
  contentDetails?: {
    videoId?: string;
  };
}

interface YouTubeVideoStatItem {
  statistics?: {
    viewCount?: string;
  };
}

export async function fetchYouTubeChannelStats(
  youtubeInput: string
): Promise<YouTubeChannelStats> {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!apiKey || apiKey === "your-youtube-api-key") {
    throw new YouTubeServiceError(
      503,
      "YouTube sync isn't connected yet—add YOUTUBE_API_KEY to your environment, or enter your numbers manually below."
    );
  }

  const parsed = parseYouTubeInput(youtubeInput);
  const channelParams = new URLSearchParams({
    part: "snippet,statistics,contentDetails",
    key: apiKey,
  });

  if (parsed.kind === "id") {
    channelParams.set("id", parsed.value);
  } else if (parsed.kind === "forUsername") {
    channelParams.set("forUsername", parsed.value);
  } else {
    channelParams.set("forHandle", parsed.value);
  }

  const channelRes = await fetch(
    `https://www.googleapis.com/youtube/v3/channels?${channelParams.toString()}`,
    { cache: "no-store" }
  );

  if (!channelRes.ok) {
    let apiErrorMsg = "";
    try {
      const errBody = (await channelRes.json()) as {
        error?: { message?: string };
      };
      apiErrorMsg = errBody.error?.message ?? "";
    } catch {
      apiErrorMsg = "";
    }

    console.error("[Fullcut YouTube API] Channel lookup failed:", {
      status: channelRes.status,
      reason: apiErrorMsg.slice(0, 300),
    });

    if (channelRes.status === 400 || channelRes.status === 403) {
      throw new YouTubeServiceError(
        503,
        "YouTube Data API v3 isn't enabled or YOUTUBE_API_KEY was rejected. Check Google Cloud Console, or enter your numbers manually below."
      );
    }

    throw new YouTubeServiceError(
      503,
      "YouTube couldn't be reached right now. Try again in a moment, or enter your numbers manually."
    );
  }

  const channelJson = (await channelRes.json()) as {
    items?: YouTubeChannelApiItem[];
  };

  const channel = channelJson.items?.[0];
  if (!channel || !channel.id) {
    throw new YouTubeServiceError(
      404,
      "We couldn't find that YouTube channel. Double-check the @handle or full channel URL."
    );
  }

  const subscribers = Number(channel.statistics?.subscriberCount ?? 0) || 0;
  const totalViews = Number(channel.statistics?.viewCount ?? 0) || 0;
  const channelTitle = channel.snippet?.title?.trim() || "Creator Channel";
  const channelAvatar =
    channel.snippet?.thumbnails?.high?.url ||
    channel.snippet?.thumbnails?.medium?.url ||
    channel.snippet?.thumbnails?.default?.url ||
    "";

  const customUrl = channel.snippet?.customUrl?.trim();
  const youtubeHandle = customUrl
    ? customUrl.startsWith("@")
      ? customUrl
      : `@${customUrl}`
    : parsed.kind === "forHandle"
      ? parsed.value
      : youtubeInput.trim();

  let avgViewsLast10 = 0;
  const uploadsPlaylistId =
    channel.contentDetails?.relatedPlaylists?.uploads;

  if (uploadsPlaylistId) {
    const playlistParams = new URLSearchParams({
      part: "contentDetails",
      maxResults: "10",
      playlistId: uploadsPlaylistId,
      key: apiKey,
    });

    const playlistRes = await fetch(
      `https://www.googleapis.com/youtube/v3/playlistItems?${playlistParams.toString()}`,
      { cache: "no-store" }
    );

    if (playlistRes.ok) {
      const playlistJson = (await playlistRes.json()) as {
        items?: YouTubePlaylistItem[];
      };

      const videoIds = (playlistJson.items ?? [])
        .map((item) => item.contentDetails?.videoId)
        .filter((id): id is string => Boolean(id));

      if (videoIds.length > 0) {
        const videosParams = new URLSearchParams({
          part: "statistics",
          id: videoIds.join(","),
          key: apiKey,
        });

        const videosRes = await fetch(
          `https://www.googleapis.com/youtube/v3/videos?${videosParams.toString()}`,
          { cache: "no-store" }
        );

        if (videosRes.ok) {
          const videosJson = (await videosRes.json()) as {
            items?: YouTubeVideoStatItem[];
          };
          const viewCounts = (videosJson.items ?? [])
            .map((v) => Number(v.statistics?.viewCount ?? 0))
            .filter((n) => Number.isFinite(n) && n >= 0);

          if (viewCounts.length > 0) {
            const totalRecentViews = viewCounts.reduce((sum, n) => sum + n, 0);
            avgViewsLast10 = Math.round(totalRecentViews / viewCounts.length);
          }
        }
      }
    }
  }

  return {
    channelId: channel.id,
    youtubeHandle,
    channelTitle,
    channelAvatar,
    subscribers,
    totalViews,
    avgViewsLast10,
  };
}
