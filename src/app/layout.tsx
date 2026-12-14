import type { Metadata, Viewport } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/cormorant-garamond/latin-500-italic.css";
import "@fontsource/caveat/latin-400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Nosso Pequeno Universo", template: "%s · Nosso Pequeno Universo" },
  description: "Entrada privada do álbum.",
  robots: { index: false, follow: false, noarchive: true },
};
export const viewport: Viewport = { themeColor: "#141619" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>
    <a href="#conteudo" className="skip-link">Ir para o conteúdo</a>
    {children}
  </body></html>;
}
