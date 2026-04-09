import { NextRequest, NextResponse } from "next/server";
import { fetchNewsUntilTopicMatches, type NewsDateRange } from "@/lib/naver-news";
import { analyzeNewsBatch } from "@/lib/openai-analyze";

const OUTPUT_LIMIT = 15;

function jsonError(message: string, status: number, source?: string) {
  return NextResponse.json(
    { error: message, ...(source ? { source } : {}) },
    { status },
  );
}

export async function POST(req: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError("JSON 본문이 필요합니다.", 400);
    }

    const b = body as Record<string, unknown>;
    const keyword = String(b.keyword ?? "").trim();
    const range = (b.range ?? "none") as NewsDateRange;

    if (!keyword) {
      return jsonError("검색 키워드를 입력해 주세요.", 400);
    }

    if (!["none", "today", "week"].includes(range)) {
      return jsonError("유효하지 않은 기간입니다.", 400);
    }

    const clientId = process.env.NAVER_CLIENT_ID;
    const clientSecret = process.env.NAVER_CLIENT_SECRET;
    const openaiKey = process.env.OPENAI_API_KEY;

    if (!clientId || !clientSecret) {
      return jsonError(
        "NAVER_CLIENT_ID / NAVER_CLIENT_SECRET 환경 변수를 설정하세요.",
        500,
      );
    }
    if (!openaiKey) {
      return jsonError("OPENAI_API_KEY 환경 변수를 설정하세요.", 500);
    }

    const { items, naver_total_hint } = await fetchNewsUntilTopicMatches({
      query: keyword,
      range,
      want: OUTPUT_LIMIT,
      clientId,
      clientSecret,
    });

    if (!items.length) {
      return NextResponse.json({
        query: keyword,
        range,
        naver_total_hint: naver_total_hint ?? 0,
        filtered_count: 0,
        overall_summary: null,
        overall_sentiment: null,
        trend_insights: null,
        articles: [],
        notice:
          "제목·스니펫에 ‘새만금’ 또는 ‘인베스트데이’(인베스트 데이)가 포함된 기사가 없습니다. 키워드를 바꾸거나 기간을 넓혀 보세요.",
      });
    }

    const forAi = items;
    const lines = forAi.map((item, i) => ({
      index: i + 1,
      title: item.title,
      description: item.description.slice(0, 800),
    }));

    const analysis = await analyzeNewsBatch(
      lines,
      openaiKey,
      process.env.OPENAI_MODEL,
    );

    const byIndex = new Map(analysis.articles.map((a) => [a.index, a]));

    const articlesOut = forAi.map((item, i) => {
      const ai = byIndex.get(i + 1) ?? null;
      return {
        title: item.title,
        description: item.description,
        link: item.link,
        originallink: item.originallink,
        pubDate: item.pubDate,
        ai,
      };
    });

    return NextResponse.json({
      query: keyword,
      range,
      naver_total_hint: naver_total_hint ?? 0,
      filtered_count: items.length,
      overall_summary: analysis.overall_summary,
      overall_sentiment: analysis.overall_sentiment,
      trend_insights: analysis.trend_insights,
      articles: articlesOut,
      notice:
        "새만금·인베스트데이 관련 기사만 최대 15건 표시합니다. 요약·트렌드는 스니펫 기준이며 원문 전체를 반영하지 않을 수 있습니다.",
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "알 수 없는 오류";
    const naver = /naver/i.test(message);
    const openai = /openai|OpenAI|API key|json_schema/i.test(message);
    const source = naver ? "naver" : openai ? "openai" : "server";
    return jsonError(message, 500, source);
  }
}
