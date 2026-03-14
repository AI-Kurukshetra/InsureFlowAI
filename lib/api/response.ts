import { NextResponse } from "next/server";

export function apiSuccess<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ data, error: null }, init);
}

export function apiError(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    {
      data: null,
      error: {
        message,
        details
      }
    },
    { status }
  );
}
