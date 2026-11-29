import { Metadata } from 'next';

export const metadata: Metadata = {
  title: '오늘의 띠별 운세 | 모아팁스',
  description: '12지신 띠별 오늘의 총운, 금전·재물운, 대인운과 나만의 행운 아이템을 확인해 보세요.',
  openGraph: {
    title: '오늘의 띠별 운세 | 모아팁스',
    description: '12지신 띠별 오늘의 총운, 금전·재물운, 대인운과 나만의 행운 아이템을 확인해 보세요.',
    url: 'https://moa-tips.com/fortune/',
    siteName: '모아팁스',
    type: 'website',
  },
  robots: {
    index: false,
    follow: true,
  },
};

export default function FortuneLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
