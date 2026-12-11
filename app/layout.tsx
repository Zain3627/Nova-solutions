import type { Metadata } from "next";
import { Geist, Saira } from "next/font/google";
import "./globals.css";

// Headlines: Saira heavy italic. Body text: Geist (Website.pdf decision 19).
const saira = Saira({ subsets: ["latin"], weight: "900", style: "italic", variable: "--font-saira" });
const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const metadata: Metadata = {
  title: "Nova Solution — Football Data Workspace",
  description: "Explore player statistics or access your club workspace.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${saira.variable} ${geist.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var m=document.cookie.match(/(?:^|; )nova-theme=(dark|light)/);var t=m?m[1]:'dark';document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t}catch(e){}})()`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
