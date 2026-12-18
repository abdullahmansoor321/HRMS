import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Spectral } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { Toaster } from "sonner";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const spectral = Spectral({
  variable: "--font-display",
  weight: ["500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Cohesance — Workforce Management",
  description: "Enterprise workforce attendance, review, and operations platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${spectral.variable} ${jetbrainsMono.variable} antialiased font-sans flex flex-col min-h-screen bg-background text-foreground`}
      >
        <div className="relative flex-1 flex flex-col">
          <Providers>
            {children}
            <Toaster richColors position="bottom-right" />
          </Providers>
        </div>
      </body>
    </html>
  );
}
