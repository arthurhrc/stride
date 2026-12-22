import type { Metadata } from "next";
import { Figtree, Gabarito } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { Feedback } from "@/components/ui/feedback";
import { themeScript } from "@/components/theme/theme-script";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });
const gabarito = Gabarito({ subsets: ["latin"], variable: "--font-gabarito" });

export const metadata: Metadata = {
  metadataBase: new URL("https://stride-orpin-ten.vercel.app"),
  openGraph: { type: "website", locale: "pt_BR", siteName: "Stride" },
  twitter: { card: "summary_large_image" },
  title: { default: "Stride: gestão ágil para times", template: "%s · Stride" },
  description: "Kanban, Scrum, OKR, Business Canvas e Retrospectiva na mesma ferramenta. Teste sem cadastro.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`h-full ${figtree.variable} ${gabarito.variable}`} suppressHydrationWarning>
      <body className="h-full">
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <ThemeProvider>{children}</ThemeProvider>
        <Feedback />
      </body>
    </html>
  );
}
