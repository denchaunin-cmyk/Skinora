
import crypto from "node:crypto";

const SITE_URL = "https://scinora.netlify.app";
const STEAM_OPENID = "https://steamcommunity.com/openid/login";
const CALLBACK = `${SITE_URL}/.netlify/functions/steam-login?action=callback`;
const OPENID_NS = "http://specs.openid.net/auth/2.0";
const IDENTIFIER_SELECT = `${OPENID_NS}/identifier_select`;

function response(body, status = 200) {
  return new Response(body, {
    status,
    headers: { "Cache-Control": "no-store" }
  });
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
  try {
    const url = new URL(request.url);

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SECRET_KEY;
    const steamKey = process.env.STEAM_API_KEY;
    const sessionSecret = process.env.SESSION_SECRET;

    if (!supabaseUrl || !supabaseKey || !steamKey || !sessionSecret) {
      return response("Server configuration is incomplete", 500);
    }

    if (url.searchParams.get("action") !== "callback") {
      const params = new URLSearchParams({
        "openid.ns": OPENID_NS,
        "openid.mode": "checkid_setup",
        "openid.return_to": CALLBACK,
        "openid.realm": `${SITE_URL}/`,
        "openid.identity": IDENTIFIER_SELECT,
        "openid.claimed_id": IDENTIFIER_SELECT
      });

      return new Response(null, {
        status: 302,
        headers: {
          Location: `${STEAM_OPENID}?${params.toString()}`,
          "Cache-Control": "no-store"
        }
      });
    }

    const params = new URLSearchParams();

    for (const [key, value] of url.searchParams.entries()) {
      if (key.startsWith("openid.")) {
        if (params.has(key)) {
          return response("Duplicate OpenID parameter", 400);
        }
        params.set(key, value);
      }
    }

    const required = [
      "openid.ns",
      "openid.mode",
      "openid.op_endpoint",
      "openid.claimed_id",
      "openid.identity",
      "openid.return_to",
      "openid.response_nonce",
      "openid.assoc_handle",
      "openid.signed",
      "openid.sig"
    ];

    if (required.some(key => !params.get(key))) {
      return response("Missing OpenID parameters", 400);
    }

    if (
      params.get("openid.ns") !== OPENID_NS ||
      params.get("openid.mode") !== "id_res" ||
      params.get("openid.op_endpoint") !== STEAM_OPENID ||
      params.get("openid.return_to") !== CALLBACK
    ) {
      return response("Invalid OpenID response", 400);
    }

    const claimedId = params.get("openid.claimed_id");
    const identity = params.get("openid.identity");

    const match = claimedId.match(
      /^https:\/\/steamcommunity\.com\/openid\/id\/(\d+)$/
    );

    if (!match || identity !== claimedId) {
      return response("Invalid Steam identity", 400);
    }

    const signedFields = params.get("openid.signed").split(",");

    const requiredSigned = [
      "op_endpoint",
      "claimed_id",
      "identity",
      "return_to",
      "response_nonce",
      "assoc_handle"
    ];

    if (
      new Set(signedFields).size !== signedFields.length ||
      requiredSigned.some(field => !signedFields.includes(field))
    ) {
      return response("Invalid signed fields", 400);
    }

    const nonce = params.get("openid.response_nonce");
    const nonceTime = Date.parse(nonce.slice(0, 20));

    if (
      !Number.isFinite(nonceTime) ||
      Math.abs(Date.now() - nonceTime) > 5 * 60 * 1000
    ) {
      return response("Expired OpenID response", 401);
    }

    params.set("openid.mode", "check_authentication");

    const verification = await fetch(STEAM_OPENID, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: params.toString()
    });

    const verificationText = await verification.text();

    const fields = Object.fromEntries(
      verificationText
        .trim()
        .split(/\r?\n/)
        .map(line => {
          const index = line.indexOf(":");
          return index > -1
            ? [line.slice(0, index), line.slice(index + 1)]
            : ["", ""];
        })
        .filter(([key]) => key)
    );

    if (!verification.ok || fields.is_valid !== "true") {
      return response("Steam verification failed", 401);
    }

    // Регистрируем nonce: повторная запись запрещена PRIMARY KEY.
    const nonceResponse = await fetch(
      `${supabaseUrl}/rest/v1/SteamNonces`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          Prefer: "return=minimal"
        },
        body: JSON.stringify({ nonce })
      }
    );

    if (nonceResponse.status === 409) {
      return response("Steam response already used", 401);
    }

    if (!nonceResponse.ok) {
      console.error("Nonce storage failed:", await nonceResponse.text());
      return response("Could not register Steam response", 500);
    }

    const steamId = match[1];

    const profileResponse = await fetch(
      `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=${encodeURIComponent(steamKey)}&steamids=${steamId}`
    );

    if (!profileResponse.ok) {
      return response("Could not load Steam profile", 502);
    }

    const profileData = await profileResponse.json();
    const player = profileData.response?.players?.[0];

    if (!player || player.steamid !== steamId) {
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

    const cookie =
      `skinora_session=${session}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800`;

    return redirect(`${SITE_URL}/?login=success`, cookie);

  } catch (error) {
    console.error("Steam login error:", error);
    return response("Steam login failed", 500);
  }
};
