export const dynamic = 'force-static';

import { MetadataRoute } from 'next';
import { getActivePostsData, isNoindexPost } from '@/lib/posts';
import { getSortedGuidesData } from '@/lib/guide';

const BASE_URL = 'https://moa-tips.com';

export default function sitemap(): MetadataRoute.Sitemap {
  // 1. Static Pages (/fortune은 noindex 설정이므로 사이트맵에서 제외)
  const staticRoutes = [
    '/',
    '/guide/',
    '/blog/',
    '/about/',
    '/terms/',
    '/privacy/',
    '/disclaimer/',
    '/contact/',
  ].map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: 'daily' as const,
    priority: route === '/' ? 1.0 : route === '/guide/' ? 0.9 : 0.8,
  }));

  // 2. Guide Posts (유용한 정보 Hub)
  const guides = getSortedGuidesData();
  const guideRoutes = guides.map((guide) => ({
    url: `${BASE_URL}/guide/${guide.slug}/`,
    lastModified: new Date(guide.date || new Date()),
    changeFrequency: 'weekly' as const,
    priority: 0.9,
  }));

  // 3. Blog Posts (종료된 행사 및 오래된 단발성 공연·짧은 noindex 글 제외)
  const posts = getActivePostsData().filter((post) => !isNoindexPost(post));
  const blogRoutes = posts.map((post) => ({
    url: `${BASE_URL}/blog/${post.slug}/`,
    lastModified: new Date(post.date || new Date()),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));

  // /detail/ 요약 페이지는 noindex 처리되어 사이트맵에서 제외하고 핵심 콘텐츠만 제출합니다.
  return [...staticRoutes, ...guideRoutes, ...blogRoutes];
}
