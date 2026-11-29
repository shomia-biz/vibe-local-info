import type { Metadata } from 'next';
import { getSortedGuidesData } from '@/lib/guide';
import GuideListClient from './GuideListClient';

export const metadata: Metadata = {
  title: '유용한 정보 Hub | 모아팁스',
  description: '생활에 힘이 되는 지원금, 부동산, 세금, 문화 등 알짜 꿀팁과 가이드를 한곳에 모았습니다.',
  alternates: {
    canonical: 'https://moa-tips.com/guide/',
  },
  openGraph: {
    title: '유용한 정보 Hub | 모아팁스',
    description: '생활에 힘이 되는 알짜 꿀팁과 가이드를 한곳에 모았습니다.',
    url: 'https://moa-tips.com/guide/',
    siteName: '모아팁스',
    type: 'website',
  },
};

export default function GuideListPage() {
  const allGuides = getSortedGuidesData();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <div className="text-center mb-10">
        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 mb-4 tracking-tight">
          <span className="text-cyan-500">유용한 정보</span> Hub
        </h1>
        <p className="text-lg text-slate-500 font-medium">
          정부 지원금부터 부동산·세금·생활 꿀팁까지 꼭 알아야 할 핵심 가이드를 한곳에 모았습니다.
        </p>
      </div>

      <GuideListClient allGuides={allGuides} />
    </div>
  );
}
