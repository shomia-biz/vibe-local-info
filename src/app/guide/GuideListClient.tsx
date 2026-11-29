"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import type { GuideData } from '@/lib/guide';

const CATEGORY_TABS = [
  { id: '전체', label: '전체', match: () => true },
  { id: '지원금·복지', label: '💰 지원금·복지', match: (cat: string) => cat.includes('지원금') || cat.includes('복지') || cat.includes('정책') },
  { id: '부동산·주거', label: '🏠 부동산·주거', match: (cat: string) => cat.includes('부동산') || cat.includes('주거') || cat.includes('청약') },
  { id: '세금·재테크', label: '📊 세금·재테크', match: (cat: string) => cat.includes('세금') || cat.includes('재테크') || cat.includes('금융') },
  { id: '생활·살림꿀팁', label: '💡 생활·살림꿀팁', match: (cat: string) => cat.includes('꿀팁') || cat.includes('살림') || cat.includes('생활') || cat.includes('일반') },
];

export default function GuideListClient({ allGuides }: { allGuides: GuideData[] }) {
  const [selectedTab, setSelectedTab] = useState('전체');

  const activeTabObj = CATEGORY_TABS.find((t) => t.id === selectedTab) || CATEGORY_TABS[0];
  const filteredGuides = allGuides.filter((guide) => activeTabObj.match(guide.category || ''));

  return (
    <div>
      {/* 분야별 카테고리 탭 버튼 */}
      <div className="flex flex-wrap justify-center gap-2 sm:gap-3 mb-10">
        {CATEGORY_TABS.map((tab) => {
          const isActive = selectedTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSelectedTab(tab.id)}
              className={`px-4 py-2.5 rounded-full text-sm font-extrabold transition-all shadow-sm ${
                isActive
                  ? 'bg-cyan-500 text-white shadow-cyan-100 scale-105'
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-cyan-300 hover:text-cyan-600'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {filteredGuides.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl shadow-sm border border-slate-100">
          <p className="text-slate-500 text-lg font-medium">해당 분야에 등록된 가이드가 없습니다.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredGuides.map((guide) => (
            <Link
              key={guide.slug}
              href={`/guide/${guide.slug}`}
              className="group flex flex-col bg-white rounded-[24px] overflow-hidden shadow-sm hover:shadow-xl transition-all hover:-translate-y-1 border border-slate-100"
            >
              {/* 이미지 및 오버레이 텍스트 영역 */}
              <div className="aspect-[4/3] bg-slate-900 overflow-hidden relative">
                <img
                  src={guide.thumbnail || 'https://images.unsplash.com/photo-1432821596592-e2c18b78144f?auto=format&fit=crop&w=800&q=80'}
                  alt={guide.title}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-80"
                />

                {/* 하단 어두운 그라디언트 */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent"></div>

                {/* 텍스트 오버레이 컨텐츠 */}
                <div className="absolute inset-0 p-6 flex flex-col justify-end items-center text-center">
                  <div className="bg-black/50 text-yellow-400 text-xs font-bold px-3 py-1 rounded-md mb-3 border border-yellow-400/30">
                    {guide.category}
                  </div>

                  <h2 className="text-xl sm:text-2xl font-black text-white mb-4 leading-tight drop-shadow-lg break-keep">
                    <span className="text-yellow-400">{guide.title.split(' ')[0]}</span>{' '}
                    {guide.title.split(' ').slice(1).join(' ')}
                  </h2>

                  <div className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold px-6 py-2 rounded-full shadow-lg transition-colors inline-flex items-center gap-1">
                    자세히보기 <span className="text-lg leading-none">›</span>
                  </div>
                </div>
              </div>

              {/* 하단 카드 메타 정보 */}
              <div className="p-5 flex items-center justify-between bg-white">
                <div className="text-sm font-bold text-slate-400">{guide.date}</div>
                <div className="text-sm text-slate-500 line-clamp-1 flex-1 ml-4 text-right">
                  {guide.summary}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
