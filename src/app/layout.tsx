import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#162032",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "POS Eben Ezer — Punto de Venta Comercial & Café Bistró",
  description: "Sistema de Punto de Venta Rápido y Control de Caja para Café Bistró",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Eben Ezer POS",
  },
  icons: {
    icon: "/icon-192.png",
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="h-full flex flex-col bg-[#EDF1F6] text-[#0F172A] overflow-hidden font-sans">
        {children}
      </body>
    </html>
  );
}
