import type { Metadata } from 'next';
import { IBM_Plex_Sans_Arabic, Cairo, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-plex-arabic',
  display: 'swap',
});

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-cairo',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'جِسر | Jisr — استبدل شرط الخبرة بدرجة كفاءة عملية موثقة',
  description:
    'منصة جِسر لتقييم الكفاءة العملية وإثبات المهارة عبر اختبارات متجددة ودفاع فوري عن الكود ودرجة Skill Score موثقة للشركات — هاكاثون شِراع 2026.',
  openGraph: {
    title: 'جِسر | Jisr — منصة إثبات الكفاءة العملية',
    description:
      'استبدل شرط الخبرة السابقة بدرجة كفاءة عملية موثقة (Skill Score) — هاكاثون شِراع 2026.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'جِسر | Jisr — منصة إثبات الكفاءة العملية',
    description:
      'استبدل شرط الخبرة السابقة بدرجة كفاءة عملية موثقة (Skill Score).',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`dark ${ibmPlexArabic.variable} ${cairo.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#0B1120] text-[#F8FAFC] font-sans antialiased selection:bg-[#38BDF8]/30 selection:text-[#F8FAFC]"
      >
        {children}
      </body>
    </html>
  );
}
