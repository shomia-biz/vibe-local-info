"use client";

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import BackButton from '@/components/BackButton';

interface FortuneCardData {
  type: string;
  general: string;
  money_luck?: string;
  work_love_luck?: string;
  lucky_item: string;
  lucky_color?: string;
  coupang_url?: string;
  coupang_urls?: string[];
}

interface FortuneData {
  date: string;
  cards?: FortuneCardData[];
}

interface ZodiacSign {
  name: string;
  icon: string;
  years: string;
  color: string;
}

const ZODIAC_SIGNS: ZodiacSign[] = [
  { name: '쥐띠', icon: '🐭', years: '60 · 72 · 84 · 96 · 08', color: 'from-slate-500 to-slate-600' },
  { name: '소띠', icon: '🐮', years: '61 · 73 · 85 · 97 · 09', color: 'from-stone-500 to-stone-600' },
  { name: '호랑이띠', icon: '🐯', years: '62 · 74 · 86 · 98 · 10', color: 'from-orange-400 to-orange-600' },
  { name: '토끼띠', icon: '🐰', years: '63 · 75 · 87 · 99 · 11', color: 'from-pink-400 to-pink-600' },
  { name: '용띠', icon: '🐲', years: '64 · 76 · 88 · 00 · 12', color: 'from-emerald-400 to-emerald-600' },
  { name: '뱀띠', icon: '🐍', years: '65 · 77 · 89 · 01 · 13', color: 'from-green-500 to-green-600' },
  { name: '말띠', icon: '🐴', years: '66 · 78 · 90 · 02 · 14', color: 'from-amber-400 to-amber-600' },
  { name: '양띠', icon: '🐑', years: '67 · 79 · 91 · 03 · 15', color: 'from-zinc-500 to-zinc-600' },
  { name: '원숭이띠', icon: '🐵', years: '68 · 80 · 92 · 04 · 16', color: 'from-red-400 to-red-600' },
  { name: '닭띠', icon: '🐔', years: '69 · 81 · 93 · 05 · 17', color: 'from-yellow-500 to-amber-600' },
  { name: '개띠', icon: '🐶', years: '70 · 82 · 94 · 06 · 18', color: 'from-orange-400 to-amber-600' },
  { name: '돼지띠', icon: '🐷', years: '71 · 83 · 95 · 07 · 19', color: 'from-rose-400 to-rose-600' },
];

export default function FortunePage() {
  const [fortuneData, setFortuneData] = useState<FortuneData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedZodiac, setSelectedZodiac] = useState<ZodiacSign | null>(null);
  
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/data/today_fortune.json?t=' + Date.now())
      .then(res => {
        if (!res.ok) throw new Error('Fortune data not found');
        return res.json();
      })
      .then(data => {
        setFortuneData(data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  }, []);

  const handleZodiacClick = (zodiac: ZodiacSign) => {
    setSelectedZodiac(zodiac);
    
    setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 150);
  };

  const getCardForZodiac = (zodiacName: string): FortuneCardData | null => {
    if (!fortuneData || !fortuneData.cards) return null;
    
    const match = fortuneData.cards.find(c => c.type === zodiacName || c.type.includes(zodiacName.replace('띠', '')));
    if (match) return match;
    
    const hash = zodiacName.charCodeAt(0) % fortuneData.cards.length;
    return fortuneData.cards[hash];
  };

  const shareToKakao = () => {
    const shareUrl = 'https://moa-tips.com/fortune/';
    if (typeof window !== 'undefined' && (window as any).Kakao) {
      const Kakao = (window as any).Kakao;
      if (!Kakao.isInitialized()) {
        const appKey = process.env.NEXT_PUBLIC_KAKAO_APP_KEY;
        if (!appKey || appKey === '나중에_입력') {
          navigator.clipboard?.writeText(window.location.href);
          alert('운세 페이지 링크가 복사되었습니다! 카카오톡이나 단톡방에 붙여넣어 공유해 보세요.');
          return;
        }
        Kakao.init(appKey);
      }

      const selectedCard = selectedZodiac ? getCardForZodiac(selectedZodiac.name) : null;
      const shareTitle = selectedZodiac ? `🔮 ${selectedZodiac.icon} ${selectedZodiac.name} 오늘의 운세 결과는?` : '🔮 나의 오늘의 띠별 운세 결과는?';

      const shareDescription = selectedCard && fortuneData
        ? `${fortuneData.date} | ${selectedZodiac?.name}\n${selectedCard.general}`
        : '12지신이 알려주는 오늘의 총운·금전운과 나만의 행운 아이템을 확인해보세요!';

      Kakao.Share.sendDefault({
        objectType: 'feed',
        content: {
          title: shareTitle,
          description: shareDescription,
          imageUrl: 'https://moa-tips.com/images/og-thumbnail.jpg',
          link: {
            mobileWebUrl: shareUrl,
            webUrl: shareUrl,
          },
        },
        buttons: [
          {
            title: '내 운세 확인하러 가기',
            link: {
              mobileWebUrl: shareUrl,
              webUrl: shareUrl,
            },
          },
        ],
      });
    } else if (typeof window !== 'undefined') {
      navigator.clipboard?.writeText(window.location.href);
      alert('운세 페이지 링크가 복사되었습니다! 원하는 곳에 붙여넣어 공유해 보세요.');
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12 min-h-[70vh]">
      <BackButton />
      <div className="text-center mb-8">
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 mb-3 tracking-tight">🔮 오늘의 띠별 운세</h1>
        <p className="text-slate-500 font-medium">나의 띠(출생연도)를 선택하고 오늘의 총운·금전운과 행운 아이템을 확인하세요!</p>
      </div>

      {isLoading ? (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center mt-8">
          <p className="text-slate-500 animate-pulse font-bold">운세 데이터를 불러오는 중입니다...</p>
        </div>
      ) : (
        <>
          {/* 12 Zodiac Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3 sm:gap-4 max-w-4xl mx-auto mb-12">
            {ZODIAC_SIGNS.map((zodiac) => {
              const isSelected = selectedZodiac?.name === zodiac.name;
              return (
                <button
                  key={zodiac.name}
                  onClick={() => handleZodiacClick(zodiac)}
                  className={`flex flex-col items-center justify-center p-4 rounded-3xl transition-all duration-300 ${
                    isSelected 
                      ? `bg-gradient-to-br ${zodiac.color} text-white shadow-xl scale-105 ring-4 ring-indigo-200 border-none` 
                      : 'bg-white text-slate-700 shadow-sm border-2 border-slate-100 hover:shadow-lg hover:-translate-y-1 hover:border-indigo-100'
                  }`}
                >
                  <span className="text-4xl sm:text-5xl mb-1.5 drop-shadow-sm transition-transform duration-300 group-hover:scale-110">{zodiac.icon}</span>
                  <span className={`text-sm sm:text-base font-extrabold ${isSelected ? 'text-white' : 'text-slate-800'}`}>{zodiac.name}</span>
                  <span className={`text-[10px] font-semibold mt-0.5 tracking-tight ${isSelected ? 'text-white/90' : 'text-slate-400'}`}>
                    {zodiac.years}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Result Section */}
          {selectedZodiac && (
            <div ref={resultRef} className="transition-all duration-700 mt-8 max-w-2xl mx-auto transform opacity-100 translate-y-0">
              <div className="bg-white rounded-[2rem] shadow-2xl border border-slate-100 overflow-hidden">
                <div className={`bg-gradient-to-br ${selectedZodiac.color || 'from-indigo-500 to-purple-600'} px-8 py-8 text-center shadow-inner`}>
                  <div className="text-6xl mb-3 drop-shadow-md">{selectedZodiac.icon}</div>
                  <h2 className="text-2xl font-black text-white drop-shadow-sm">{selectedZodiac.name} 오늘의 운세</h2>
                  <p className="text-white/85 text-xs font-semibold mt-1">{selectedZodiac.years}년생</p>
                  <div className="mt-3 inline-block px-4 py-1.5 bg-white/20 rounded-full text-white text-xs font-bold tracking-widest uppercase shadow-sm">
                    {fortuneData?.date}
                  </div>
                </div>
                
                <div className="p-6 sm:p-8">
                  {(() => {
                    const card = getCardForZodiac(selectedZodiac.name);
                    if (!card) return <p className="text-center text-slate-500 font-medium py-10">운세 결과가 없습니다. 다시 시도해주세요.</p>;
                    
                    return (
                      <>
                        {/* 오늘의 총운 */}
                        <div className="mb-6 text-center">
                          <span className="inline-block px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-xs font-extrabold mb-3">
                            ✨ 오늘의 총운
                          </span>
                          <p className="text-lg font-bold text-slate-800 leading-relaxed break-keep">
                            "{card.general}"
                          </p>
                        </div>

                        {/* 세부 운세 (금전·재물운 / 대인·하루 조언) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                          <div className="bg-amber-50/60 border border-amber-100 rounded-2xl p-4 text-left">
                            <div className="flex items-center gap-1.5 text-amber-700 font-black text-sm mb-1.5">
                              <span>💰</span> 금전·재물운
                            </div>
                            <p className="text-slate-700 text-sm font-medium leading-relaxed break-keep">
                              {card.money_luck || '작은 지출을 점검하면 뜻밖의 절약이나 실속 있는 혜택이 눈에 들어오는 날입니다.'}
                            </p>
                          </div>

                          <div className="bg-teal-50/60 border border-teal-100 rounded-2xl p-4 text-left">
                            <div className="flex items-center gap-1.5 text-teal-700 font-black text-sm mb-1.5">
                              <span>🤝</span> 대인·하루 조언
                            </div>
                            <p className="text-slate-700 text-sm font-medium leading-relaxed break-keep">
                              {card.work_love_luck || '가까운 사람에게 먼저 따뜻한 안부를 건네면 기분 좋은 소식과 응원이 돌아옵니다.'}
                            </p>
                          </div>
                        </div>

                        {/* 행운의 아이템 & 행운의 색상 */}
                        <div className="bg-gradient-to-br from-slate-50 to-rose-50/40 rounded-3xl p-6 border border-slate-100 text-center shadow-sm">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <h3 className="text-xs font-black text-slate-400 mb-1.5 tracking-widest uppercase">🍀 오늘의 행운 아이템</h3>
                              <p className="text-xl font-black text-rose-500 drop-shadow-sm">{card.lucky_item}</p>
                            </div>
                            <div className="sm:border-l border-slate-200/70">
                              <h3 className="text-xs font-black text-slate-400 mb-1.5 tracking-widest uppercase">🎨 오늘의 행운 컬러</h3>
                              <p className="text-xl font-black text-indigo-600 drop-shadow-sm">{card.lucky_color || '코랄 핑크 · 네이비'}</p>
                            </div>
                          </div>
                        </div>

                        {/* 메인 A안(맞춤 지원금 찾기) 연결 브릿지 배너 */}
                        <div className="mt-6 bg-gradient-to-r from-teal-50 via-cyan-50 to-emerald-50 border border-teal-200/80 rounded-2xl p-5 text-center shadow-sm">
                          <p className="text-xs font-extrabold text-teal-700 mb-1">💡 오늘의 금전운을 현실로 만드는 가장 확실한 방법!</p>
                          <p className="text-sm font-bold text-slate-700 mb-4 break-keep">
                            놓치고 있는 정부·수도권 지원금이 있는지 1분 만에 조회해 보세요.
                          </p>
                          <Link
                            href="/#benefits"
                            className="inline-flex items-center justify-center w-full sm:w-auto px-6 py-3 bg-teal-500 hover:bg-teal-600 text-white font-black rounded-xl shadow-md shadow-teal-100 transition-all hover:scale-[1.02] text-sm"
                          >
                            💰 1분 만에 내 맞춤 지원금 찾기 →
                          </Link>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>

              <div className="mt-6 flex flex-col items-center gap-3">
                <button
                  onClick={shareToKakao}
                  className="w-full px-6 py-4 bg-[#FEE500] text-[#000000] font-black rounded-xl hover:bg-[#F4DC00] transition-colors shadow-sm flex items-center justify-center gap-3 text-base sm:text-lg"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                    <path d="M12 3c-5.52 0-10 3.52-10 7.86 0 2.8 1.83 5.25 4.65 6.64-.17.65-.63 2.45-.66 2.6-.04.18.06.18.15.12.07-.05 2.1-1.38 2.94-1.95 1.1.2 2.25.32 3.44.32 5.52 0 10-3.52 10-7.86S17.52 3 12 3z" />
                  </svg>
                  카카오톡으로 내 운세 결과 공유하기
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </main>
  );
}
