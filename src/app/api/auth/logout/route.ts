import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST() {
  const response = NextResponse.json({ success: true, message: "Logged out successfully" });
  response.cookies.set("placeflow_user", "", {
    path: "/",
    expires: new Date(0),
  });
  return response;
}
