import { getGuideData, getSortedGuidesData } from '@/lib/guide';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import Link from 'next/link';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const guideData = getGuideData(slug);

  if (!guideData) {
    return {};
  }

  const imageUrl = guideData.thumbnail || 'https://moa-tips.com/images/og-thumbnail.jpg';

  return {
    title: `${guideData.title} | 모아팁스`,
    description: guideData.summary,
    alternates: {
      canonical: `https://moa-tips.com/guide/${slug}/`,
    },
    openGraph: {
      title: guideData.title,
      description: guideData.summary,
      type: 'article',
      publishedTime: guideData.date,
      url: `https://moa-tips.com/guide/${slug}/`,
      siteName: '모아팁스',
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: guideData.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: guideData.title,
      description: guideData.summary,
      images: [imageUrl],
    },
  };
}

export async function generateStaticParams() {
  const guides = getSortedGuidesData();
  return guides.map((guide) => ({
    slug: guide.slug,
  }));
}

export default async function GuideDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const guideData = getGuideData(resolvedParams.slug);

  if (!guideData) {
    notFound();
  }

  // 추천 포스트 4개 (현재 글 제외)
  const allGuides = getSortedGuidesData();
  const recommendedGuides = allGuides.filter(g => g.slug !== guideData.slug).slice(0, 4);

  // 목차(TOC) 추출 (## h2 태그 기반)
  const headings = Array.from(guideData.content.matchAll(/^##\s+(.+)$/gm)).map(match => match[1]);

  return (
    <article className="min-h-screen bg-[#F8FAFC] pb-20">
      {/* 구조화 데이터: Article & BreadcrumbList */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              '@context': 'https://schema.org',
              '@type': 'Article',
              headline: guideData.title,
              datePublished: guideData.date,
              description: guideData.summary,
              image: guideData.thumbnail || 'https://moa-tips.com/images/og-thumbnail.jpg',
              author: { '@type': 'Organization', name: '모아팁스' },
              publisher: { '@type': 'Organization', name: '모아팁스' },
            },
            {
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: '홈', item: 'https://moa-tips.com/' },
                { '@type': 'ListItem', position: 2, name: '유용한 정보 Hub', item: 'https://moa-tips.com/guide/' },
                { '@type': 'ListItem', position: 3, name: guideData.title, item: `https://moa-tips.com/guide/${guideData.slug}/` },
              ],
            },
          ]),
        }}
      />
      {/* 1. 상단 인트로 / 헤더 영역 */}
      <header className="bg-white border-b border-slate-200 pt-12 pb-16 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-block px-3 py-1 bg-cyan-50 text-cyan-600 rounded-full text-sm font-bold mb-6">
            {guideData.category}
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 leading-tight mb-6 break-keep">
            {guideData.title}
          </h1>
          <div className="flex items-center justify-center gap-4 text-sm text-slate-500 font-medium">
            <span>모아팁스 에디터</span>
            <span className="w-1 h-1 rounded-full bg-slate-300"></span>
            <span>{guideData.date}</span>
          </div>
        </div>
      </header>

      {/* 2. 본문 컨텐츠 영역 */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white rounded-[32px] p-6 sm:p-12 shadow-sm border border-slate-100">
          
          {/* 요약 박스 */}
          <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-6 mb-8">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-blue-600 font-black">💡 핵심 요약</span>
            </div>
            <p className="text-slate-700 font-medium leading-relaxed">
              {guideData.summary}
            </p>
          </div>

          {/* 자동 목차(TOC) 박스 */}
          {headings.length > 0 && (
            <nav aria-label="본문 목차" className="bg-slate-50 border border-slate-200/80 rounded-2xl p-6 mb-10">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-slate-800 font-black text-base">📑 이 글의 핵심 목차</span>
              </div>
              <ol className="space-y-2 text-sm sm:text-[15px] font-bold text-slate-600">
                {headings.map((heading, idx) => (
                  <li key={idx}>
                    <a
                      href={`#section-${idx}`}
                      className="hover:text-cyan-600 transition-colors flex items-center gap-2"
                    >
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-cyan-100 text-cyan-700 text-xs font-black shrink-0">
                        {idx + 1}
                      </span>
                      <span className="break-keep">{heading}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}


          {/* 마크다운 렌더링 영역 */}
          <div className="prose prose-lg prose-slate max-w-none 
            prose-headings:font-black prose-headings:text-slate-900 
            prose-h2:text-2xl prose-h2:mt-12 prose-h2:mb-6 prose-h2:pb-2 prose-h2:border-b prose-h2:border-slate-100
            prose-p:text-slate-700 prose-p:leading-loose prose-p:mb-6
            prose-a:text-cyan-600 prose-a:font-bold prose-a:no-underline hover:prose-a:text-cyan-700 hover:prose-a:underline
            prose-strong:text-slate-900 prose-strong:font-black
            prose-ul:my-6 prose-li:my-2
            prose-table:w-full prose-table:border-collapse prose-table:my-8
            prose-th:bg-slate-50 prose-th:p-4 prose-th:text-left prose-th:text-sm prose-th:font-bold prose-th:text-slate-700 prose-th:border prose-th:border-slate-200
            prose-td:p-4 prose-td:text-sm prose-td:text-slate-600 prose-td:border prose-td:border-slate-200
            prose-img:rounded-2xl prose-img:shadow-sm prose-img:w-full
            [&>details]:bg-slate-50 [&>details]:border [&>details]:border-slate-200 [&>details]:rounded-2xl [&>details]:mb-4 [&>details]:overflow-hidden
            [&>details>summary]:bg-white [&>details>summary]:font-bold [&>details>summary]:text-slate-900 [&>details>summary]:p-4 [&>details>summary]:cursor-pointer [&>details>summary]:list-none
            [&>details[open]>summary]:border-b [&>details[open]>summary]:border-slate-200 [&>details>summary::-webkit-details-marker]:hidden
            [&>details>.faq-content]:p-4 [&>details>.faq-content]:text-slate-700 [&>details>.faq-content]:text-[15px] [&>details>.faq-content]:leading-relaxed
          ">
            <ReactMarkdown 
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeRaw]}
              components={{
                h2: ({ node, children, ...props }) => {
                  const text = String(children);
                  const idx = headings.findIndex((h) => h.trim() === text.trim());
                  const idAttr = idx !== -1 ? `section-${idx}` : undefined;
                  return (
                    <h2 id={idAttr} className="scroll-mt-24" {...props}>
                      {children}
                    </h2>
                  );
                },
              }}
            >
              {guideData.content}
            </ReactMarkdown>
          </div>

          {/* 해시태그 영역 */}
          {guideData.tags && guideData.tags.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-2">
              {guideData.tags.map((tag) => (
                <span key={tag} className="px-4 py-2 bg-slate-800 text-white text-[15px] font-bold rounded-full shadow-sm">
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* 1분 맞춤 지원금 자가진단 유도 박스 (메인 A안 연결) */}
          <div className="mt-10 bg-gradient-to-r from-teal-50 via-cyan-50 to-emerald-50 border border-teal-200/80 rounded-2xl p-6 sm:p-8 text-center shadow-sm">
            <h3 className="text-lg sm:text-xl font-black text-teal-950 mb-2">
              💰 내가 받을 수 있는 정부·수도권 지원금, 놓치고 있지 않나요?
            </h3>
            <p className="text-slate-600 font-medium mb-6 text-sm sm:text-base break-keep">
              복잡한 공고문을 일일이 찾을 필요 없이, 1분 자가진단으로 내 조건에 딱 맞는 지원금과 혜택을 바로 확인해 보세요.
            </p>
            <Link
              href="/#benefits"
              className="inline-flex items-center justify-center px-8 py-4 bg-teal-500 hover:bg-teal-600 text-white rounded-full font-black text-base sm:text-lg shadow-lg shadow-teal-100 transition-all hover:-translate-y-0.5"
            >
              1분 만에 내 맞춤 지원금 찾기 <span className="ml-2">→</span>
            </Link>
          </div>

          {/* 카카오톡 채널 추가 유도 배너 */}
          <div className="mt-6 bg-[#FEE500]/10 border border-[#FEE500]/30 rounded-2xl p-6 sm:p-8 text-center shadow-sm">
            <h3 className="text-lg sm:text-xl font-black text-slate-900 mb-2">
              새로운 지원금·청약·절세 꿀팁, 놓치면 아쉽잖아요! 🥲
            </h3>
            <p className="text-slate-600 font-medium mb-6 text-sm sm:text-base break-keep">
              카카오톡 채널을 추가해 두시면 마감 임박 지원금과 돈이 되는 생활 가이드를 매주 편하게 받아보실 수 있습니다.
            </p>
            <a
              href="http://pf.kakao.com/_CrWxjX?from=qr"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-[#FEE500] hover:bg-[#F4DC00] text-[#381E1F] font-extrabold px-6 py-3 rounded-full shadow-sm transition-all hover:scale-105"
            >
              <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 3c-5.5 0-10 3.5-10 7.8 0 2.8 1.8 5.3 4.5 6.6-.2.6-1 3.5-1.1 3.9-.1.4.1.4.3.2.3-.2 4-2.7 4.7-3.1 1.1.2 2.2.3 3.3.3 5.5 0 10-3.5 10-7.8S17.5 3 12 3z" />
              </svg>
              무료로 카톡 혜택 알림 받기
            </a>
          </div>

          {/* 목록으로 돌아가기 */}
          <div className="mt-8 pt-6 border-t border-slate-100 flex justify-center">
            <Link
              href="/guide"
              className="text-cyan-600 hover:text-cyan-700 font-bold flex items-center gap-2 transition-colors"
            >
              <span>←</span> 유용한 정보 Hub 목록으로 돌아가기
            </Link>
          </div>
        </div>
      </div>

      {/* 3. 추천 포스팅 (하단 4열 카드뷰) */}
      {recommendedGuides.length > 0 && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 border-t border-slate-200 mt-8">
          <h3 className="text-2xl font-black text-slate-900 mb-8">추천 포스팅</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recommendedGuides.map((guide) => (
              <Link 
                key={guide.slug} 
                href={`/guide/${guide.slug}`}
                className="group flex flex-col bg-slate-900 rounded-[20px] overflow-hidden shadow-sm hover:shadow-xl transition-all hover:-translate-y-1 relative aspect-[4/3] border border-slate-100"
              >
                <img 
                  src={guide.thumbnail || 'https://images.unsplash.com/photo-1432821596592-e2c18b78144f?auto=format&fit=crop&w=800&q=80'} 
                  alt={guide.title}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-70"
                />
                
                {/* 하단 어두운 그라디언트 */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent"></div>

                <div className="absolute inset-0 p-4 flex flex-col justify-end">
                  <div className="text-yellow-400 text-[10px] font-bold mb-1">
                    {guide.category}
                  </div>
                  <h4 className="text-[15px] sm:text-base font-black text-white leading-snug drop-shadow-md line-clamp-2 mb-2 group-hover:text-yellow-200 transition-colors">
                    {guide.title}
                  </h4>
                  <div className="flex justify-between items-center mt-auto">
                    <span className="text-xs text-slate-300 font-medium">{guide.date}</span>
                    <span className="bg-orange-500 text-white text-[10px] px-2 py-1 rounded-full font-bold">
                      자세히보기 &gt;
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
