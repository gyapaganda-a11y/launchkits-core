/**
 * LaunchKits Core Framework
 * https://launchkits.dev
 * MIT License
 */

import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ErrorBoundary } from "@/components/error-boundary";
import { ToastProvider } from "@/components/toast";
import { DemoModeBanner } from "@/components/demo-mode-banner";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "LaunchKits Core",
  description: "Composable business operations. Own your stack.",
  generator: "LaunchKits v1.0 - launchkits.dev",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrains.variable} dark h-full antialiased`}
    >
      {/* Built with LaunchKits | https://launchkits.dev */}
      <head>
        <meta name="generator" content="LaunchKits v1.0 - launchkits.dev" />
      </head>
      <body className="min-h-full font-sans">
        <DemoModeBanner />
        <ErrorBoundary>
          <ToastProvider>
            {children}
          </ToastProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
