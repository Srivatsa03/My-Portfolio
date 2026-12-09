import type { Metadata } from "next";
import { ThemeProvider } from "@/components/theme-provider";
import { Geist, Geist_Mono, Pacifico } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { data } from "@/data/data";
import { LiquidWallpaper } from "@/components/layout/liquid-wallpaper";
import { LiquidLens } from "@/components/layout/liquid-lens";
import { Analytics } from "@vercel/analytics/next";
import { VisitPing } from "@/components/layout/visit-ping";
import { CommandPalette } from "@/components/command-palette/command-palette";
import { getAllPosts } from "@/lib/blog";
import { getAllProjects } from "@/lib/projects";
import { ViewTransitions } from "next-view-transitions";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const pacifico = Pacifico({
  variable: "--font-script",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.skamballa.dev"),
  title: "Srivatsa Kamballa - AI Engineer",
  description:
    "Srivatsa Kamballa is an AI engineer who builds AI agents and the evals that prove they work, with 10 merged PRs in LiteLLM, LlamaIndex, Pydantic and Haystack and a first-author ICSE 2027 paper.",
  icons: {
    icon: [
      { url: "/logo/logo.svg", type: "image/svg+xml" },       
      { url: "/favicon-196.png", sizes: "32x32", type: "image/png" },
      // { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon.ico" },
    ],
    apple: [{ url: "/apple-icon-180.png", sizes: "180x180" }],
  },
  openGraph: {
    type: "website",
    url: "https://www.skamballa.dev",
    title: "Srivatsa Kamballa — AI Engineer",
    description: "I build AI agents, and the evals that prove they work.",
    siteName: "Srivatsa Kamballa",
  },
  twitter: {
    card: "summary_large_image",
    title: "Srivatsa Kamballa — AI Engineer",
    description: "I build AI agents, and the evals that prove they work.",
  },
  verification: {
    google: "XjOVowaYeXPGOuauCGbzaWu3p6w6R0aIZ4PubUq8i-4",
  },
  alternates: {
    types: {
      "application/rss+xml": "/feed.xml",
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const palettePosts = getAllPosts().map((p) => ({
    slug: p.slug,
    title: p.title,
    description: p.description,
    date: p.date,
  }));
  const paletteProjects = getAllProjects().map((p) => ({
    slug: p.slug,
    title: p.title,
    tagline: p.tagline,
  }));

  return (
    <ViewTransitions>
      <html lang="en" suppressHydrationWarning>
        <body
          className={`${geistSans.variable} ${geistMono.variable} ${pacifico.variable} antialiased relative`}
        >
          {/* Dark only. A fresh storage key, so a light choice saved before
              can't come back through the logo or the globe. */}
          <ThemeProvider attribute="class" defaultTheme="dark" forcedTheme="dark" enableSystem={false} storageKey="theme-dark">
            <LiquidWallpaper />
            <LiquidLens />
            <Navbar navItems={data.nav} />
            <CommandPalette posts={palettePosts} projects={paletteProjects} />
            {children}
            <Footer />
          </ThemeProvider>
          <Analytics />
          <VisitPing />
        </body>
      </html>
    </ViewTransitions>
  );
}
