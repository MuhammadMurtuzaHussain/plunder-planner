/**
 * Optional AI helper. Turns a sentence like "anime collabs and anything spooky" into the planner's
 * own filter settings. Runs as a Vercel Function so the Gemini key stays on the server; the key is
 * read from the GEMINI_API_KEY environment variable and is never sent to the browser.
 *
 *   GET  /api/ask            -> { enabled: boolean }   (the page hides the box when false)
 *   POST /api/ask { text }   -> { want: string[], source: 'all'|'collab'|'original', types: string[], note: string }
 */
const WANT = ['winter', 'halloween', 'summer', 'valentine', 'spring', 'marvel', 'dc', 'starwars', 'icon', 'gaming', 'othercollab', 'og'];
const TYPES = ['outfit', 'backpack', 'pickaxe', 'emote', 'glider', 'shoe', 'wrap', 'track', 'other'];
// The lite model answers this small job in about two seconds; the full flash alias was timing out.
const MODEL = process.env.GEMINI_MODEL || 'gemini-flash-lite-latest';
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

// A small brake on abuse: at most 8 questions a minute per visitor, per warm function instance.
const seen = new Map<string, number[]>();
function tooMany(ip: string) {
  const now = Date.now(), recent = (seen.get(ip) ?? []).filter(t => now - t < 60_000);
  recent.push(now); seen.set(ip, recent);
  return recent.length > 8;
}

export function GET() {
  return json({ enabled: !!process.env.GEMINI_API_KEY });
}

export async function POST(request: Request) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return json({ error: 'The AI helper is not switched on.' }, 503);
  if (tooMany(request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown')) return json({ error: 'Too many questions. Try again in a minute.' }, 429);

  let text = '';
  try { text = String((await request.json()).text ?? '').trim().slice(0, 240); } catch { /* handled below */ }
  if (text.length < 3) return json({ error: 'Say a little more about what you want.' }, 400);

  const prompt = `You set filters for a Fortnite Item Shop planner. Read what the player wants and answer with JSON only.

"want": which groups to rank the calendar by. Use only these keys, or an empty list for "everything":
winter (Christmas and snow items), halloween (spooky items), summer (beach items), valentine, spring (Easter, bunnies),
marvel, dc, starwars, icon (real celebrities and creators), gaming (video game crossovers), othercollab (anime, film, TV and any other crossover), og (Fortnite originals from Chapter 1).
"source": "collab" only if they want nothing but crossovers, "original" only if they want nothing but Fortnite's own designs. If they mix a crossover with a season or anything else, use "all".
"types": item types to count. Use only: outfit, backpack, pickaxe, emote, glider, shoe, wrap, track, other. Give all nine unless they exclude or single out types.
"note": one short friendly sentence, under 20 words, saying what you set. No em dashes.

Player: ${JSON.stringify(text)}`;

  let res: Response;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.2, maxOutputTokens: 400 },
      }),
    });
  } catch (err) {
    console.error('gemini request failed', err instanceof Error ? err.name : err);
    return json({ error: 'The AI helper took too long. Use the buttons instead.' }, 504);
  }
  if (!res.ok) {
    // Log Google's reason for the site owner; visitors only see a plain message.
    console.error('gemini answered', res.status, (await res.text()).slice(0, 300));
    return json({ error: 'The AI helper could not answer just now.', upstream: res.status }, 502);
  }

  try {
    const data = await res.json();
    const out = JSON.parse(data.candidates[0].content.parts[0].text);
    // Never trust the model's wording: keep only values the planner actually has.
    const want = (Array.isArray(out.want) ? out.want : []).filter((k: unknown) => WANT.includes(k as string));
    const types = (Array.isArray(out.types) ? out.types : []).filter((k: unknown) => TYPES.includes(k as string));
    const source = ['collab', 'original'].includes(out.source) ? out.source : 'all';
    return json({ want, source, types: types.length ? types : TYPES, note: String(out.note ?? '').slice(0, 160) });
  } catch {
    return json({ error: 'The AI helper gave an answer I could not read. Try rephrasing.' }, 502);
  }
}
