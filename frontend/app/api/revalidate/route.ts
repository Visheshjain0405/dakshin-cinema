import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import {
  collectRevalidationTargets,
  parseRevalidationPayload,
  verifyRevalidationSecret,
} from "@/lib/revalidate";

export async function POST(request: Request) {
  const configuredSecret = process.env.REVALIDATION_SECRET;
  if (!configuredSecret) {
    return NextResponse.json(
      { success: false, message: "Revalidation is not configured" },
      { status: 503 }
    );
  }

  const headerSecret = request.headers.get("x-revalidate-secret");
  const authHeader = request.headers.get("authorization");
  const bearerSecret = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : undefined;

  if (!verifyRevalidationSecret(headerSecret || bearerSecret, configuredSecret)) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid JSON payload" },
      { status: 400 }
    );
  }

  const payload = parseRevalidationPayload(body);
  if (!payload) {
    return NextResponse.json(
      { success: false, message: "Invalid revalidation payload" },
      { status: 400 }
    );
  }

  const { paths, tags } = collectRevalidationTargets(payload);

  for (const tag of tags) {
    revalidateTag(tag);
  }
  for (const path of paths) {
    revalidatePath(path);
  }

  return NextResponse.json({
    success: true,
    revalidated: true,
    paths,
    tags,
    timestamp: new Date().toISOString(),
  });
}
