import { NextRequest, NextResponse } from "next/server";
import {
  ApiClientError,
  fetchPublishedNewsPaginated,
  normalizeSearchQuery,
} from "@/lib/api";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = normalizeSearchQuery(searchParams.get("q") || "");
  const limitParam = Number.parseInt(searchParams.get("limit") || "5", 10);
  const limit = Number.isFinite(limitParam)
    ? Math.min(10, Math.max(1, limitParam))
    : 5;

  if (q.length < 2) {
    return NextResponse.json({
      success: true,
      message: "Query too short",
      data: [],
      meta: { page: 1, limit, total: 0, totalPages: 0 },
    });
  }

  try {
    const { articles, meta } = await fetchPublishedNewsPaginated({
      q,
      page: 1,
      limit,
    });

    return NextResponse.json({
      success: true,
      message: "Search suggestions fetched",
      data: articles,
      meta,
    });
  } catch (error) {
    const status = error instanceof ApiClientError && error.status > 0 ? error.status : 500;
    const message =
      error instanceof Error ? error.message : "Failed to load search suggestions";

    return NextResponse.json(
      { success: false, message },
      { status }
    );
  }
}
