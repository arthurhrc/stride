import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { Feedback } from "@/components/ui/feedback";
import { themeScript } from "@/components/theme/theme-script";

export const metadata: Metadata = {
  title: { default: "Stride — Work smarter, move faster", template: "%s · Stride" },
  description: "Gestão de projetos moderna para times que querem avançar.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="h-full" suppressHydrationWarning>
      <body className="h-full">
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <ThemeProvider>{children}</ThemeProvider>
        <Feedback />
      </body>
    </html>
  );
}
