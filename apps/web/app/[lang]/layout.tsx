import type { Metadata, Viewport } from 'next';
import { Cinzel, Cormorant_Garamond, Inter } from 'next/font/google';
import { colors } from '@gdc/shared';
import { LangProvider } from '@/components/lang-provider';
import { getT } from '@/lib/i18n';
import './globals.css';

const cinzel = Cinzel({ subsets: ['latin'], weight: ['600'], variable: '--font-title' });
const cormorant = Cormorant_Garamond({ subsets: ['latin'], weight: ['500'], style: ['normal', 'italic'], variable: '--font-body' });
const inter = Inter({ subsets: ['latin'], variable: '--font-ui' });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: { default: t.brand, template: `%s | ${t.brand}` }, description: t.tagline };
}
export const viewport: Viewport = { themeColor: colors.night };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang } = await getT();
  const palette = Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v])) as React.CSSProperties;
  return (
    <html lang={lang} className={`${cinzel.variable} ${cormorant.variable} ${inter.variable}`} style={palette}>
      <body><LangProvider lang={lang}>{children}</LangProvider></body>
    </html>
  );
}
