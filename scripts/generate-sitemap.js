const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');

const EVERGREEN_POLICY_KEYWORDS = [
  '지원', '복지', '혜택', '수당', '감면', '대출', '보증', '환급', '할인',
  '장려금', '세금', '청약', '바우처', '연금', '면제', '급여', '돌봄', '보육',
  '통장', '계좌', '패스', '월세', '전세', '주거', '보조금', '창업', '취업',
  '소상공인', '의료', '건강', '보험', '법률', '장학', '자격증'
];

function normalizeEndDateValue(raw) {
  if (!raw) return '';
  if (raw instanceof Date) return raw.toISOString().split('T')[0];
  const text = String(raw).trim();
  if (!text) return '';
  if (text.includes('상시') || text.includes('소진')) return '상시';

  const dates = [];
  let lastYear = '';
  const fullRegex = /(\d{4})\s*[년.\-/]\s*(\d{1,2})\s*[월.\-/]\s*(\d{1,2})\s*일?/g;
  let match;
  while ((match = fullRegex.exec(text)) !== null) {
    lastYear = match[1];
    dates.push(`${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`);
  }
  if (lastYear) {
    const remainingText = text.replace(fullRegex, ' ');
    const partialRegex = /(\d{1,2})\s*월\s*(\d{1,2})\s*일/g;
    let pMatch;
    while ((pMatch = partialRegex.exec(remainingText)) !== null) {
      const candidate = `${lastYear}-${pMatch[1].padStart(2, '0')}-${pMatch[2].padStart(2, '0')}`;
      if (!dates.includes(candidate)) dates.push(candidate);
    }
  }
  return dates.length > 0 ? dates.sort()[dates.length - 1] : '';
}

function isNoindexPost(data, content, postDate) {
  if (!content || content.trim().length < 1000) {
    return true;
  }

  const kstTodayStr = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().split('T')[0];
  let endDate = normalizeEndDateValue(data.endDate);
  if (!endDate) {
    const rowMatch = content.match(/\|\s*\*\*?(?:신청\s*기간|행사\s*기간|신청·진행\s*기간|진행\s*기간|모집\s*기간)[^|]*\*\*?\s*\|\s*([^|\r\n]+)/i);
    if (rowMatch) endDate = normalizeEndDateValue(rowMatch[1]);
  }
  if (endDate === '상시') {
    return false;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
    return endDate < kstTodayStr;
  }

  const tagsText = Array.isArray(data.tags) ? data.tags.join(' ') : String(data.tags || '');
  const searchable = `${data.title || ''} ${data.category || ''} ${tagsText}`;
  if (EVERGREEN_POLICY_KEYWORDS.some((kw) => searchable.includes(kw))) {
    return false;
  }
  const postTime = Date.parse(postDate || '');
  if (!isNaN(postTime)) {
    const daysOld = (Date.now() - postTime) / (1000 * 60 * 60 * 24);
    if (daysOld > 30) {
      return true;
    }
  }
  return false;
}

function generateSitemap() {
  console.log('🌐 Generating sitemap.xml...');

  const domain = 'https://moa-tips.com';
  const today = new Date().toISOString().split('T')[0];

  // 기본 페이지 정의
  const staticPages = [
    { loc: `${domain}/`, priority: '1.0', changefreq: 'daily' },
    { loc: `${domain}/blog/`, priority: '0.8', changefreq: 'daily' },
    { loc: `${domain}/guide/`, priority: '0.9', changefreq: 'daily' },
    { loc: `${domain}/about/`, priority: '0.5', changefreq: 'weekly' },
    { loc: `${domain}/contact/`, priority: '0.5', changefreq: 'weekly' }
  ];

  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';

  // 1. 기본 정적 페이지 추가
  staticPages.forEach(page => {
    xml += '  <url>\n';
    xml += `    <loc>${page.loc}</loc>\n`;
    xml += `    <lastmod>${today}</lastmod>\n`;
    xml += `    <changefreq>${page.changefreq}</changefreq>\n`;
    xml += `    <priority>${page.priority}</priority>\n`;
    xml += '  </url>\n';
  });

  // 2. 블로그 포스트 동적 추가 (오래된 단발성 공연 및 1,000자 미만 짧은 글 자동 제외)
  const postsDir = path.join(process.cwd(), 'src/content/posts');
  if (fs.existsSync(postsDir)) {
    const files = fs.readdirSync(postsDir).filter(file => file.endsWith('.md'));
    
    files.forEach(file => {
      const slug = file.replace(/\.md$/, '');
      const postPath = path.join(postsDir, file);
      
      // 파일 수정일 또는 파일명에서 날짜 파싱 시도 (파일명 형식: YYYY-MM-DD-...)
      let postDate = today;
      const dateMatch = slug.match(/^(\d{4}-\d{2}-\d{2})/);
      if (dateMatch) {
        postDate = dateMatch[1];
      } else {
        try {
          const stats = fs.statSync(postPath);
          postDate = stats.mtime.toISOString().split('T')[0];
        } catch (e) {
          // 기본값 유지
        }
      }

      try {
        const raw = fs.readFileSync(postPath, 'utf8');
        const { data, content } = matter(raw);
        const frontmatterDate = data.date instanceof Date
          ? data.date.toISOString().split('T')[0]
          : String(data.date || postDate);
        if (isNoindexPost(data, content, frontmatterDate)) {
          return;
        }
      } catch (e) {
        return;
      }

      xml += '  <url>\n';
      xml += `    <loc>${domain}/blog/${slug}/</loc>\n`;
      xml += `    <lastmod>${postDate}</lastmod>\n`;
      xml += '  </url>\n';
    });
  }

  // 3. 유용한 정보(Guide) 포스트 동적 추가
  const guideDir = path.join(process.cwd(), 'src/content/guide');
  if (fs.existsSync(guideDir)) {
    const files = fs.readdirSync(guideDir).filter(file => file.endsWith('.md'));
    
    files.forEach(file => {
      const slug = file.replace(/\.md$/, '');
      const postPath = path.join(guideDir, file);
      
      let postDate = today;
      try {
        const stats = fs.statSync(postPath);
        postDate = stats.mtime.toISOString().split('T')[0];
      } catch (e) {}

      xml += '  <url>\n';
      xml += `    <loc>${domain}/guide/${slug}/</loc>\n`;
      xml += `    <lastmod>${postDate}</lastmod>\n`;
      xml += '  </url>\n';
    });
  }

  // 4. 상세 정보(/detail/) 요약 페이지는 noindex 처리되어 사이트맵에서 제외하고 핵심 콘텐츠만 포함합니다.

  xml += '</urlset>\n';

  const outputPath = path.join(process.cwd(), 'public/sitemap.xml');
  fs.writeFileSync(outputPath, xml, 'utf8');
  console.log(`✅ sitemap.xml generated successfully at: ${outputPath}`);
}

generateSitemap();
