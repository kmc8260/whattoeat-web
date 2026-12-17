# 오늘 뭐 먹지? 2.0

냉장고에 있는 재료를 넣으면 지금 바로 만들 수 있는 요리와, 재료 한두 개만 더 있으면 되는 요리를 일치율 순으로 추천하는 레시피 웹 앱입니다.
1학년 때 만든 Java + MySQL 콘솔 프로그램("오늘 뭐 먹지?", 2025.08.26 ~ 2025.11.25)을 웹으로 다시 만들었습니다.

## 주요 기능
- 재료 기반 추천: 일치율 순 정렬, "바로 만들 수 있어요" / "한두 개만 더 있으면" 구분, 부족한 재료 표시
- 같은 재료의 다른 이름 인식 (달걀=계란, 대파=파, 햇반=밥 등), 기본 양념 포함 옵션
- 기본 레시피 32개, 분류·조리시간·검색 필터
- 레시피 상세와 조리 단계 체크
- 내 레시피 추가·수정·삭제 (되돌리기 지원)
- 즐겨찾기, 장보기 목록(부족한 재료 담기, 복사), 랜덤 메뉴 뽑기

## 원본 대비 개선점
| 원본 (콘솔) | 2.0 (웹) |
|---|---|
| 입력한 재료를 **전부 포함**하는 요리만 검색 → 재료를 많이 넣을수록 결과가 줄어듦 | 가진 재료로 만들 수 있는 정도(일치율)로 정렬 |
| 문자열 `contains` 검색 → "파"가 "파프리카"에 걸림 | 재료 단위로 정확히 비교 + 동의어 처리 |
| 추가·즐겨찾기만 가능 | 수정·삭제·되돌리기, 장보기, 필터, 랜덤 추천 |
| DB 비밀번호가 코드에 포함 | 비밀 정보 없음 |

## 폴더 구조
```
whattoeat-web/
├── index.html            # 화면 뼈대 (마크업만)
├── css/
│   └── style.css         # 디자인 (영수증, 메뉴판, 줄 노트 카드, 다크 모드)
└── js/
    ├── main.js           # 시작점: 버튼·입력 이벤트 연결, 첫 화면 그리기
    ├── data/
    │   └── recipes.js    # 기본 레시피 32개, 분류, 기본 양념, 재료 동의어 사전
    ├── core/             # 화면과 상관없는 로직
    │   ├── recommend.js  # 추천 알고리즘 (일치율 계산, 바로/장보고/언젠가 분류)
    │   ├── store.js      # 상태(S)와 저장 (localStorage, Claude 계정 저장소)
    │   └── actions.js    # 냉장고·즐겨찾기·장보기 상태 변경
    └── ui/               # 화면 그리기
        ├── dom.js        # 공통 도구 ($, HTML 이스케이프, 알림·되돌리기)
        ├── render.js     # 메인 화면 (영수증, 탭, 메뉴판, 장보기)
        └── dialogs.js    # 팝업 (레시피 카드, 레시피 적기/고치기, 랜덤 뽑기)
```

의존 방향은 `main → ui → core → data` 한쪽으로만 흘러요. `core/recommend.js`는 순수 함수라서 화면 없이도 테스트할 수 있어요.

원본 Java 코드와 비교하면 이렇게 이어져요.

| 원본 (Java) | 2.0 (JS) |
|---|---|
| `Recipe.java` | `data/recipes.js`의 레시피 객체 |
| `RecipeManager.findRecipes()` | `core/recommend.js`의 `recommend()` |
| `RecipeManager.saveRecipe()` / `loadRecipes()` | `core/store.js`의 `saveRecipe()` / `recipes()` |
| `FavoriteManager` | `core/actions.js`의 `toggleFav()` |
| `Main.java` (메뉴 반복문) | `main.js` (이벤트 연결) |

## 실행
ES 모듈(`import`)을 쓰기 때문에 `index.html`을 더블클릭하면 브라우저 보안 정책으로 스크립트가 막혀요. 아래처럼 로컬 서버로 열어 주세요.

```bash
# 방법 1: Python
python -m http.server 8000
# 방법 2: Node
npx serve .
```
그다음 브라우저에서 `http://localhost:8000` 을 열면 돼요. VS Code의 Live Server 확장으로 열어도 되고, GitHub Pages에 올리면 바로 동작해요.

데이터는 브라우저(localStorage)에 저장돼요.

## 기술
HTML, CSS, JavaScript (ES 모듈, 프레임워크 없음)
