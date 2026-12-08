import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "react-hot-toast";
import "./globals.css";
import Chatbot from "./components/chatbot/page";
import BrowserPolyfills from "./components/browser-polyfills";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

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
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
        <BrowserPolyfills />
        <Toaster position="top-right" />
        <Chatbot />
      </body>
    </html>
  );
}
