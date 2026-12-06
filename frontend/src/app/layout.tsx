import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";

import BodyClient from "./BodyClient";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Clasificador CNO · ENAHO",
  description: "Clasificación de ocupaciones de la ENAHO según el CNO-2015.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es-PE">
      <body className={`${outfit.variable} font-sans antialiased`}>
        <BodyClient>{children}</BodyClient>
      </body>
    </html>
  );
}
