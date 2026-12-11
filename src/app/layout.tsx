import type { Metadata } from "next";
import {
  Instrument_Serif,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  variable: "--font-serif",
});

function resolveMetadataBase(): URL {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!raw) return new URL("http://localhost:3000");
  try {
    return new URL(raw);
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: {
    default: "Fullcut — Keep 100% of Your Brand Deals",
    template: "%s | Fullcut",
  },
  description:
    "Your brand deals, plain-English contract checker, live media kit, and invoice reminders in one calm workspace—with 0% commission on your earnings.",
  openGraph: {
    type: "website",
    siteName: "Fullcut",
    title: "Fullcut — Keep 100% of Your Brand Deals",
    description:
      "Brand deals, plain-English contract scans, live media kit, and 0%-cut invoice reminders built for solo YouTubers and UGC creators.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Fullcut — Keep 100% of Your Brand Deals",
    description:
      "Brand deals, plain-English contract scans, live media kit, and 0%-cut invoice reminders built for solo YouTubers and UGC creators.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${jetBrainsMono.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full overflow-x-clip bg-[#FAF9F6] font-sans text-[#111111] selection:bg-[#FDE047] selection:text-[#111111]">
        {children}
      </body>
    </html>
  );
}
