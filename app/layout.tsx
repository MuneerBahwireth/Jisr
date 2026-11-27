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
  title: 'جِسر | من طموحك إلى فرصتك',
  description:
    'جِسر، مساحتك للانتقال من التعلّم إلى التجربة. اختبر مهاراتك، طوّر خبرتك، وتواصل مع فرصك القادمة.',
  icons: {
    icon: '/favicon.svg',
  },
  openGraph: {
    title: 'جِسر | من طموحك إلى فرصتك',
    description:
      'جِسر، مساحتك للانتقال من التعلّم إلى التجربة. اختبر مهاراتك، طوّر خبرتك، وتواصل مع فرصك القادمة.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'جِسر | من طموحك إلى فرصتك',
    description:
      'جِسر، مساحتك للانتقال من التعلّم إلى التجربة. اختبر مهاراتك، طوّر خبرتك، وتواصل مع فرصك القادمة.',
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
      className={`${ibmPlexArabic.variable} ${cairo.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#f7f8fa] text-[#26332f] antialiased"
      >
        {children}
      </body>
    </html>
  );
}
