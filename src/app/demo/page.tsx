import type { Metadata } from "next";
import { DemoSandboxClient } from "@/components/demo/demo-sandbox-client";

export const metadata: Metadata = {
  title: "Live Interactive Demo — Fullcut",
  description:
    "Explore Maya Creates' full Fullcut creator workspace: brand deals, AI contract checker, 0%-cut invoices, ad rights tracker, live media kit themes, and brand approval portal.",
};

export default function DemoPage() {
  return <DemoSandboxClient />;
}
