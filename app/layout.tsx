import type { Metadata } from "next";
import { Toaster } from "react-hot-toast";
import "./globals.css";
import Chatbot from "./components/chatbot/page";
import BrowserPolyfills from "./components/browser-polyfills";

export const metadata: Metadata = {
  title: "ACE-SPED UNN - Africa Centre of Excellence for Sustainable Power and Energy Development",
  description: "Join a community of innovators, researchers, and leaders. Experience world-class education that transforms lives and shapes the future at AcademiaHub.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {/* next/font/google fails under Turbopack — load Geist via CSS instead */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Geist:wght@100..900&family=Geist+Mono:wght@100..900&display=swap"
        />
        {children}
        <BrowserPolyfills />
        <Toaster position="top-right" />
        <Chatbot />
      </body>
    </html>
  );
}
