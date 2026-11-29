import json
import os
import re
from datetime import datetime

try:
    # pyrefly: ignore [missing-import]
    import google.generativeai as genai
    GEMINI_AVAILABLE = True
except ImportError:
    GEMINI_AVAILABLE = False

def load_env():
    try:
        current_dir = os.path.dirname(os.path.abspath(__file__))
        env_path = os.path.join(current_dir, '..', '.env.local')
        if os.path.exists(env_path):
            with open(env_path, 'r', encoding='utf-8') as f:
                for line in f:
                    line = line.strip()
                    if line and not line.startswith('#'):
                        parts = line.split('=', 1)
                        if len(parts) == 2:
                            key = parts[0].strip()
                            value = parts[1].strip()
                            if (value.startswith('"') and value.endswith('"')) or (value.startswith("'") and value.endswith("'")):
                                value = value[1:-1]
                            os.environ[key] = value
    except Exception:
        pass

def generate_fortune_with_gemini():
    load_env()
    if not GEMINI_AVAILABLE:
        print("Warning: google-generativeai module is not installed. Using fallback fortune.")
        return get_fallback_fortune()

    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        print("Warning: GEMINI_API_KEY is not set. Using fallback fortune.")
        return get_fallback_fortune()
        
    try:
        genai.configure(api_key=api_key)
        # 추천: 최신 텍스트 모델인 gemini-1.5-flash 사용 (gemini-pro도 가능)
        model = genai.GenerativeModel('gemini-flash-latest')
        
        prompt = """
        너는 매일 사람들에게 긍정적인 에너지를 주는 다정한 명리·운세 상담가야.
        방문자가 자신의 띠를 선택하면 오늘의 운세를 알려주는 띠별 운세 서비스를 제공할 거야.
        12가지 띠(쥐띠, 소띠, 호랑이띠, 토끼띠, 용띠, 뱀띠, 말띠, 양띠, 원숭이띠, 닭띠, 개띠, 돼지띠) 각각에 대해
        1) general: 오늘의 총운 (긍정적이고 희망찬 2문장)
        2) money_luck: 오늘의 금전·재물운 (절약, 혜택, 소비, 재테크 관련 실용적인 조언 1~2문장)
        3) work_love_luck: 오늘의 대인·하루 조언 (직장, 가족, 친구와의 소통 조언 1~2문장)
        4) lucky_item: 일상 생활에서 쉽게 접할 수 있는 구체적인 행운 아이템 1개
        5) lucky_color: 오늘의 행운 색상 1개
        를 작성해줘.
        
        반드시 아래 JSON 배열 형식에 맞춰서 답변해줘. 다른 말은 절대 하지마.
        [
            {
                "type": "쥐띠",
                "general": "오늘의 총운 내용",
                "money_luck": "오늘의 금전·재물운 내용",
                "work_love_luck": "오늘의 대인·하루 조언 내용",
                "lucky_item": "휴대용 핸드크림",
                "lucky_color": "네이비 블루"
            },
            ... (나머지 11개 띠도 동일한 형식으로 전부 포함하여 총 12개의 아이템을 만들어야 함)
        ]
        """
        
        response = model.generate_content(prompt)
        text = response.text
        
        # JSON 배열 부분만 추출
        match = re.search(r'\[.*\]', text, re.DOTALL)
        if match:
            cards = json.loads(match.group(0))
            return {
                "date": datetime.now().strftime("%Y-%m-%d"),
                "cards": cards
            }
        else:
            print("Failed to parse JSON from Gemini response. Using fallback.")
            return get_fallback_fortune()
            
    except Exception as e:
        print(f"Error calling Gemini API: {e}. Using fallback fortune.")
        return get_fallback_fortune()

def get_fallback_fortune():
    fallback_cards = [
        {"type": "쥐띠", "general": "작은 호기심이 생각지도 못한 좋은 기회로 이어지는 날입니다. 반짝이는 직감을 믿고 가볍게 한 걸음 내딛어 보세요.", "money_luck": "고정 지출이나 놓치고 있던 지원 혜택을 점검하면 뜻밖의 여유 자금을 발견할 수 있습니다.", "work_love_luck": "상대방의 이야기를 먼저 경청하면 든든한 신뢰와 협조를 얻게 됩니다.", "lucky_item": "휴대용 핸드크림", "lucky_color": "네이비 블루"},
        {"type": "소띠", "general": "그동안 성실하게 쌓아온 노력들이 기분 좋은 결실로 다가옵니다. 스스로를 칭찬하며 여유로운 마음으로 하루를 즐겨보세요.", "money_luck": "충동구매보다 계획된 소비가 큰 만족을 주며, 장기적인 저축·청약 계획을 세우기 좋습니다.", "work_love_luck": "묵묵한 배려가 주변 사람들에게 큰 감동을 주는 따뜻한 하루입니다.", "lucky_item": "보온 텀블러", "lucky_color": "크림 베이지"},
        {"type": "호랑이띠", "general": "자신감 넘치는 에너지가 주변 사람들에게도 큰 활력을 전해줍니다. 미뤄두었던 일이 있다면 오늘 당당하게 추진해 보세요.", "money_luck": "새로운 재테크 정보나 정책 소식에 귀를 기울이면 알짜 기회를 포착할 수 있습니다.", "work_love_luck": "솔직하고 시원시원한 표현이 오해를 풀고 관계를 가깝게 만듭니다.", "lucky_item": "비타민 젤리", "lucky_color": "선셋 오렌지"},
        {"type": "토끼띠", "general": "주변의 따뜻한 온기가 당신을 감싸며 미소가 가득한 하루가 펼쳐집니다. 작은 친절을 나누면 더 큰 행운이 되어 돌아옵니다.", "money_luck": "소소한 할인 혜택이나 포인트 환급을 꼼꼼히 챙기면 기분 좋은 보너스가 됩니다.", "work_love_luck": "오랜만에 반가운 지인에게 안부 메시지를 보내면 좋은 소식이 들려옵니다.", "lucky_item": "라벤더 디퓨저", "lucky_color": "로즈 핑크"},
        {"type": "용띠", "general": "가슴속에 품고 있던 멋진 아이디어가 빛을 발하는 날입니다. 잠재력을 마음껏 펼치면 기대 이상의 성취를 얻게 됩니다.", "money_luck": "나를 위한 자기계발이나 꼭 필요한 생활 도구에 투자하면 두 배의 가치로 돌아옵니다.", "work_love_luck": "리더십을 발휘하되 동료의 작은 의견도 존중하면 모두가 당신을 따릅니다.", "lucky_item": "다이어리 노트", "lucky_color": "에메랄드 그린"},
        {"type": "뱀띠", "general": "복잡했던 생각들이 깔끔하게 정리되고 명쾌한 해답을 찾게 됩니다. 차분한 시간 속에서 내면의 지혜가 빛을 발합니다.", "money_luck": "계약이나 신청 서류를 꼼꼼히 확인하면 불필요한 지출을 확실히 막을 수 있습니다.", "work_love_luck": "조용한 카페에서 나누는 깊이 있는 대화가 관계를 한층 돈독하게 해줍니다.", "lucky_item": "카모마일 티백", "lucky_color": "올리브 그린"},
        {"type": "말띠", "general": "활기찬 기운이 넘쳐 발걸음 닿는 곳마다 즐거운 일이 기다리고 있습니다. 가벼운 산책이나 외출에서 설레는 행운을 발견해 보세요.", "money_luck": "활동량이 늘어나는 만큼 교통비나 통신비 할인 혜택을 챙기면 실속이 큽니다.", "work_love_luck": "밝은 인사와 웃음이 처음 만나는 사람에게도 호감을 이끌어냅니다.", "lucky_item": "스마트폰 스트랩", "lucky_color": "머스타드 옐로우"},
        {"type": "양띠", "general": "마음에 평화가 깃들고 소소한 일상 속에서 깊은 위로를 느끼는 날입니다. 편안한 휴식을 통해 에너지를 가득 충전해 보세요.", "money_luck": "가계부를 가볍게 정리하거나 숨은 환급금을 조회해 보기에 아주 좋은 타이밍입니다.", "work_love_luck": "가족이나 가까운 벗과 따뜻한 식사를 함께하며 에너지를 나누어 보세요.", "lucky_item": "은은한 무드등", "lucky_color": "웜 화이트"},
        {"type": "원숭이띠", "general": "번뜩이는 재치와 유쾌함으로 어디서나 환영받는 하루가 펼쳐집니다. 긍정적인 마인드가 막힌 일도 술술 풀리게 만드는 열쇠입니다.", "money_luck": "유용한 생활 꿀팁이나 무료 문화 혜택을 활용하면 돈도 아끼고 즐거움도 배가됩니다.", "work_love_luck": "유머 감각이 빛을 발해 어색했던 분위기도 금세 화기애애하게 바뀝니다.", "lucky_item": "다크 초콜릿", "lucky_color": "코랄 레드"},
        {"type": "닭띠", "general": "센스와 안목이 돋보여 계획했던 일들을 막힘없이 척척 해결할 수 있습니다. 스스로를 믿고 움직이면 큰 보람을 느끼게 됩니다.", "money_luck": "꼼꼼한 가격 비교와 자격 조건 확인으로 남들보다 유리한 혜택을 챙길 수 있습니다.", "work_love_luck": "정확하고 깔끔한 일 처리로 주변의 신뢰와 칭찬을 한 몸에 받습니다.", "lucky_item": "보습 립밤", "lucky_color": "골드 옐로우"},
        {"type": "개띠", "general": "진심 어린 태도가 사람들의 마음을 움직여 소중한 인연과의 신뢰가 더 깊어집니다. 따뜻한 대화 속에서 기분 좋은 응원을 받게 됩니다.", "money_luck": "안정적인 자금 관리가 빛을 발하며, 가족·주거 관련 지원 제도를 살펴보면 도움이 됩니다.", "work_love_luck": "약속 시간을 조금 더 여유 있게 챙기면 하루 전체가 순조롭게 흘러갑니다.", "lucky_item": "포근한 담요", "lucky_color": "캐러멜 브라운"},
        {"type": "돼지띠", "general": "작지만 확실한 행복과 기분 좋은 소식이 찾아오는 풍요로운 날입니다. 넉넉하고 느긋한 마음으로 오늘 하루의 기쁨을 누려보세요.", "money_luck": "생각지 못한 할인이나 지원금 소식을 접할 운이 있으니 새로운 공고를 눈여겨보세요.", "work_love_luck": "베푼 만큼 복이 돌아오는 날이니 주변에 작은 간식이나 칭찬을 건네보세요.", "lucky_item": "상쾌한 룸스프레이", "lucky_color": "라벤더 퍼플"}
    ]
    return {
        "date": datetime.now().strftime("%Y-%m-%d"),
        "cards": fallback_cards
    }

if __name__ == "__main__":
    print("Generating fortune data...")
    fortune_data = generate_fortune_with_gemini()

    # 웹 프로젝트의 public/data 폴더 내에 저장
    current_dir = os.path.dirname(os.path.abspath(__file__))
    target_dir = os.path.join(current_dir, '..', 'public', 'data')
    os.makedirs(target_dir, exist_ok=True)
    target_path = os.path.join(target_dir, 'today_fortune.json')

    with open(target_path, 'w', encoding='utf-8') as f:
        json.dump(fortune_data, f, ensure_ascii=False, indent=4)

    print(f"Successfully generated {target_path}")
