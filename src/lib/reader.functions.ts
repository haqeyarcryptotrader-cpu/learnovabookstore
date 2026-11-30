import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";

interface LaunchInput {
  bookId: string;
  accessToken?: string;
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const b64 = pem
    .replace(/-----BEGIN[ A-Z_-]+-----/g, "")
    .replace(/-----END[ A-Z_-]+-----/g, "")
    .replace(/\s+/g, "");
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function base64Url(obj: unknown): string {
  const str = typeof obj === "string" ? obj : JSON.stringify(obj);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export const generateReaderLaunchToken = createServerFn({ method: "POST" })
  .validator((input: LaunchInput) => input)
  .handler(async ({ data }) => {
    const { bookId, accessToken } = data;

    if (!bookId) {
      throw new Error("bookId is required");
    }

    const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
    const anonKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;

    if (!supabaseUrl || !anonKey) {
      throw new Error("Server database configuration is missing");
    }

    const supabase = createClient(supabaseUrl, anonKey, {
      global: accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : undefined,
    });

    // 1. Verify user identity
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      throw new Error("Please sign in first to access offline reading");
    }

    // 2. Check book purchase status
    const { data: book } = await supabase
      .from("books")
      .select("id, price, is_free")
      .eq("id", bookId)
      .maybeSingle();

    const isFree = Boolean(book?.is_free || (book?.price !== undefined && book?.price === 0));

    const { data: access } = await supabase
      .from("book_access")
      .select("id")
      .eq("user_id", user.id)
      .eq("book_id", bookId)
      .maybeSingle();

    if (!isFree && !access) {
      throw new Error("Book not purchased or access not granted");
    }

    // 3. Sign short-lived token using RS256
    const privateKeyPem = process.env.READER_SIGNING_PRIVATE_KEY;
    if (!privateKeyPem) {
      throw new Error("READER_SIGNING_PRIVATE_KEY is not configured in bookstore secrets");
    }

    const keyBuffer = pemToArrayBuffer(privateKeyPem);
    const privateKey = await crypto.subtle.importKey(
      "pkcs8",
      keyBuffer,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["sign"]
    );

    const now = Math.floor(Date.now() / 1000);
    const header = { alg: "RS256", typ: "JWT" };
    const payload = {
      sub: user.id,
      jti: crypto.randomUUID(),
      book_id: bookId,
      scope: "reader:launch",
      kind: isFree ? "free" : "purchased",
      offline_allowed: true,
      iss: "https://learnovabookstore.lovable.app",
      aud: "learnova-secure-reader",
      iat: now,
      exp: now + 300,
    };

    const unsignedToken = `${base64Url(header)}.${base64Url(payload)}`;
    const signatureBuffer = await crypto.subtle.sign(
      "RSASSA-PKCS1-v1_5",
      privateKey,
      new TextEncoder().encode(unsignedToken)
    );

    const sigBytes = new Uint8Array(signatureBuffer);
    let binarySig = "";
    for (let i = 0; i < sigBytes.length; i++) {
      binarySig += String.fromCharCode(sigBytes[i]);
    }
    const signature = btoa(binarySig).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const token = `${unsignedToken}.${signature}`;

    return { token };
  });
