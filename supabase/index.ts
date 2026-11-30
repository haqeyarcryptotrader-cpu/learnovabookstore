import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { importPKCS8, SignJWT } from "https://esm.sh/jose@5.2.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: req.headers.get("Authorization")! } } }
    );

    // 1. Verify user is logged in
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { bookId } = await req.json();
    if (!bookId) {
      return new Response(JSON.stringify({ error: "bookId required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 2. Check book purchase status
    const { data: book } = await supabase
      .from("books")
      .select("id, price, is_free")
      .eq("id", bookId)
      .single();

    const isFree = Boolean(book?.is_free || book?.price === 0);

    const { data: access } = await supabase
      .from("book_access")
      .select("id")
      .eq("user_id", user.id)
      .eq("book_id", bookId)
      .maybeSingle();

    if (!isFree && !access) {
      return new Response(JSON.stringify({ error: "Book not purchased" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 3. Sign short-lived launch token (valid for 5 minutes)
    const privateKeyPem = Deno.env.get("READER_SIGNING_PRIVATE_KEY");
    if (!privateKeyPem) {
      throw new Error("READER_SIGNING_PRIVATE_KEY secret is not set");
    }

    const privateKey = await importPKCS8(privateKeyPem, "RS256");
    const now = Math.floor(Date.now() / 1000);

    const token = await new SignJWT({
      sub: user.id,
      jti: crypto.randomUUID(),
      book_id: String(bookId),
      scope: "reader:launch",
      kind: isFree ? "free" : "purchased",
      offline_allowed: true,
    })
      .setProtectedHeader({ alg: "RS256", typ: "JWT" })
      .setIssuer("https://learnovabookstore.lovable.app")
      .setAudience("learnova-secure-reader")
      .setIssuedAt(now)
      .setExpirationTime(now + 300)
      .sign(privateKey);

    return new Response(JSON.stringify({ token }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
