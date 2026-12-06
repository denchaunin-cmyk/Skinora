
import crypto from "node:crypto";

const SITE_URL = "https://scinora.netlify.app";
const STEAM_OPENID = "https://steamcommunity.com/openid/login";

function response(body, status = 200, headers = {}) {
  return new Response(body, { status, headers });
}

function redirect(url, cookie) {
  return new Response(null, {
    status: 303,
    headers: {
      Location: url,
      "Set-Cookie": cookie,
      "Cache-Control": "no-store"
    }
  });
}

function makeSession(steamId, secret) {
  const payload = Buffer.from(JSON.stringify({
    steamId,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000
  })).toString("base64url");

  const signature = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
}

export default async (request) => {
  const url = new URL(request.url);

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SECRET_KEY;
  const steamKey = process.env.STEAM_API_KEY;
  const sessionSecret = process.env.SESSION_SECRET;

  if (!supabaseUrl || !supabaseKey || !steamKey || !sessionSecret) {
    return response("Server configuration is incomplete", 500);
  }

  if (url.searchParams.get("action") !== "callback") {
    const callback = `${SITE_URL}/.netlify/functions/steam-login?action=callback`;

    const params = new URLSearchParams({
      "openid.ns": "http://specs.openid.net/auth/2.0",
      "openid.mode": "checkid_setup",
      "openid.return_to": callback,
      "openid.realm": `${SITE_URL}/`,
      "openid.identity": "http://specs.openid.net/auth/2.0/identifier_select",
      "openid.claimed_id": "http://specs.openid.net/auth/2.0/identifier_select"
    });

    return new Response(null, {
      status: 302,
      headers: {
        Location: `${STEAM_OPENID}?${params.toString()}`
      }
    });
  }

  const params = new URLSearchParams();

  for (const [key, value] of url.searchParams.entries()) {
    if (key.startsWith("openid.")) {
      params.set(key, value);
    }
  }

  const claimedId = params.get("openid.claimed_id") || "";
  const match = claimedId.match(
    /^https:\/\/steamcommunity\.com\/openid\/id\/(\d+)$/
  );

  if (!match || params.get("openid.return_to") !==
      `${SITE_URL}/.netlify/functions/steam-login?action=callback`) {
    return response("Invalid Steam identity", 400);
  }

  const steamId = match[1];
  params.set("openid.mode", "check_authentication");

  const verification = await fetch(STEAM_OPENID, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: params.toString()
  });

  const verificationText = await verification.text();

  if (!verification.ok || !verificationText.includes("is_valid:true")) {
    return response("Steam verification failed", 401);
  }

  const profileResponse = await fetch(
    `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=${encodeURIComponent(steamKey)}&steamids=${steamId}`
  );

  if (!profileResponse.ok) {
    return response("Could not load Steam profile", 502);
  }

  const profileData = await profileResponse.json();
  const player = profileData.response?.players?.[0];

  if (!player) {
    return response("Steam profile not found", 404);
  }

  const databaseResponse = await fetch(
    `${supabaseUrl}/rest/v1/Profiles?on_conflict=steam_id`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        Prefer: "resolution=merge-duplicates,return=minimal"
      },
      body: JSON.stringify({
        steam_id: steamId,
        username: player.personaname,
        avatar_url: player.avatarfull
      })
    }
  );

  if (!databaseResponse.ok) {
    return response("Could not save player profile", 500);
  }

  const session = makeSession(steamId, sessionSecret);

  const cookie = `skinora_session=${session}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800`;

  return redirect(`${SITE_URL}/?login=success`, cookie);
};
