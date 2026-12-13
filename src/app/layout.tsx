import type { Metadata, Viewport } from "next";
import "./globals.css";
import { inter, jetbrainsMono, editorial } from "@/lib/fonts";

const basePath = process.env.NODE_ENV === "production" ? "/chat-stats" : "";
const isProduction = process.env.NODE_ENV === "production";

// Enforced in the browser: the page may only talk to its own origin, so chat
// contents physically cannot be sent anywhere else.
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join("; ");

// Runs before paint so there's no flash of the wrong theme.
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("theme");var d=t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;

export const metadata: Metadata = {
  title: "Chat Stats — your group chat, decoded",
  description:
    "Private, on-device analytics for WhatsApp and Telegram chats: awards, heatmaps, reply speed, who-talks-to-whom, word trends and a shareable Wrapped story.",
  applicationName: "Chat Stats",
  icons: { icon: `${basePath}/icon.svg` },
  manifest: `${basePath}/manifest.webmanifest`,
  openGraph: {
    title: "Chat Stats — your group chat, decoded",
    description:
      "Private, on-device analytics for WhatsApp and Telegram chats.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf8f2" },
    { media: "(prefers-color-scheme: dark)", color: "#141525" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {isProduction ? (
          <meta
            httpEquiv="Content-Security-Policy"
            content={CONTENT_SECURITY_POLICY}
          />
        ) : null}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} ${editorial.variable}`}
      >
        {children}
      </body>
    </html>
  );
}
