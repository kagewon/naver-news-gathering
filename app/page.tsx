"use client";

import { useCallback, useState } from "react";

type Range = "none" | "today" | "week";

type SentimentBlock = {
  label: string;
  confidence: number;
  rationale: string;
};

type TrendInsights = {
  emerging_themes: string[];
  keyword_cooccurrence_summary: string;
  one_paragraph_outlook: string;
};

type KeywordWithImportance = {
  term: string;
  importance: number;
  reason: string;
};

type ArticleAi = {
  index: number;
  summary: string;
  keywords: KeywordWithImportance[];
  sentiment: SentimentBlock;
  category: string;
  category_confidence: number;
} | null;

type ArticleRow = {
  title: string;
  description: string;
  link: string;
  originallink: string;
  pubDate: string;
  ai: ArticleAi;
};

type ApiSuccess = {
  query: string;
  range: Range;
  naver_total_hint: number;
  filtered_count: number;
  overall_summary: string | null;
  overall_sentiment: SentimentBlock | null;
  trend_insights: TrendInsights | null;
  articles: ArticleRow[];
  notice: string | null;
};

type ApiErrorBody = {
  error: string;
  source?: string;
};

const PRESETS = ["새만금 인베스트데이", "새만금", "인베스트데이"];

function sentimentStyles(label: string): string {
  switch (label) {
    case "긍정":
      return "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 ring-emerald-500/30";
    case "부정":
      return "bg-rose-500/15 text-rose-800 dark:text-rose-300 ring-rose-500/30";
    case "혼합":
      return "bg-amber-500/15 text-amber-900 dark:text-amber-200 ring-amber-500/30";
    default:
      return "bg-zinc-500/15 text-zinc-800 dark:text-zinc-300 ring-zinc-500/30";
  }
}

export default function Home() {
  const [keyword, setKeyword] = useState("새만금 인베스트데이");
  const [range, setRange] = useState<Range>("none");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorSource, setErrorSource] = useState<string | null>(null);
  const [data, setData] = useState<ApiSuccess | null>(null);

  const runSearch = useCallback(async () => {
    setError(null);
    setErrorSource(null);
    setData(null);
    const q = keyword.trim();
    if (!q) {
      setError("검색 키워드를 입력해 주세요.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/news-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: q, range }),
      });
      const json = (await res.json()) as ApiSuccess & ApiErrorBody;
      if (!res.ok) {
        setError(json.error || `요청 실패 (${res.status})`);
        setErrorSource(json.source ?? null);
        return;
      }
      setData(json as ApiSuccess);
    } catch (e) {
      setError(e instanceof Error ? e.message : "네트워크 오류");
      setErrorSource("network");
    } finally {
      setLoading(false);
    }
  }, [keyword, range]);

  return (
    <div className="min-h-full bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10 sm:px-6">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            네이버 뉴스 AI 요약
          </h1>
          <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            검색 후 제목·스니펫에 새만금 또는 인베스트데이(인베스트 데이)가 들어간 기사만 골라 최대 15건까지 보여 주고,
            트렌드 인사이트와 기사별 요약은 그 목록만을 기준으로 생성합니다.
          </p>
        </header>

        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-col gap-4">
            <div>
              <label
                htmlFor="keyword"
                className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300"
              >
                키워드
              </label>
              <input
                id="keyword"
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && runSearch()}
                placeholder="예: 새만금 인베스트데이, 전북특별자치도"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-base outline-none ring-0 transition focus:border-zinc-400 focus:bg-white dark:border-zinc-700 dark:bg-zinc-950 dark:focus:border-zinc-500 dark:focus:bg-zinc-900"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="text-xs text-zinc-500">빠른 입력:</span>
                {PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setKeyword(p)}
                    className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <fieldset>
              <legend className="mb-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
                기간 (게재일, KST)
              </legend>
              <div className="flex flex-wrap gap-4 text-sm">
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="range"
                    checked={range === "none"}
                    onChange={() => setRange("none")}
                    className="accent-zinc-900 dark:accent-zinc-100"
                  />
                  전체
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="range"
                    checked={range === "today"}
                    onChange={() => setRange("today")}
                    className="accent-zinc-900 dark:accent-zinc-100"
                  />
                  오늘
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="range"
                    checked={range === "week"}
                    onChange={() => setRange("week")}
                    className="accent-zinc-900 dark:accent-zinc-100"
                  />
                  이번주 (최근 7일)
                </label>
              </div>
            </fieldset>

            <button
              type="button"
              disabled={loading}
              onClick={runSearch}
              className="inline-flex h-11 items-center justify-center rounded-xl bg-zinc-900 px-5 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              {loading ? "분석 중…" : "검색 및 요약"}
            </button>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-100"
          >
            <p className="font-medium">{error}</p>
            {errorSource && (
              <p className="mt-1 text-xs opacity-80">출처: {errorSource}</p>
            )}
          </div>
        )}

        {data && (
          <>
            {data.notice && (
              <p className="text-center text-xs text-zinc-500 dark:text-zinc-400">
                {data.notice}
              </p>
            )}

            {data.articles.length === 0 ? (
              <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
                표시할 뉴스가 없습니다.
              </p>
            ) : (
              <>
                {(data.overall_summary || data.overall_sentiment || data.trend_insights) && (
                  <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                    <h2 className="text-lg font-semibold">종합 인사이트</h2>
                    {data.overall_summary && (
                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                          전체 요약
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed">{data.overall_summary}</p>
                      </div>
                    )}
                    {data.overall_sentiment && (
                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                          전체 감정
                        </h3>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${sentimentStyles(data.overall_sentiment.label)}`}
                          >
                            {data.overall_sentiment.label}
                          </span>
                          <span className="text-xs text-zinc-500">
                            확신도 {(data.overall_sentiment.confidence * 100).toFixed(0)}%
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">
                          {data.overall_sentiment.rationale}
                        </p>
                      </div>
                    )}
                    {data.trend_insights && (
                      <div className="space-y-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                          트렌드 인사이트
                        </h3>
                        {data.trend_insights.emerging_themes.length > 0 && (
                          <div>
                            <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                              부상 주제
                            </p>
                            <ul className="mt-1 flex flex-wrap gap-2">
                              {data.trend_insights.emerging_themes.map((t) => (
                                <li
                                  key={t}
                                  className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs dark:bg-zinc-800"
                                >
                                  {t}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        <div>
                          <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                            키워드 공출현
                          </p>
                          <p className="mt-1 text-sm leading-relaxed">
                            {data.trend_insights.keyword_cooccurrence_summary}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                            한눈에 보기
                          </p>
                          <p className="mt-1 text-sm leading-relaxed">
                            {data.trend_insights.one_paragraph_outlook}
                          </p>
                        </div>
                      </div>
                    )}
                    <p className="text-xs text-zinc-400">
                      새만금·인베스트데이 관련 {data.filtered_count}건 표시 (최대 15건) · 네이버 검색 total 힌트{" "}
                      {data.naver_total_hint}
                    </p>
                  </section>
                )}

                <h2 className="text-lg font-semibold">기사별 분석</h2>
                <ul className="flex flex-col gap-4">
                  {data.articles.map((row, idx) => (
                    <li
                      key={`${row.link}-${idx}`}
                      className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
                    >
                      <a
                        href={row.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-base font-semibold text-zinc-900 underline-offset-2 hover:underline dark:text-zinc-50"
                      >
                        {row.title}
                      </a>
                      <p className="mt-1 text-xs text-zinc-500">{row.pubDate}</p>
                      {row.ai ? (
                        <div className="mt-4 space-y-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-indigo-500/10 px-2 py-0.5 text-xs font-medium text-indigo-800 dark:text-indigo-200">
                              {row.ai.category}
                            </span>
                            <span className="text-xs text-zinc-500">
                              주제 확신도 {(row.ai.category_confidence * 100).toFixed(0)}%
                            </span>
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${sentimentStyles(row.ai.sentiment.label)}`}
                            >
                              {row.ai.sentiment.label}
                            </span>
                            <span className="text-xs text-zinc-500">
                              {(row.ai.sentiment.confidence * 100).toFixed(0)}%
                            </span>
                          </div>
                          <p className="text-sm leading-relaxed">{row.ai.summary}</p>
                          <p className="text-xs text-zinc-600 dark:text-zinc-400">
                            감정 근거: {row.ai.sentiment.rationale}
                          </p>
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                              키워드 (중요도)
                            </p>
                            <ul className="mt-2 flex flex-col gap-1.5">
                              {[...row.ai.keywords]
                                .sort((a, b) => b.importance - a.importance)
                                .map((k) => (
                                  <li
                                    key={k.term}
                                    className="flex flex-wrap items-baseline gap-2 text-sm"
                                  >
                                    <span className="font-medium">{k.term}</span>
                                    <span className="text-xs text-zinc-500">
                                      중요도 {k.importance}/5
                                    </span>
                                    {k.reason ? (
                                      <span className="w-full text-xs text-zinc-600 dark:text-zinc-400">
                                        {k.reason}
                                      </span>
                                    ) : null}
                                  </li>
                                ))}
                            </ul>
                          </div>
                        </div>
                      ) : (
                        <p className="mt-2 text-sm text-amber-800 dark:text-amber-200">
                          AI 분석 블록을 찾지 못했습니다.
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
