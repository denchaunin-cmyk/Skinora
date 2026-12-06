
import crypto from "node:crypto";

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    }
  });
}

function getCookie(request, name) {
  const cookies = request.headers.get("cookie") || "";

  for (const part of cookies.split(";")) {
    const [key, ...value] = part.trim().split("=");

    if (key === name) {
      return value.join("=");
    }
  }

  return null;
}

function verifySession(token, secret) {
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payload, signature] = parts;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  const a = Buffer.from(signature);
  const b = Buffer.from(expected);

  if (a.length !== b.length) return null;
  if (!crypto.timingSafeEqual(a, b)) return null;

  try {
    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString()
    );

    if (!data.steamId || !data.exp || Date.now() > data.exp) {
      return null;
    }

    return data;
  } catch {
    return null;
  }
}

export default async (request) => {
  const secret = process.env.SESSION_SECRET;
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SECRET_KEY;

  if (!secret || !supabaseUrl || !supabaseKey) {
    return jsonResponse({ error: "Server configuration error" }, 500);
  }

  const token = getCookie(request, "skinora_session");
  const session = verifySession(token, secret);

  if (!session) {
    return jsonResponse({ authenticated: false }, 401);
  }

  const query = new URLSearchParams({
    select: "steam_id,username,avatar_url,demo_balance",
    steam_id: `eq.${session.steamId}`,
    limit: "1"
  });

  const profileResponse = await fetch(
    `${supabaseUrl}/rest/v1/Profiles?${query}`,
    {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`
      }
    }
  );

  if (!profileResponse.ok) {
    return jsonResponse({ error: "Could not load profile" }, 500);
  }

  const profiles = await profileResponse.json();
  const profile = profiles[0];

  if (!profile) {
    return jsonResponse({ authenticated: false }, 401);
  }

  return jsonResponse({
    authenticated: true,
    user: profile
  });
};
