import { getPostData, getSortedPostsData, getActivePostsData, isNoindexPost, isExpiredPost } from '@/lib/posts';
import { getSortedGuidesData } from '@/lib/guide';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import fs from 'fs';
import path from 'path';
import AdBanner from '@/components/AdBanner';
import CoupangBanner from '@/components/CoupangBanner';
import BackButton from '@/components/BackButton';

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostData(slug);

  if (!post) {
    return {};
  }

  // 본문에서 첫 번째 이미지 URL 추출 (없으면 기본 썸네일 사용)
  const imgRegex = /!\[.*?\]\((.*?)\)/;
  const match = post.content.match(imgRegex);
  const imageUrl = match ? match[1] : "https://moa-tips.com/images/og-thumbnail.jpg";

  const noindex = isNoindexPost(post);

  return {
    title: `${post.title} | 모아팁스`,
    description: post.summary,
    robots: {
      index: !noindex,
      follow: true,
    },
    alternates: {
      canonical: `https://moa-tips.com/blog/${slug}/`,
    },
    openGraph: {
      title: post.title,
      description: post.summary,
      type: "article",
      publishedTime: post.date,
      url: `https://moa-tips.com/blog/${slug}/`,
      siteName: "모아팁스",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: post.title,
        }
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.summary,
      images: [imageUrl],
    },
  };
}

export async function generateStaticParams() {
  const posts = getSortedPostsData();
  return posts.map((post) => ({
    slug: post.slug,
  }));
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPostData(slug);

  if (!post) {
    notFound();
  }

  // 먼저 마크다운 파일(Frontmatter)에 지정된 링크가 있는지 확인
  let sourceLink = post.sourceLink || '';
  
  // 명시적으로 'none'이 지정된 경우 출처 칸을 비우고 자동 매칭을 건너뜀
  if (sourceLink === 'none') {
    sourceLink = '';
  } 
  // 마크다운에 링크가 없다면 기존 방식으로 local-info.json에서 매칭 시도 (기존 글 호환용)
  else if (!sourceLink) {
    try {
      const localInfoPath = path.join(process.cwd(), 'public/data/local-info.json');
      if (fs.existsSync(localInfoPath)) {
        const localInfo = JSON.parse(fs.readFileSync(localInfoPath, 'utf8'));
        const allData = [
          ...(localInfo.events || []), ...(localInfo.benefits || []),
          ...(localInfo.cultureEvents || []), ...(localInfo.exhibitionEvents || []),
          ...(localInfo.seoulEvents || []), ...(localInfo.kyeonggiEvents || []), ...(localInfo.incheonEvents || []), ...(localInfo.nationalEvents || []),
          ...(localInfo.seoulCultureEvents || []), ...(localInfo.kyeonggiCultureEvents || []), ...(localInfo.incheonCultureEvents || []), ...(localInfo.nationalCultureEvents || []),
          ...(localInfo.seoulExhibitionEvents || []), ...(localInfo.kyeonggiExhibitionEvents || []), ...(localInfo.incheonExhibitionEvents || []), ...(localInfo.nationalExhibitionEvents || []),
          ...(localInfo.seoulBenefits || []), ...(localInfo.kyeonggiBenefits || []), ...(localInfo.incheonBenefits || []), ...(localInfo.nationalBenefits || [])
        ];
        
        // 제목이나 본문에서 가장 유사한 항목 찾기
        // 1. name이 post.title에 그대로 포함된 경우
        // 2. name의 모든 단어(길이 2 이상)가 post.title에 포함된 경우
        // 3. name의 모든 단어가 본문에 포함된 경우
        const matched = allData.find(item => {
          if (!item.name) return false;
          const nameWithoutSpaces = item.name.replace(/\s/g, '');
          const postTitleWithoutSpaces = post.title.replace(/\s/g, '');
          
          if (postTitleWithoutSpaces.includes(nameWithoutSpaces)) return true;
          
          const words = item.name.split(' ').filter((word: string) => word.length > 1);
          if (words.length > 0 && words.every((word: string) => post.title.includes(word))) return true;
          
          if (words.length > 0 && words.every((word: string) => post.content.includes(word))) return true;
          
          return false;
        });
        
        if (matched) {
          sourceLink = matched.link || '';
        }
      }
    } catch (e) {
      console.error('Failed to load source link:', e);
    }
  }

  // URL 내 &amp; 문자열이 포함된 기존 데이터를 정상 링크로 복구
  if (sourceLink) {
    sourceLink = sourceLink.replace(/&amp;/g, '&').trim();
  }

  const isExpired = isExpiredPost(post);

  return (
    <main className="min-h-screen bg-[#FFFBF7] py-16">
      {/* 구조화 데이터: BlogPosting & BreadcrumbList */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              "@context": "https://schema.org",
              "@type": "BlogPosting",
              "headline": post.title,
              "datePublished": post.date,
              "description": post.summary,
              "author": { "@type": "Organization", "name": "서울 경기 인천 생활 정보" },
              "publisher": { "@type": "Organization", "name": "서울 경기 인천 생활 정보" }
            },
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              "itemListElement": [
                { "@type": "ListItem", "position": 1, "name": "홈", "item": "https://moa-tips.com/" },
                { "@type": "ListItem", "position": 2, "name": "블로그", "item": "https://moa-tips.com/blog/" },
                { "@type": "ListItem", "position": 3, "name": post.title, "item": `https://moa-tips.com/blog/${slug}/` }
              ]
            }
          ])
        }}
      />
      <article className="max-w-3xl mx-auto px-4">
        <BackButton />
        {/* 블로그 본문 */}
        <div className="max-w-none bg-white p-8 sm:p-12 rounded-[2rem] shadow-sm border border-orange-50 text-slate-900 font-sans">
          <header className="mb-8 pb-8 border-b border-slate-100 text-left">
            <div className="inline-block bg-orange-100 text-orange-600 px-4 py-1 rounded-full font-bold mb-4">
              {post.category}
            </div>
            <h1 className="post-title text-3xl sm:text-4xl font-black text-slate-900 mb-6 tracking-tight leading-tight">
              {post.title}
            </h1>
            <div className="flex justify-start items-center gap-4 text-gray-500 font-medium">
              <span>{post.date}</span>
              <span className="text-gray-300">|</span>
              <span className="text-sm">최종 업데이트: {post.date}</span>
            </div>
          </header>

          {/* 종료된 행사·모집 안내 배너 (구 링크 접속자 안내 및 최신 목록 이동 유도) */}
          {isExpired && (
            <div className="mb-8 p-4 sm:p-5 bg-slate-100 border border-slate-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold text-slate-600 mb-0.5">⏰ 종료된 일정 안내</p>
                <p className="text-sm font-bold text-slate-700 break-keep">
                  이 글의 행사·모집 기간이 종료되었습니다. 현재 참여 가능한 최신 지원금과 소식을 확인해 보세요.
                </p>
              </div>
              <Link
                href="/blog"
                className="inline-flex items-center justify-center px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs sm:text-sm font-extrabold rounded-xl transition-all shrink-0 whitespace-nowrap"
              >
                진행 중인 소식 보기 →
              </Link>
            </div>
          )}

          {/* 공식 공고 확인·신청 바로가기 (원문 링크가 있을 때 본문 상단에 바로 노출) */}
          {sourceLink && (
            <div className="mb-8 p-4 sm:p-5 bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200/80 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold text-orange-600 mb-0.5">공식 안내 및 온라인 접수</p>
                <p className="text-sm font-bold text-slate-800 break-keep">
                  세부 모집 일정·제출 서류 확인 및 신청은 공식 페이지에서 바로 진행할 수 있습니다.
                </p>
              </div>
              <a
                href={sourceLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-sm font-extrabold rounded-xl shadow-sm transition-all shrink-0 whitespace-nowrap"
              >
                <span>공식 신청·조회 바로가기</span>
                <span>→</span>
              </a>
            </div>
          )}

          {/* 본문 상단 광고 (타이틀 바로 아래) - 임시 숨김 처리 */}
          {/* <div className="mb-8">
            <AdBanner />
          </div> */}

          <ReactMarkdown 
            remarkPlugins={[remarkGfm]}
            components={{
              p: ({node, ...props}) => <p className="text-base sm:text-lg font-medium text-slate-700 leading-relaxed mb-6 break-keep" {...props} />,
              h2: ({node, ...props}) => <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-8 mb-4 break-keep" {...props} />,
              h3: ({node, ...props}) => <h3 className="text-lg sm:text-xl font-black text-slate-900 mt-6 mb-3 break-keep" {...props} />,
              table: ({node, ...props}) => <div className="overflow-x-auto my-6"><table className="w-full border-collapse border border-slate-100" {...props} /></div>,
              th: ({node, ...props}) => <th className="py-2.5 px-4 bg-slate-50/50 text-left text-slate-500 font-bold text-sm sm:text-base border border-slate-100" {...props} />,
              td: ({node, ...props}) => <td className="py-2.5 px-4 text-slate-900 font-extrabold text-base sm:text-lg border border-slate-100 break-keep" {...props} />,
              ul: ({node, ...props}) => <ul className="list-disc pl-6 mb-6 space-y-2 font-medium text-slate-700 text-base sm:text-lg" {...props} />,
              ol: ({node, ...props}) => <ol className="list-decimal pl-6 mb-6 space-y-2 font-medium text-slate-700 text-base sm:text-lg" {...props} />,
              li: ({node, ...props}) => <li className="break-keep" {...props} />,
              a: ({node, ...props}) => <a className="text-orange-600 hover:underline font-bold" {...props} />
            }}
          >
            {post.content.replace(/\*\*\r?\n/g, '**  \n')}
          </ReactMarkdown>

          {/* 파이썬이 생성한 본문 내 쿠팡 링크 대응용 고정 대가성 문구 (쿠팡 파트너스 등록 전까지 임시 숨김) */}
          {/* <div className="mt-6 text-[11px] text-gray-400 font-medium text-center break-keep">
            이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
          </div> */}
        </div>

        {/* 카카오톡 채널 추가 유도 배너 (게시글 하단) */}
        <div className="mt-8 bg-[#FEE500]/10 border border-[#FEE500]/30 rounded-2xl p-6 sm:p-8 text-center shadow-sm">
          <h3 className="text-lg sm:text-xl font-black text-slate-900 mb-2">
            이 지원금, 신청 기간 놓치면 아쉽잖아요! 🥲
          </h3>
          <p className="text-slate-600 font-medium mb-6 text-sm sm:text-base break-keep">
            카카오톡 친구 추가해 두시면 마감 임박 공고와 새로운 지원금 소식을 매주 카톡으로 편하게 받아보실 수 있습니다.
          </p>
          <a 
            href="http://pf.kakao.com/_CrWxjX?from=qr" 
            target="_blank" 
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 bg-[#FEE500] hover:bg-[#F4DC00] text-[#381E1F] font-extrabold px-6 py-3 rounded-full shadow-sm transition-all hover:scale-105"
          >
            <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 3c-5.5 0-10 3.5-10 7.8 0 2.8 1.8 5.3 4.5 6.6-.2.6-1 3.5-1.1 3.9-.1.4.1.4.3.2.3-.2 4-2.7 4.7-3.1 1.1.2 2.2.3 3.3.3 5.5 0 10-3.5 10-7.8S17.5 3 12 3z"/>
            </svg>
            무료로 카톡 알림 받기
          </a>
        </div>

        {/* 광고 영역 - 임시 숨김 처리 */}
        {/* <AdBanner /> */}
        {/* <CoupangBanner /> */} {/* 쿠팡 파트너스 등록 전까지 임시 숨김 */}

        {/* 하단 네비게이션 (대안 B) */}
        <div className="mt-8 pt-6 border-t border-orange-100 flex justify-center">
          <Link 
            href="/blog" 
            className="text-orange-600 hover:text-orange-700 font-bold flex items-center gap-2 transition-colors"
          >
            <span>←</span> 목록으로 돌아가기
          </Link>
        </div>

        {/* 출처 및 AI 안내 영역 (E-E-A-T 강화) */}
        <div className="mt-8 bg-gray-50 p-6 rounded-2xl border border-gray-100">
          {sourceLink ? (
            <div className="mb-4 pb-4 border-b border-gray-200">
              <span className="block text-sm font-bold text-gray-500 mb-1">🔗 원문 출처</span>
              <a 
                href={sourceLink} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-orange-600 hover:underline break-all text-sm"
              >
                {sourceLink}
              </a>
            </div>
          ) : (
            process.env.NODE_ENV === 'development' && (
              <div className="mb-4 pb-4 border-b border-red-200">
                <div className="bg-red-50 text-red-600 p-4 rounded-lg border border-red-200">
                  <p className="font-bold mb-1">⚠️ [관리자 전용] 원문 출처 매칭 실패</p>
                  <p className="text-sm">현재 개발 모드에서만 보이는 알림입니다. <code>local-info.json</code>에서 이 글과 일치하는 항목을 찾지 못했거나 링크가 없습니다. 데이터를 확인해 주세요.</p>
                </div>
              </div>
            )
          )}
          <div className="text-sm text-gray-500 leading-relaxed">
            <p className="font-semibold mb-1">📌 데이터 출처 및 안내</p>
            <p>
              이 글은 공공데이터포털(<a href="https://www.data.go.kr/" target="_blank" rel="nofollow noopener noreferrer" className="underline">data.go.kr</a>) 및 지자체 공식 공고를 바탕으로 읽기 쉽게 정리한 정보입니다. 
              <br />세부 일정이나 신청 조건은 위 원문 출처 링크를 통해 한 번 더 확인해 주시기 바랍니다.
            </p>
          </div>
        </div>

        {/* 태그 목록 */}
        <div className="mt-8 flex flex-wrap gap-2 justify-center">
          {post.tags.map((tag) => (
            <span key={tag} className="px-4 py-2 bg-slate-800 text-white text-[15px] font-bold rounded-full shadow-sm">
              #{tag}
            </span>
          ))}
        </div>

        {/* 관련 최신 글 목록 (SEO 내부 링크 강화) */}
        <div className="mt-12 pt-8 border-t border-slate-200">
          <h3 className="text-xl sm:text-2xl font-black text-slate-900 mb-6">최신 글 함께 보기</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {(() => {
              const recentPosts = getActivePostsData()
                .filter(p => p.slug !== slug)
                .slice(0, 3);
              
              return recentPosts.map((relatedPost) => (
                <Link 
                  href={`/blog/${relatedPost.slug}`} 
                  key={relatedPost.slug}
                  className="group block p-4 bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md transition-all hover:-translate-y-1"
                >
                  <div className="text-xs font-bold text-orange-600 mb-2">{relatedPost.category}</div>
                  <h4 className="text-base font-bold text-slate-900 mb-2 line-clamp-2 group-hover:text-orange-600 transition-colors">
                    {relatedPost.title}
                  </h4>
                  <div className="text-sm text-slate-500">{relatedPost.date}</div>
                </Link>
              ));
            })()}
          </div>
        </div>

        {/* 유용한 정보 Hub 핵심 가이드 추천 (체류 시간 및 심층 탐색 연결) */}
        {(() => {
          const topGuides = getSortedGuidesData().slice(0, 3);
          if (topGuides.length === 0) return null;
          return (
            <div className="mt-12 pt-8 border-t border-slate-200">
              <div className="flex items-center justify-between gap-4 mb-6">
                <h3 className="text-xl sm:text-2xl font-black text-slate-900">
                  💡 놓치면 아까운 핵심 지원금·절세 가이드
                </h3>
                <Link
                  href="/guide"
                  className="text-sm font-extrabold text-cyan-600 hover:text-cyan-700 whitespace-nowrap"
                >
                  전체 보기 →
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                {topGuides.map((guide) => (
                  <Link
                    key={guide.slug}
                    href={`/guide/${guide.slug}`}
                    className="group flex flex-col bg-slate-900 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all hover:-translate-y-1 relative aspect-[4/3] border border-slate-100"
                  >
                    <img
                      src={guide.thumbnail || 'https://images.unsplash.com/photo-1432821596592-e2c18b78144f?auto=format&fit=crop&w=800&q=80'}
                      alt={guide.title}
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-75"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent"></div>
                    <div className="absolute inset-0 p-4 flex flex-col justify-end">
                      <span className="text-yellow-400 text-[11px] font-bold mb-1">
                        {guide.category}
                      </span>
                      <h4 className="text-sm sm:text-base font-black text-white leading-snug line-clamp-2 group-hover:text-yellow-200 transition-colors">
                        {guide.title}
                      </h4>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          );
        })()}

      </article>
    </main>
  );
}
