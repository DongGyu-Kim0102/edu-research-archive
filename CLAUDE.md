# CLAUDE.md — 이 저장소에서 작업하는 AI 코딩 도우미를 위한 안내

연구실 공개 홈페이지 + 비공개 연구실 워크스페이스(React 19 + Vite + Tailwind 4, Firebase Auth/Firestore, Vercel 서버 함수, Claude API).
사용자는 비개발자 교수·연구원이므로 코드 주석과 화면 문구, 문서는 **쉬운 한국어**로 씁니다.

## 구조
- `src/workspace/schema.js` — 엔티티별 입력 칸 설계. `RecordForm.jsx` 가 이것을 보고 양식을 그림. 필드 추가는 여기서.
- `src/workspace/views/*.jsx` — 화면. 메뉴 등록은 `Workspace.jsx` 의 `SECTIONS`.
- `src/workspace/useWorkspaceData.js` — 권한에 맞는 Firestore 실시간 구독 (규칙은 필터가 아니므로 `visibility=='lab'` / `accessIds array-contains uid` 질의만 사용).
- `src/workspace/api.js` — 저장 시 `accessIds` 계산, 연구 주제 참여자 변경 시 하위 문서 동기화, `/api/ai` 호출.
- `shared/access.js` — 역할·공개 범위 판단 (브라우저·서버 공용). `firestore.rules` 와 항상 같은 기준이어야 함.
- `firestore.rules` — 최종 보안 관문. `tests/firestore.rules.test.js` 로 검증.
- `api/ai.js` — AI 서버 함수 (토큰 검증 → 역할 → 한도 → 권한 있는 자료만 수집 → Claude → 보고서 저장).
- `server/aiModes.js` — AI 모드(지시문 + JSON 스키마). `server/context.js` — 자료를 텍스트로. `server/claude.js` — SDK 호출.

## 반드시 지킬 것
- 비밀 값(API 키, 서비스 계정)은 서버 환경 변수에만. `VITE_` 접두사 금지, 코드·문서에 실제 값 금지.
  예외: 공개 홈페이지의 Gemini 초고 생성(`src/utils/gemini.js`)은 사용자 결정에 따라 서버 없이 브라우저에서 호출하며, 키는 관리자 브라우저의 `localStorage('gemini_api_key')` 에만 둔다. 이 키를 코드·.env·Firestore 에 넣지 말 것.
- 관리자 SDK 는 규칙을 우회하므로 서버에서 문서를 AI 에 넘기기 전 `canRead()` 로 반드시 거를 것.
- AI 보고서 공개 범위는 사용된 자료 중 가장 엄격한 범위를 따름 (`reportAccess`).
- 권한 관련 변경 시: `shared/access.js` ↔ `firestore.rules` 함께 수정 + 규칙 테스트 추가.
- 새 컬렉션: `WORKSPACE_COLLECTIONS`, rules 의 `isWorkspace()`, schema, (AI용) `server/context.js` 모두 갱신.
- 사용자 입력 링크는 `safeUrl()` 로만 렌더링.
- Claude 모델 기본값 `claude-opus-5-5`, 구조화 출력(`output_config.format`), `fallbacks: "default"` 유지. 모델은 `AI_MODEL` 환경 변수로 교체.
- 새 의존성은 꼭 필요할 때만.

## 확인 방법
- `npm test` (서버 로직 + 보안 규칙, 규칙 테스트는 Java 25+ 필요)
- `npm run build`
- `npm run dev:emu` — 에뮬레이터 + 역할별 연습 계정(김교수/박연구원/최연구원/정협력/신입생)으로 화면 확인

자세한 내용: `docs/05-기능-추가-가이드.md`
