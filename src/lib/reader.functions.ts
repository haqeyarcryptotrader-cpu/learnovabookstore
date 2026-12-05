import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";

interface LaunchInput {
  bookId: string;
  accessToken?: string;
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const clean = pem.replace(/-----[ A-Z0-9_-]+-----/g, "").replace(/\s+/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  if (pem.includes("BEGIN RSA PRIVATE KEY")) {
    const len = bytes.length;
    const lenBytes =
      len < 128
        ? [len]
        : len < 256
        ? [0x81, len]
        : len < 65536
        ? [0x82, (len >> 8) & 0xff, len & 0xff]
        : [0x83, (len >> 16) & 0xff, (len >> 8) & 0xff, len & 0xff];

    const inner = [
      0x02, 0x01, 0x00,
      0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00,
      0x04, ...lenBytes, ...bytes
    ];
    const totalLen = inner.length;
    const totalLenBytes =
      totalLen < 128
        ? [totalLen]
        : totalLen < 256
        ? [0x81, totalLen]
        : totalLen < 65536
        ? [0x82, (totalLen >> 8) & 0xff, totalLen & 0xff]
        : [0x83, (totalLen >> 16) & 0xff, (totalLen >> 8) & 0xff, totalLen & 0xff];

    return new Uint8Array([0x30, ...totalLenBytes, ...inner]).buffer;
  }

  return bytes.buffer;
}

function base64Url(obj: unknown): string {
  const str = typeof obj === "string" ? obj : JSON.stringify(obj);
  // UTF-8 encode first so Pashto/Dari/Arabic titles don't break btoa (Latin1-only)
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export const generateReaderLaunchToken = createServerFn({ method: "POST" })
  .validator((input: LaunchInput) => input)
  .handler(async ({ data }) => {
    const { bookId, accessToken } = data;

    if (!bookId) {
      throw new Error("bookId is required");
    }

    if (!accessToken) {
      throw new Error("Please sign in first to access offline reading / لومړی ننوځئ");
    }

    const DEFAULT_SUPABASE_URL = "https://dexdpvyxoyamondalkta.supabase.co";
    const DEFAULT_ANON_KEY = "sb_publishable_HyxkSNh0E1MfnVLRSzxtFw_f84U7rFX";

    const supabaseUrl =
      (typeof process !== "undefined" && (process.env["SUPABASE_URL"] || process.env["VITE_SUPABASE_URL"])) ||
      import.meta.env["VITE_SUPABASE_URL"] ||
      DEFAULT_SUPABASE_URL;

    const supabaseKey =
      (typeof process !== "undefined" && (process.env["SUPABASE_SERVICE_ROLE_KEY"] || process.env["SUPABASE_PUBLISHABLE_KEY"] || process.env["VITE_SUPABASE_PUBLISHABLE_KEY"])) ||
      import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ||
      DEFAULT_ANON_KEY;

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
    });

    // 1. Verify user identity
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    if (authError || !user) {
      throw new Error("Please sign in first to access offline reading / د کاروونکي تایید ونه شو");
    }

    // 2. Check book details and access
    const { data: book, error: bookError } = await supabase
      .from("books")
      .select("id, title, author, soft_price")
      .eq("id", bookId)
      .maybeSingle();

    if (bookError || !book) {
      throw new Error("Book not found / کتاب ونه موندل شو");
    }

    const isFree = book.soft_price !== null && Number(book.soft_price) === 0;

    if (!isFree) {
      const { data: access } = await supabase
        .from("book_access")
        .select("book_id")
        .eq("user_id", user.id)
        .eq("book_id", bookId)
        .maybeSingle();

      if (!access) {
        throw new Error("Book not purchased or access not granted / دا کتاب تاسو نه دی اخیستی");
      }
    }

    // 3. Get secure PDF link
    const { data: pdfUrl } = await supabase.rpc("reader_pdf_link", { _book_id: bookId });

    // 4. Sign token
    const privateKeyPem =
      (typeof process !== "undefined" && process.env["READER_SIGNING_PRIVATE_KEY"]) || "";

    if (!privateKeyPem) {
      throw new Error("READER_SIGNING_PRIVATE_KEY is not configured in bookstore backend secrets");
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
      book_title: book.title || "Learnova Book",
      pdf_url: pdfUrl || "",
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
