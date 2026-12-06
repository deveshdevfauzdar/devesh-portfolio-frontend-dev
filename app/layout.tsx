import type { Metadata, Viewport } from "next";
import localFont from 'next/font/local';
import "./globals.css";

const soriaFont = localFont({
  src: "../public/soria-font.ttf",
  variable: "--font-soria",
});

const vercettiFont = localFont({
  src: "../public/Vercetti-Regular.woff",
  variable: "--font-vercetti",
});

const SITE_URL = "https://devesh-portfolio-frontend-dev-44y8.vercel.app";
const DESCRIPTION = "Frontend developer and AI automation engineer studying Mathematics at Ramjas College (University of Delhi) and Data Science at IIT Madras. Building immersive web experiences, LLM agents and automations.";

// Paints the saved theme colour before any JS loads, instead of a white page that fades to blue.
// Keep the default in sync with AvailableThemes in app/stores/themeStore.ts.
const THEME_BACKGROUND_SCRIPT = `(function(){try{var c="#0690d4",s=JSON.parse(localStorage.getItem("theme-storage")||"null");if(s&&s.state&&s.state.theme&&s.state.theme.color)c=s.state.theme.color;document.documentElement.style.setProperty("--background",c)}catch(e){document.documentElement.style.setProperty("--background","#0690d4")}})()`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Devesh Dev Fauzdar ✌️",
  description: DESCRIPTION,
  keywords: "Devesh Dev Fauzdar, Frontend Developer, AI Automation Engineer, React Developer, React Native, Next.js, Three.js, TypeScript, JavaScript, Python, AI Agent Developer, LLM, RAG, n8n, Data Science, IIT Madras, Ramjas College, Web Development, Portfolio",
  authors: [{ name: "Devesh Dev Fauzdar" }],
  creator: "Devesh Dev Fauzdar",
  publisher: "Devesh Dev Fauzdar",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    title: "Devesh Dev Fauzdar - Frontend Developer",
    description: DESCRIPTION,
    url: SITE_URL,
    siteName: "Devesh Dev Fauzdar's Portfolio",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Devesh Dev Fauzdar - Frontend Developer",
    description: DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  initialScale: 1,
  minimumScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="overscroll-y-none" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BACKGROUND_SCRIPT }} />
      </head>
      <body
        className={`${soriaFont.variable} ${vercettiFont.variable} font-sans antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
