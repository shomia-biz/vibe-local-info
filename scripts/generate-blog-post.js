const fs = require('fs');
const path = require('path');
const utils = require('./fetch-utils');

// .env.local 파일에서 수동으로 API 키 읽어오기
function loadEnv() {
  try {
    const envPath = path.join(process.cwd(), '.env.local');
    if (fs.existsSync(envPath)) {
      const envContent = fs.readFileSync(envPath, 'utf8');
      envContent.split('\n').forEach(line => {
        const [key, ...valueParts] = line.split('=');
        if (key && valueParts.length > 0) {
          process.env[key.trim()] = valueParts.join('=').trim();
        }
      });
    }
  } catch (err) {
    console.log('.env.local 파일을 읽는 중 참고사항 발생 (무시 가능)');
  }
}

async function generatePost() {
  loadEnv();

  const cleanKey = (key) => key ? key.replace(/^\[[^\]]+\]\s*/, '').trim() : '';
  const GEMINI_API_KEY = cleanKey(process.env.GEMINI_API_KEY);

  if (!GEMINI_API_KEY) {
    console.error('환경변수(GEMINI_API_KEY)가 설정되지 않았습니다. .env.local 파일을 확인해 주세요.');
    return;
  }

  const dataPath = path.join(process.cwd(), 'public/data/local-info.json');
  const postsDir = path.join(process.cwd(), 'src/content/posts');

  try {
    // [1단계] 최신 데이터 확인
    const localData = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    
    // 지원금·혜택(A안) 데이터를 최우선 후보로 두고, 이후 행사·전시(B안) 데이터를 합쳐서 블로그 글 후보로 만듭니다.
    const allItems = [
      ...(localData.benefits || []),
      ...(localData.seoulBenefits || []), ...(localData.kyeonggiBenefits || []), ...(localData.incheonBenefits || []), ...(localData.nationalBenefits || []),
      ...(localData.events || []),
      ...(localData.seoulEvents || []), ...(localData.kyeonggiEvents || []), ...(localData.incheonEvents || []), ...(localData.nationalEvents || []),
      ...(localData.cultureEvents || []), ...(localData.exhibitionEvents || []),
      ...(localData.seoulCultureEvents || []), ...(localData.kyeonggiCultureEvents || []), ...(localData.incheonCultureEvents || []), ...(localData.nationalCultureEvents || []),
      ...(localData.seoulExhibitionEvents || []), ...(localData.kyeonggiExhibitionEvents || []), ...(localData.incheonExhibitionEvents || []), ...(localData.nationalExhibitionEvents || [])
    ];
    
    if (allItems.length === 0) {
      console.log('데이터가 없습니다.');
      return;
    }

    // 기존 포스트 파일들 읽기 (과거 방식 호환용)
    const existingFiles = fs.readdirSync(postsDir).filter(f => f.endsWith('.md'));
    const existingContents = existingFiles.map(file => fs.readFileSync(path.join(postsDir, file), 'utf8'));

    // [중복 방지 원칙 적용] 히스토리 DB (기록장) 대조
    const historyPath = path.join(process.cwd(), 'public/data/posted_history.txt');
    let postedHistory = '';
    if (fs.existsSync(historyPath)) {
      postedHistory = fs.readFileSync(historyPath, 'utf8');
    }

    // 1회 실행 당 최대 생성할 블로그 글 수 (필요시 숫자를 변경하시면 됩니다)
    const MAX_POSTS_TO_GENERATE =1;
    const today = new Date().toISOString().split('T')[0]; // 오늘 날짜

    // 아직 글을 작성하지 않은 '최신' 항목 찾기 (최대 MAX_POSTS_TO_GENERATE개 수집)
    const targetItems = [];
    for (const item of allItems) {
      // B 방법: 원본 출처(링크)가 없으면 블로그 작성 대상에서 아예 제외
      if (!item.link || item.link.trim() === '') {
        continue;
      }
      
      // 이미 종료된 행사나 혜택은 작성 후보에서 제외 ("상시" 제외)
      if (item.endDate && item.endDate !== '상시') {
        if (utils.isDatePassed(item.endDate) || item.endDate < today) {
          continue;
        }
      }
      if (targetItems.length >= MAX_POSTS_TO_GENERATE) {
        break;
      }

      // 제목이나 본문에 해당 데이터의 이름 또는 고유 ID가 포함되어 있는지 확인
      const alreadyPostedInFiles = existingContents.some(content => 
        (item.id && content.includes(item.id)) || 
        content.includes(item.name) || 
        (content.includes('title:') && content.includes(item.name))
      );

      // [중복 방지 원칙 적용] 기록장에 고유 ID나 이름이 이미 있으면 (Pass)
      const alreadyInHistory = (item.id && postedHistory.includes(item.id)) || postedHistory.includes(item.name);

      if (!alreadyPostedInFiles && !alreadyInHistory) {
        targetItems.push(item);
      }
    }

    if (targetItems.length === 0) {
      console.log('모든 최신 데이터에 대해 이미 블로그 글이 작성되었습니다. 새 글 생성을 건너뜁니다.');
      return;
    }

    console.log(`\n📝 블로그 글이 없는 신규 데이터 ${targetItems.length}개를 발견했습니다. 순차적으로 생성을 시작합니다.\n`);

    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    // [2단계] 루프를 돌며 각 아이템에 대한 블로그 글 생성
    for (let i = 0; i < targetItems.length; i++) {
      const latestItem = targetItems[i];
      console.log(`🤖 [${i + 1}/${targetItems.length}] "${latestItem.name}" 정보로 블로그 글 생성 중...`);

      // 평소에는 4초만 대기하여 실행 속도를 극대화합니다.
      if (i > 0) {
        console.log(`⏳ 안정적인 생성을 위해 4초간 대기합니다...`);
        await sleep(4000);
      }

      const templates = [
        "【유형 A: 실무 에디터의 핵심 브리핑】\n- 독자가 이 글 하나만 보고도 자격 여부와 신청 방법을 즉시 판단할 수 있도록, 첫 문단에서 핵심 혜택과 대상 조건을 명쾌하게 요약해 시작하세요.\n- '나 역시 ~했다' 같은 가짜 개인 경험담 대신, '실제 신청자들이 가장 많이 놓치는 조건은 ~입니다'처럼 객관적이고 신뢰감 있는 편집자 시선으로 작성하세요.",
        "【유형 B: 족집게 조건 분석 & 체크리스트】\n- 신청 대상(만 나이·소득·거주지), 지원 금액(무료/유료/지급액), 기간, 제출 서류를 항목별로 꼼꼼히 짚어주는 전문가 칼럼 톤으로 작성하세요.\n- 글 중간에 인용구(>)를 활용해 '탈락하기 쉬운 주의사항'과 '서류 준비 팁'을 강조하세요.",
        "【유형 C: 친절한 생활 안내 가이드】\n- 어려운 행정·공고 용어(예: 기준 중위소득, 산정특례, 인턴 연계 등)를 초보자도 이해할 수 있게 풀어서 설명하는 친절한 안내문 톤으로 작성하세요.\n- 억지스러운 1인칭 사담 없이, 독자가 바로 행동에 옮길 수 있는 단계별 신청 순서와 확인 포인트를 중심으로 구성하세요."
      ];
      
      const randomTemplate = templates[Math.floor(Math.random() * templates.length)];

      const prompt = `아래 공공서비스/행사 정보를 바탕으로 독자에게 실질적인 도움을 주는 고품질(E-E-A-T) 정보 블로그 글을 작성해줘. 현재 기준 날짜는 ${today} 입니다. 본문이나 제목에서 연도나 날짜를 언급할 때 반드시 이를 기준으로 작성하세요.

정보: ${JSON.stringify(latestItem)}

아래 형식으로 출력해줘. 반드시 이 형식만 출력하고 다른 텍스트는 없이:
---
title: (핵심 키워드와 대상·혜택이 드러나는 명확하고 매력적인 제목)
date: ${today}
summary: (대상·혜택·핵심 조건이 한눈에 들어오는 한 줄 요약)
category: 정보
tags: [태그1, 태그2, 태그3]
---

[요약 정보 표]
- 본문 시작 바로 직후(--- 블록 하단)에 아래 형식의 마크다운 표(Table)로 핵심 조건을 빠짐없이 정리해줘:
| 항목 | 내용 |
| :--- | :--- |
| **신청 대상 (나이·거주·소득)** | (데이터에 근거한 구체적 연령, 거주지, 자격 요건 요약) |
| **지원 금액 (혜택·비용 유무)** | (지원 금액, 무료 여부, 급여/바우처 형태 등 구체적 혜택 요약) |
| **신청·진행 기간** | (신청 기간, 교육/행사 기간, 상시 여부 요약) |
| **신청 방법 (기관·접수처)** | (소관 기관명, 온라인/오프라인 접수처 요약) |
| **공식 신청 링크** | ${latestItem.link ? `[공식 상세 페이지 바로가기](${String(latestItem.link).replace(/&amp;/g, '&').trim()})` : '본문 하단 공식 안내 참고'} |

[작성 규칙 및 필수 포맷]
1. 분량: 최소 2,000자 이상(공백 제외)으로 상세하고 밀도 있게 작성.
2. 톤앤매너 및 구조: 본문의 모든 소제목은 '##' 또는 '###' 만 사용. (h1 사용 금지)
   - 이번 글은 반드시 아래의 템플릿 유형을 따르세요.
   ${randomTemplate}

3. [가장 중요] 가짜 1인칭 경험담 금지 및 객관적 신뢰성(E-E-A-T) 확보
   - "내가 직접 겪어보니", "나 역시 몇 년 전 맨땅에 헤딩하듯", "내가 취업 컨설팅을 받으며" 같은 **지어낸 1인칭 소설·경험담은 절대 쓰지 마세요.** 전형적인 저품질 AI 글 느낌을 줍니다.
   - 대신 독자가 실제로 신청할 때 반드시 궁금해하는 **① 만 나이/거주지/소득 조건, ② 지원금·교육비 무료 여부, ③ 진행 기간·일정, ④ 준비 서류 및 탈락 주의사항**을 꼼꼼하고 알기 쉽게 풀어서 설명하세요.
   - 제공된 데이터(JSON)에 정확한 숫자(예: 구체적 연령, 정확한 지급액, 세부 마감일)가 명시되어 있지 않다면, 억지로 숫자를 추측해 지어내지 말고 "세부 기수·지자체 공고별로 상이하므로 공식 링크 내 모집 공고문에서 반드시 확인해야 할 항목"임을 명확히 안내하세요.

4. 내용 구성 필수 요소:
   - 자주 묻는 질문 (FAQ): 실제 신청자가 가장 헷갈려 할 핵심 질문과 답변 3가지를 '### 자주 묻는 질문 (FAQ)' 섹션으로 작성해줘.
   - 공식 신청/참여 방법: 준비물과 단계별 신청 절차를 안내하고, 글 마지막에 공식 링크(${latestItem.link ? String(latestItem.link).replace(/&amp;/g, '&').trim() : '공식 홈페이지'})로 바로 이동할 수 있도록 깔끔하게 정리해줘.

5. 이미지 태그: 제공된 정보(JSON)에 'imageUrl' 값이 존재한다면, 마크다운 본문 상단(요약 정보 표 부근)에 반드시 \`![[지원금/행사 이름] 안내 이미지](제공된 imageUrl 값)\` 형식으로 이미지를 삽입해줘. 만약 값이 없다면 생략해줘.

6. [중요: AI 티 제거 (Humanizer 규칙 적용)]: 
   - 번역투("~에 대해", "~를 통해")나 수동태를 피하고, 담백하고 명확한 능동태 한국어로 써줘.
   - "결론적으로", "따라서", "지금 바로 도전해서 내일을 바꾸자" 같은 기계적·과장된 상투어를 빼고 실용적으로 써줘.

마지막 줄에 FILENAME: keyword 형식으로 파일명에 쓰일 영문 단어(소문자, 띄어쓰기 대신 하이픈)만 출력해줘.`;

      let fullContent = '';
      try {
        const result = await utils.fetchGeminiWithFallback(prompt, GEMINI_API_KEY, 'blog');
        fullContent = result.candidates[0].content.parts[0].text;
      } catch (err) {
        console.error(`❌ "${latestItem.name}" 글은 모든 재시도 실패로 최종 생성하지 못했습니다. 다음 글로 넘어갑니다. (원인: ${err.message})\n`);
        continue;
      }

      // [3단계] 파일 저장 및 파일명 추출 (대소문자 구분 없이 FILENAME 추출 및 불량/잘린 글 방지)
      const filenameMatch = fullContent.match(/FILENAME:\s*(.+)/i);
      let filename = `${today}-${latestItem.id || 'post'}.md`;
      let blogContent = fullContent;

      if (filenameMatch) {
        let keyword = filenameMatch[1].trim();
        keyword = keyword.replace(/\.md$/i, '').replace(/^\d{4}-\d{2}-\d{2}-?/, '').replace(/[^a-z0-9-_]/gi, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').toLowerCase();
        if (keyword) {
          filename = `${today}-${keyword}.md`;
        }
        blogContent = fullContent.replace(/---\s*\r?\n\s*FILENAME:\s*.+/i, '').replace(/FILENAME:\s*.+/i, '').trim();
      }

      blogContent = blogContent.replace(/```markdown|```/g, '').trim();

      // 만약 AI 응답이 중간에 끊겨서 본문이 너무 짧거나 프론트매터가 닫히지 않았다면 저장하지 않고 건너뜀
      if (blogContent.split('---').length < 3 || blogContent.length < 500) {
        console.warn(`⚠️ "${latestItem.name}" 글이 불완전하게 생성되어(길이: ${blogContent.length}자) 저장을 건너뜁니다.\n`);
        continue;
      }

      // YAML Front Matter에서 title과 summary 값을 안전하게 따옴표로 감싸줍니다.
      if (blogContent.startsWith('---')) {
        const parts = blogContent.split('---');
        if (parts.length >= 3) {
          let frontMatter = parts[1];
          const lines = frontMatter.split('\n');
          const updatedLines = lines.map(line => {
            if (line.startsWith('title:') || line.startsWith('summary:')) {
              const colonIndex = line.indexOf(':');
              const key = line.slice(0, colonIndex).trim();
              let value = line.slice(colonIndex + 1).trim();
              
              // 이미 따옴표로 감싸져 있지 않다면 감싸주기
              if (!((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")))) {
                // 내부의 쌍따옴표(")는 이스케이프(\") 처리
                value = value.replace(/"/g, '\\"');
                return `${key}: "${value}"`;
              }
            }
            if (line.startsWith('tags:')) {
              if (!latestItem.link) {
                return line.replace(']', ', 출처확인필요]');
              }
            }
            return line;
          });
          
          // endDate 및 sourceLink 추가 (&amp; 깨짐 복구 포함)
          const rawEndDate = String(latestItem.endDate || '').trim();
          if (rawEndDate) {
            updatedLines.push(`endDate: "${rawEndDate}"`);
          }
          const cleanSourceLink = (latestItem.link || '').replace(/&amp;/g, '&').trim();
          updatedLines.push(`sourceLink: "${cleanSourceLink}"`);
          updatedLines.push(''); // 프론트매터 닫는 '---' 기호 앞에 줄바꿈이 오도록 강제 추가
          
          parts[1] = updatedLines.join('\n');
          blogContent = parts.join('---');
        }
      }

      const finalPath = path.join(postsDir, filename);
      fs.writeFileSync(finalPath, blogContent, 'utf8');

      // [자동화] 사이트맵(sitemap.xml) 업데이트 로직
      const sitemapPath = path.join(process.cwd(), 'public', 'sitemap.xml');
      if (fs.existsSync(sitemapPath)) {
        try {
          let sitemapContent = fs.readFileSync(sitemapPath, 'utf8');
          const slug = filename.replace('.md', ''); // 파일명에서 .md 제거 (URL 경로용)
          const newUrlEntry = `  <url>\n    <loc>https://moa-tips.com/blog/${slug}/</loc>\n    <lastmod>${today}</lastmod>\n  </url>\n`;
          
          // 중복 등록 방지
          if (!sitemapContent.includes(`<loc>https://moa-tips.com/blog/${slug}/</loc>`)) {
            // </urlset> 바로 앞에 새 url 태그를 삽입합니다.
            sitemapContent = sitemapContent.replace('</urlset>', `${newUrlEntry}</urlset>`);
            fs.writeFileSync(sitemapPath, sitemapContent, 'utf8');
            console.log(`   🗺️ 사이트맵(sitemap.xml)에 무사히 등록되었습니다!`);
          }
        } catch (sitemapErr) {
          console.error(`   ⚠️ 사이트맵 업데이트 중 에러:`, sitemapErr.message);
        }
      }

      // [중복 방지 원칙 적용] 기록장에 방금 쓴 행사명과 ID 추가 (Write)
      const recordText = latestItem.id ? `${latestItem.id}|${latestItem.name}` : latestItem.name;
      fs.appendFileSync(historyPath, recordText + '\n', 'utf8');
      
      console.log(`✅ 블로그 글 생성 완료: ${filename}\n`);
    }

  } catch (err) {
    console.error('에러 발생:', err);
  }
}

generatePost();
