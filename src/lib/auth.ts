import { randomBytes } from "crypto";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { User } from "@/generated/prisma/client";

function buildBaseHandle(email: string, name?: string | null): string {
  const raw = (name || email.split("@")[0] || "creator")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 20);
  return raw.length >= 3 ? raw : `creator${raw}`;
}

async function generateUniqueHandle(
  email: string,
  name?: string | null
): Promise<string> {
  const base = buildBaseHandle(email, name);
  const existing = await prisma.user.findUnique({ where: { handle: base } });
  if (!existing) return base;
  const suffix = randomBytes(2).toString("hex");
  return `${base}${suffix}`;
}

export async function getCurrentUser(): Promise<User | null> {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return null;
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser || !authUser.email) {
    return null;
  }

  const existing = await prisma.user.findUnique({
    where: { authId: authUser.id },
  });

  if (existing) {
    return existing;
  }

  const metaFullName =
    typeof authUser.user_metadata?.full_name === "string"
      ? authUser.user_metadata.full_name
      : undefined;
  const metaName =
    typeof authUser.user_metadata?.name === "string"
      ? authUser.user_metadata.name
      : undefined;
  const metaAvatar =
    typeof authUser.user_metadata?.avatar_url === "string"
      ? authUser.user_metadata.avatar_url
      : null;

  const displayName = metaFullName || metaName || authUser.email.split("@")[0];
  const handle = await generateUniqueHandle(authUser.email, displayName);

  return prisma.user.create({
    data: {
      authId: authUser.id,
      email: authUser.email,
      name: displayName,
      handle,
      avatarUrl: metaAvatar,
      mediaKit: {
        create: {
          headline: "Independent Creator & Storyteller",
          bio: "I partner with thoughtful brands to make honest videos my audience actually enjoys watching.",
        },
      },
    },
  });
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}
