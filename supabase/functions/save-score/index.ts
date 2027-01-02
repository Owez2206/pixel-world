import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

async function hmac(key: Uint8Array, message: string) {
  const cryptoKey = await crypto.subtle.importKey(
    "raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  return new Uint8Array(await crypto.subtle.sign(
    "HMAC", cryptoKey, new TextEncoder().encode(message)
  ));
}

function hex(bytes: Uint8Array) {
  return Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }

  try {
    const { initData, score } = await req.json();

    if (typeof initData !== "string" ||
        !Number.isSafeInteger(score) || score < 0 || score > 1000000000) {
      return Response.json({ error: "Invalid data" }, { status: 400, headers: cors });
    }

    const params = new URLSearchParams(initData);
    const receivedHash = params.get("hash");
    const authDate = Number(params.get("auth_date"));
    const userText = params.get("user");

    if (!receivedHash || !userText ||
        !Number.isFinite(authDate) ||
        Math.abs(Date.now() / 1000 - authDate) > 86400) {
      return Response.json({ error: "Invalid Telegram data" }, { status: 401, headers: cors });
    }

    const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
    if (!botToken) throw new Error("Missing bot token");

    const entries = [...params.entries()]
      .filter(([key]) => key !== "hash")
      .sort(([a], [b]) => a.localeCompare(b));

    const dataCheckString = entries.map(([k, v]) => `${k}=${v}`).join("\n");
    const secretKey = await hmac(new TextEncoder().encode("WebAppData"), botToken);
    const calculatedHash = hex(await hmac(secretKey, dataCheckString));

    if (calculatedHash !== receivedHash) {
      return Response.json({ error: "Telegram verification failed" }, { status: 401, headers: cors });
    }

    const user = JSON.parse(userText);
    if (!user.id) throw new Error("Missing Telegram user");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const telegramId = String(user.id);
    const playerName = `${String(user.first_name || "Игрок").slice(0, 30)}_${telegramId}`;

    const { data: oldPlayer, error: readError } = await supabase
      .from("players")
      .select("hamster_coins")
      .eq("telegram_id", telegramId)
      .maybeSingle();

    if (readError) throw readError;

    const bestScore = Math.max(Number(oldPlayer?.hamster_coins || 0), score);

    const { error } = await supabase.from("players").upsert({
      telegram_id: telegramId,
      player_name: playerName,
      hamster_coins: bestScore,
    }, { onConflict: "telegram_id" });

    if (error) throw error;

    return Response.json({ success: true, score: bestScore }, { headers: cors });
  } catch (error) {
    return Response.json({ error: String(error) }, { status: 500, headers: cors });
  }
});
