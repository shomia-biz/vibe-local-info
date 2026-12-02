import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

const postsDirectory = path.join(process.cwd(), 'src/content/posts');

export interface PostData {
  slug: string;
  title: string;
  date: string;
  endDate?: string;
  summary: string;
  category: string;
  tags: string[];
  content: string;
  sourceLink?: string;
}

const EVERGREEN_POLICY_KEYWORDS = [
  '지원', '복지', '혜택', '수당', '감면', '대출', '보증', '환급', '할인',
  '장려금', '세금', '청약', '바우처', '연금', '면제', '급여', '돌봄', '보육',
  '통장', '계좌', '패스', '월세', '전세', '주거', '보조금', '창업', '취업',
  '소상공인', '의료', '건강', '보험', '법률', '장학', '자격증'
];

export function getKstTodayStr(): string {
  const kstNow = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return kstNow.toISOString().split('T')[0];
}

function normalizeEndDateValue(raw?: string | Date | null): string {
  if (!raw) return '';
  if (raw instanceof Date) {
    return raw.toISOString().split('T')[0];
  }
  const text = String(raw).trim();
  if (!text) return '';
  if (text.includes('상시') || text.includes('소진')) return '상시';

  const dates: string[] = [];
  let lastYear = '';

  const fullDateRegex = /(\d{4})\s*[년.\-/]\s*(\d{1,2})\s*[월.\-/]\s*(\d{1,2})\s*일?/g;
  let match: RegExpExecArray | null;
  while ((match = fullDateRegex.exec(text)) !== null) {
    lastYear = match[1];
    dates.push(`${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`);
  }

  // "2026년 6월 13일 ~ 7월 4일"처럼 뒤 날짜에 연도가 생략된 경우 앞 연도 보완
  if (lastYear) {
    const remainingText = text.replace(fullDateRegex, ' ');
    const partialRegex = /(\d{1,2})\s*월\s*(\d{1,2})\s*일/g;
    let pMatch: RegExpExecArray | null;
    while ((pMatch = partialRegex.exec(remainingText)) !== null) {
      const candidate = `${lastYear}-${pMatch[1].padStart(2, '0')}-${pMatch[2].padStart(2, '0')}`;
      if (!dates.includes(candidate)) {
        dates.push(candidate);
      }
    }
  }

  if (dates.length === 0) return '';
  return dates.sort()[dates.length - 1];
}

let cachedLocalInfoEndDates: Map<string, string> | null = null;

function getLocalInfoEndDateMap(): Map<string, string> {
  if (cachedLocalInfoEndDates) return cachedLocalInfoEndDates;
  const map = new Map<string, string>();
  try {
    const localInfoPath = path.join(process.cwd(), 'public/data/local-info.json');
    if (fs.existsSync(localInfoPath)) {
      const raw = JSON.parse(fs.readFileSync(localInfoPath, 'utf8'));
      Object.values(raw).forEach((list) => {
        if (!Array.isArray(list)) return;
        list.forEach((item: any) => {
          const normalized = normalizeEndDateValue(item?.endDate);
          if (!normalized) return;
          if (item.link) {
            map.set(`link:${String(item.link).replace(/&amp;/g, '&').trim()}`, normalized);
          }
          if (item.name) {
            map.set(`name:${String(item.name).replace(/\s+/g, '')}`, normalized);
          }
        });
      });
    }
  } catch (e) {
    // 무시
  }
  cachedLocalInfoEndDates = map;
  return map;
}

function extractEndDateFromTable(content: string): string {
  const rowMatch = content.match(/\|\s*\*\*?(?:신청\s*기간|행사\s*기간|신청·진행\s*기간|진행\s*기간|모집\s*기간)[^|]*\*\*?\s*\|\s*([^|\r\n]+)/i);
  if (!rowMatch) return '';
  return normalizeEndDateValue(rowMatch[1]);
}

function resolvePostEndDate(
  frontmatterEndDate: unknown,
  content: string,
  sourceLink: string,
  title: string
): string {
  const fromFrontmatter = normalizeEndDateValue(frontmatterEndDate as string | Date | undefined);
  if (fromFrontmatter) return fromFrontmatter;

  const endMap = getLocalInfoEndDateMap();
  const cleanLink = (sourceLink || '').replace(/&amp;/g, '&').trim();
  if (cleanLink && endMap.has(`link:${cleanLink}`)) {
    return endMap.get(`link:${cleanLink}`) || '';
  }

  const fromTable = extractEndDateFromTable(content);
  if (fromTable) return fromTable;

  const compactTitle = (title || '').replace(/\s+/g, '');
  if (compactTitle) {
    for (const [key, val] of endMap.entries()) {
      if (key.startsWith('name:')) {
        const itemName = key.slice(5);
        if (itemName.length >= 4 && compactTitle.includes(itemName)) {
          return val;
        }
      }
    }
  }

  return '';
}

function parsePostFile(fileName: string): PostData | null {
  const slug = fileName.replace(/\.md$/, '');
  const fullPath = path.join(postsDirectory, fileName);
  if (!fs.existsSync(fullPath)) return null;

  const fileContents = fs.readFileSync(fullPath, 'utf8');
  const { data, content } = matter(fileContents);

  let dateString = '';
  if (data.date instanceof Date) {
    dateString = data.date.toISOString().split('T')[0];
  } else {
    dateString = String(data.date || '');
  }

  const title = data.title || '';
  const sourceLink = data.sourceLink || '';
  const endDate = resolvePostEndDate(data.endDate, content, sourceLink, title);

  return {
    slug,
    title,
    date: dateString,
    endDate,
    summary: data.summary || '',
    category: data.category || '',
    tags: data.tags || [],
    content,
    sourceLink,
  };
}

export function getSortedPostsData(): PostData[] {
  if (!fs.existsSync(postsDirectory)) {
    return [];
  }

  const fileNames = fs.readdirSync(postsDirectory);
  const allPostsData = fileNames
    .filter((fileName) => fileName.endsWith('.md'))
    .map((fileName) => parsePostFile(fileName))
    .filter((post): post is PostData =>
      Boolean(post && post.title && post.date && post.content && post.content.trim().length >= 200)
    );

  return allPostsData.sort((a, b) => (a.date < b.date ? 1 : -1));
}

// 이미 기간이 종료된 행사·공연 글인지 판별 (상시·장기 정책 글은 유지)
export function isExpiredPost(
  post: Pick<PostData, 'title' | 'date' | 'endDate' | 'content' | 'tags' | 'category' | 'sourceLink'>,
  todayStr: string = getKstTodayStr()
): boolean {
  const resolvedEnd =
    post.endDate ||
    resolvePostEndDate('', post.content || '', post.sourceLink || '', post.title || '');

  if (resolvedEnd === '상시') {
    return false;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(resolvedEnd)) {
    return resolvedEnd < todayStr;
  }

  const searchable = `${post.title || ''} ${post.category || ''} ${(post.tags || []).join(' ')}`;
  if (EVERGREEN_POLICY_KEYWORDS.some((kw) => searchable.includes(kw))) {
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

// 현재 진행 중이거나 상시 유효한 최신 블로그 글만 반환 (지난 행사 자동 숨김)
export function getActivePostsData(): PostData[] {
  const todayStr = getKstTodayStr();
  return getSortedPostsData().filter((post) => !isExpiredPost(post, todayStr));
}

// 오래된 단발성 공연·행사 글, 종료된 글, 1,000자 미만 짧은 글을 검색·심사 제외(noindex)로 판별
export function isNoindexPost(
  post: Pick<PostData, 'title' | 'date' | 'endDate' | 'content' | 'tags' | 'category' | 'sourceLink'>
): boolean {
  const contentLength = (post.content || '').trim().length;
  if (contentLength < 1000) {
    return true;
  }
  if (isExpiredPost(post)) {
    return true;
  }
  return false;
}

export function getPostData(slug: string): PostData | null {
  return parsePostFile(`${slug}.md`);
}
