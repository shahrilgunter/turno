import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// OAuth return point: exchanges the provider code for a session cookie, then opens /jobs.
export async function GET(request: NextRequest) {
  const url = request.nextUrl.clone();
  const code = url.searchParams.get("code");
  if (code) {
    const supabase = await supabaseServer();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      url.pathname = "/jobs";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }
  url.pathname = "/login";
  url.search = "?error=oauth";
  return NextResponse.redirect(url);
}
