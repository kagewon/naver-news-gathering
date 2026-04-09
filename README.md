# 네이버 뉴스 AI 요약
NAVER NEWS 
네이버 뉴스 검색 API로 기사를 가져온 뒤, OpenAI로 요약·키워드(중요도)·맥락 기반 감정·주제 분류·트렌드 인사이트를 생성하는 [Next.js](https://nextjs.org) 웹 앱입니다.

## 기능

- 키워드 검색 + 기간 필터(전체 / 오늘 KST / 최근 7일)
- 제목·스니펫에 **새만금** 또는 **인베스트데이**(인베스트 데이)가 포함된 기사만 선별해 **최대 15건** 분석
- 종합 요약, 전체 감정, 트렌드 인사이트, 기사별 카드 UI

## 사전 요건

- Node.js 20 이상 권장
- [네이버 개발자센터](https://developers.naver.com/) 애플리케이션(Client ID / Client Secret)
- [OpenAI](https://platform.openai.com/) API 키

## 설치

```bash
npm install
```

## 환경 변수

**API 키는 저장소에 올리지 마세요.** 프로젝트 루트에 `.env.local` 파일을 만들고 값을 넣습니다.

`.env.example`을 복사해 사용할 수 있습니다.

| 변수 | 설명 |
|------|------|
| `NAVER_CLIENT_ID` | 네이버 앱 Client ID |
| `NAVER_CLIENT_SECRET` | 네이버 앱 Client Secret |
| `OPENAI_API_KEY` | OpenAI API 키 |
| `OPENAI_MODEL` | (선택) 기본값 `gpt-4o-mini` |

```bash
cp .env.example .env.local
# .env.local을 편집해 실제 키 입력
```

`.gitignore`에 `.env.local`이 포함되어 있어 `git push` 시 제외됩니다.

## 실행

```bash
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000) 을 엽니다.

```bash
npm run build
npm start
```

## 프로젝트 구조

- `app/page.tsx` — 검색 UI 및 결과
- `app/api/news-summary/route.ts` — 네이버 검색 → 주제·기간 필터 → OpenAI 분석 API
- `lib/naver-news.ts` — 네이버 뉴스 API 클라이언트, 날짜·주제 필터
- `lib/openai-analyze.ts` — Structured Outputs(JSON Schema) 기반 배치 분석

## 주의 사항

- 뉴스 본문이 아닌 **검색 스니펫** 기준이라 요약·분석에는 한계가 있습니다.
- 네이버·OpenAI API **호출 한도·약관**을 준수해야 합니다.

## 라이선스

Private 프로젝트로 두거나, 배포 시 각 API 이용약관을 따르세요.
