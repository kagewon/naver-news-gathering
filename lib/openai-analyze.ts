import OpenAI from "openai";

export type SentimentLabel = "긍정" | "부정" | "중립" | "혼합";

export type NewsCategory =
  | "정치"
  | "경제"
  | "사회"
  | "IT_과학"
  | "국제"
  | "문화"
  | "스포츠"
  | "기타";

export type KeywordWithImportance = {
  term: string;
  importance: number;
  reason: string;
};

export type SentimentBlock = {
  label: SentimentLabel;
  confidence: number;
  rationale: string;
};

export type ArticleAnalysis = {
  index: number;
  summary: string;
  keywords: KeywordWithImportance[];
  sentiment: SentimentBlock;
  category: NewsCategory;
  category_confidence: number;
};

export type TrendInsights = {
  emerging_themes: string[];
  keyword_cooccurrence_summary: string;
  one_paragraph_outlook: string;
};

export type NewsBatchAnalysis = {
  overall_summary: string;
  overall_sentiment: SentimentBlock;
  trend_insights: TrendInsights;
  articles: ArticleAnalysis[];
};

/** OpenAI strict JSON Schema: every object key listed in `required`. */
const ANALYSIS_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "overall_summary",
    "overall_sentiment",
    "trend_insights",
    "articles",
  ],
  properties: {
    overall_summary: {
      type: "string",
      description: "전체 기사 묶음을 2~4문장 한국어로 요약. 스니펫 한계를 언급하지 말 것.",
    },
    overall_sentiment: {
      type: "object",
      additionalProperties: false,
      required: ["label", "confidence", "rationale"],
      properties: {
        label: {
          type: "string",
          enum: ["긍정", "부정", "중립", "혼합"],
          description: "묶음 전체의 지배적 톤",
        },
        confidence: {
          type: "number",
          description: "0~1 사이 확신도",
        },
        rationale: {
          type: "string",
          description: "왜 이 감정으로 판단했는지 한두 문장 근거",
        },
      },
    },
    trend_insights: {
      type: "object",
      additionalProperties: false,
      required: [
        "emerging_themes",
        "keyword_cooccurrence_summary",
        "one_paragraph_outlook",
      ],
      properties: {
        emerging_themes: {
          type: "array",
          description: "이번 검색 결과에서 반복되거나 부상하는 주제 키워드",
          items: { type: "string" },
        },
        keyword_cooccurrence_summary: {
          type: "string",
          description: "함께 자주 등장하는 키워드/주제 관계를 1~3문장으로",
        },
        one_paragraph_outlook: {
          type: "string",
          description: "대립 구도·쟁점·향후 촉각을 한 단락으로",
        },
      },
    },
    articles: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "index",
          "summary",
          "keywords",
          "sentiment",
          "category",
          "category_confidence",
        ],
        properties: {
          index: {
            type: "integer",
            description: "입력 목록의 순번(1부터)",
          },
          summary: {
            type: "string",
            description: "해당 기사 스니펫 기반 2~3문장 한국어 요약",
          },
          keywords: {
            type: "array",
            maxItems: 8,
            items: {
              type: "object",
              additionalProperties: false,
              required: ["term", "importance", "reason"],
              properties: {
                term: { type: "string" },
                importance: {
                  type: "integer",
                  description: "1(낮음)~5(높음). 고유명사·핵심 사건이 높은 점수.",
                },
                reason: {
                  type: "string",
                  description: "중요도 근거 한 문장(없으면 빈 문자열)",
                },
              },
            },
          },
          sentiment: {
            type: "object",
            additionalProperties: false,
            required: ["label", "confidence", "rationale"],
            properties: {
              label: {
                type: "string",
                enum: ["긍정", "부정", "중립", "혼합"],
              },
              confidence: { type: "number" },
              rationale: {
                type: "string",
                description: "맥락 기반 근거 한두 문장",
              },
            },
          },
          category: {
            type: "string",
            enum: [
              "정치",
              "경제",
              "사회",
              "IT_과학",
              "국제",
              "문화",
              "스포츠",
              "기타",
            ],
          },
          category_confidence: {
            type: "number",
            description: "0~1",
          },
        },
      },
    },
  },
} as const;

const SYSTEM_PROMPT = `당신은 한국어 뉴스 분석가입니다. 입력은 네이버 뉴스 검색 결과의 제목과 짧은 설명(스니펫)뿐이며, 모두 새만금·인베스트데이(또는 인베스트 데이)와 연관된 기사로 이미 선별되었습니다. 트렌드 인사이트는 이 묶음 안에서의 공통 주제·쟁점에 집중하세요. 스니펫에 없는 사실을 지어내지 마세요. 불확실하면 중립적으로 표현하세요. 모든 설명과 요약은 한국어로 작성하세요.`;

export type ArticleInputLine = {
  index: number;
  title: string;
  description: string;
};

export async function analyzeNewsBatch(
  lines: ArticleInputLine[],
  apiKey: string,
  model?: string,
): Promise<NewsBatchAnalysis> {
  if (!lines.length) {
    throw new Error("분석할 기사가 없습니다.");
  }

  const openai = new OpenAI({ apiKey });
  const useModel = model?.trim() || "gpt-4o-mini";

  const userPayload = lines
    .map(
      (l) =>
        `[${l.index}] 제목: ${l.title}\n설명: ${l.description}`,
    )
    .join("\n\n");

  const userMessage = `아래 기사들을 분석하세요. 각 [번호]는 index로 그대로 반환해야 합니다.\n\n${userPayload}`;

  const completion = await openai.chat.completions.create({
    model: useModel,
    temperature: 0.35,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userMessage },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "news_batch_analysis",
        strict: true,
        schema: ANALYSIS_JSON_SCHEMA as unknown as Record<string, unknown>,
      },
    },
  });

  const choice = completion.choices[0];
  const content = choice?.message?.content;
  if (!content) {
    throw new Error("OpenAI 응답이 비어 있습니다.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("OpenAI JSON 파싱에 실패했습니다.");
  }

  return parsed as NewsBatchAnalysis;
}
