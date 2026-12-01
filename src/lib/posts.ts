import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

const postsDirectory = path.join(process.cwd(), 'src/content/posts');

export interface PostData {
  slug: string;
  title: string;
  date: string;
  summary: string;
  category: string;
  tags: string[];
  content: string;
  sourceLink?: string;
}

export function getSortedPostsData(): PostData[] {
  // 폴더가 없으면 빈 배열 반환
  if (!fs.existsSync(postsDirectory)) {
    return [];
  }

  const fileNames = fs.readdirSync(postsDirectory);
  const allPostsData = fileNames
    .filter((fileName) => fileName.endsWith('.md'))
    .map((fileName) => {
      const slug = fileName.replace(/\.md$/, '');
      const fullPath = path.join(postsDirectory, fileName);
      const fileContents = fs.readFileSync(fullPath, 'utf8');
      const { data, content } = matter(fileContents);

      // 날짜 처리: Date 객체인 경우 YYYY-MM-DD 문자열로 변환
      let dateString = '';
      if (data.date instanceof Date) {
        dateString = data.date.toISOString().split('T')[0];
      } else {
        dateString = String(data.date || '');
      }

      return {
        slug,
        title: data.title || '',
        date: dateString,
        summary: data.summary || '',
        category: data.category || '',
        tags: data.tags || [],
        content,
        sourceLink: data.sourceLink || '',
      } as PostData;
    })
    .filter((post) => Boolean(post.title && post.date && post.content && post.content.trim().length >= 200));

  // 날짜순으로 정렬
  return allPostsData.sort((a, b) => (a.date < b.date ? 1 : -1));
}

const EVERGREEN_POLICY_KEYWORDS = [
  '지원', '복지', '혜택', '수당', '감면', '대출', '보증', '환급', '할인',
  '장려금', '세금', '청약', '바우처', '연금', '면제', '급여', '돌봄', '보육',
  '통장', '계좌', '패스', '월세', '전세', '주거', '보조금', '창업', '취업',
  '소상공인', '의료', '건강', '보험', '법률', '장학', '자격증'
];

// 오래된 단발성 공연·행사 글이나 1,000자 미만 짧은 글을 검색·심사 제외(noindex)로 판별
export function isNoindexPost(
  post: Pick<PostData, 'title' | 'date' | 'content' | 'tags' | 'category'>
): boolean {
  const contentLength = (post.content || '').trim().length;
  if (contentLength < 1000) {
    return true;
  }

  const searchable = `${post.title || ''} ${post.category || ''} ${(post.tags || []).join(' ')}`;
  const isEvergreenPolicy = EVERGREEN_POLICY_KEYWORDS.some((kw) => searchable.includes(kw));
  if (isEvergreenPolicy) {
    return false;
  }

  const postTime = Date.parse(post.date || '');
  if (!isNaN(postTime)) {
    const daysOld = (Date.now() - postTime) / (1000 * 60 * 60 * 24);
    if (daysOld > 30) {
      return true;
    }
  }

  return false;
}

export function getPostData(slug: string): PostData | null {
  const fullPath = path.join(postsDirectory, `${slug}.md`);
  if (!fs.existsSync(fullPath)) {
    return null;
  }

  const fileContents = fs.readFileSync(fullPath, 'utf8');
  const { data, content } = matter(fileContents);

  // 날짜 처리: Date 객체인 경우 YYYY-MM-DD 문자열로 변환
  let dateString = '';
  if (data.date instanceof Date) {
    dateString = data.date.toISOString().split('T')[0];
  } else {
    dateString = String(data.date || '');
  }

  return {
    slug,
    title: data.title || '',
    date: dateString,
    summary: data.summary || '',
    category: data.category || '',
    tags: data.tags || [],
    content,
    sourceLink: data.sourceLink || '',
  };
}
