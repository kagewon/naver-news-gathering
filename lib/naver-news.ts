export type NewsDateRange = "none" | "today" | "week";

export type NaverNewsItem = {
  title: string;
  originallink: string;
  link: string;
  description: string;
  pubDate: string;
};

export type NaverNewsResponse = {
  lastBuildDate?: string;
  total?: number;
  start?: number;
  display?: number;
  items?: NaverNewsItem[];
};

const NAVER_NEWS_URL = "https://openapi.naver.com/v1/search/news.json";

/** Strip HTML tags and common entities from Naver snippets. */
export function stripNaverHtml(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function toKstYmd(d: Date): string {
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" });
}

/** 오늘: KST 기준 당일 게재만 유지. */
export function filterByTodayKst(items: NaverNewsItem[]): NaverNewsItem[] {
  const today = toKstYmd(new Date());
  return items.filter((item) => {
    const t = new Date(item.pubDate);
    if (Number.isNaN(t.getTime())) return false;
    return toKstYmd(t) === today;
  });
}

/**
 * 이번주: 현재 시각 기준 최근 7일(rolling)로 필터.
 * (고정 ISO 주 대신 API 결과 변동에 덜 민감함.)
 */
export function filterByLast7DaysKst(items: NaverNewsItem[]): NaverNewsItem[] {
  const now = Date.now();
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  return items.filter((item) => {
    const t = new Date(item.pubDate).getTime();
    if (Number.isNaN(t)) return false;
    return t >= now - weekMs && t <= now;
  });
}

export function applyDateRange(
  items: NaverNewsItem[],
  range: NewsDateRange,
): NaverNewsItem[] {
  if (range === "today") return filterByTodayKst(items);
  if (range === "week") return filterByLast7DaysKst(items);
  return items;
}

/** 제목·스니펫에 새만금 또는 인베스트데이(띄어쓰기 변형 포함)가 포함된 기사만 통과 */
const TOPIC_SUBSTRINGS = ["새만금", "인베스트데이", "인베스트 데이"] as const;

export function matchesSaemangeumInvestDayTopic(item: NaverNewsItem): boolean {
  const text = `${item.title} ${item.description}`;
  return TOPIC_SUBSTRINGS.some((s) => text.includes(s));
}

const NAVER_MAX_START = 1000;

/**
 * 최신순으로 페이지를 넘기며, 기간 필터 + 주제 필터를 만족하는 기사를 `want`개까지 수집합니다.
 */
export async function fetchNewsUntilTopicMatches(params: {
  query: string;
  range: NewsDateRange;
  want: number;
  clientId: string;
  clientSecret: string;
}): Promise<{ items: NaverNewsItem[]; naver_total_hint?: number }> {
  const { query, range, want, clientId, clientSecret } = params;
  const matches: NaverNewsItem[] = [];
  const seenLink = new Set<string>();
  let start = 1;
  const display = 100;
  let naver_total_hint: number | undefined;

  while (matches.length < want && start <= NAVER_MAX_START) {
    const raw = await fetchNaverNews({
      query,
      display,
      start,
      sort: "date",
      clientId,
      clientSecret,
    });
    if (naver_total_hint === undefined) naver_total_hint = raw.total;

    const batch = (raw.items ?? []).map(normalizeNewsItem);
    if (!batch.length) break;

    const ranged = applyDateRange(batch, range);
    for (const item of ranged) {
      if (!matchesSaemangeumInvestDayTopic(item)) continue;
      if (seenLink.has(item.link)) continue;
      seenLink.add(item.link);
      matches.push(item);
      if (matches.length >= want) break;
    }

    if (batch.length < display) break;
    start += display;
  }

  return { items: matches.slice(0, want), naver_total_hint };
}

export type FetchNaverNewsParams = {
  query: string;
  display?: number;
  start?: number;
  sort?: "sim" | "date";
  clientId: string;
  clientSecret: string;
};

export async function fetchNaverNews(
  params: FetchNaverNewsParams,
): Promise<NaverNewsResponse> {
  const {
    query,
    display = 30,
    start = 1,
    sort = "date",
    clientId,
    clientSecret,
  } = params;

  const url = new URL(NAVER_NEWS_URL);
  url.searchParams.set("query", query);
  url.searchParams.set("display", String(Math.min(display, 100)));
  url.searchParams.set("start", String(start));
  url.searchParams.set("sort", sort);

  const res = await fetch(url.toString(), {
    headers: {
      "X-Naver-Client-Id": clientId,
      "X-Naver-Client-Secret": clientSecret,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `Naver news API error ${res.status}: ${text.slice(0, 200) || res.statusText}`,
    );
  }

  return (await res.json()) as NaverNewsResponse;
}

export function normalizeNewsItem(item: NaverNewsItem): NaverNewsItem {
  return {
    ...item,
    title: stripNaverHtml(item.title),
    description: stripNaverHtml(item.description),
  };
}
