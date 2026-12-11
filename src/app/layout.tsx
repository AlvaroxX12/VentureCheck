import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "VentureCheck | Auditor de Ideas de Negocio y Pitch Decks con IA",
  description:
    "Somete tu idea de negocio o Pitch Deck al análisis de un inversor de capital riesgo. Detecta fallos de mercado, riesgos de monetización y obtén un plan de validación en 7 días.",
  manifest: "/manifest.json",
  openGraph: {
    title: "VentureCheck | Simulador de Inversor y Auditoría de Startups",
    description:
      "Evalúa la viabilidad de tu startup o Pitch Deck en segundos antes de invertir tiempo y dinero.",
    locale: "es_ES",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className={`${inter.className} antialiased bg-slate-50 text-slate-900`}>
        {children}
      </body>
    </html>
  );
}