import "./globals.css";
import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { ModalProvider } from "./context/ModalContext";
import AuditModal from "./components/AuditModal";
import SidePanel from "./components/SidePanel";
import RouteResetGuard from "./components/RouteResetGuard";

const jakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Netavise | Digital Services for Local Business",
  description: "We give great local businesses a digital presence.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${jakartaSans.variable} ${jetbrainsMono.variable} scroll-smooth scroll-pt-28`}
      suppressHydrationWarning
    >
      <body className="font-sans bg-[#050505] text-white antialiased" suppressHydrationWarning>
        <RouteResetGuard />
        <ModalProvider>
          {children}
          <AuditModal />
          <SidePanel />
        </ModalProvider>

        <script
  type="application/ld+json"
  dangerouslySetInnerHTML={{
    __html: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ProfessionalService',
      name: 'Netavise',
      url: 'https://netavise.com',
      areaServed: 'Freeport, NY',
      description:
        'Digital presence, review routing, CRM hosting, and back-office automation for local businesses.',
    }),
  }}
/>
      </body>
    </html>
  );
}