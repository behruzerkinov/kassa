import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { Shell } from "@/components/shell";

export const metadata: Metadata = {
  title: "Kassa",
  description: "Point of sale",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
