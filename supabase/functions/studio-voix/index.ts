// STUDIO — la voix off des vidéos de Finjaro (01/12).
// ElevenLabs bloqué (paiement en échec) ; Fish Audio est payé et sa clé est
// ici. Pas d'appel depuis le navigateur : il faut un jeton du studio, dont
// seule l'empreinte sha256 est en base (table studio_jetons, sans politique).
// Actions : 'chercher' (voix publiques Fish), 'dire' (texte → mp3).
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';

async function sha256(s: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req: Request) => {
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });
  if (req.method !== 'POST') return json({ erreur: 'POST seulement' }, 405);
  let c: { jeton?: string; action?: string; texte?: string; voix?: string; recherche?: string };
  try { c = await req.json(); } catch { return json({ erreur: 'illisible' }, 400); }
  const service = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { data: j } = await service.from('studio_jetons').select('expire_le').eq('empreinte', await sha256(String(c.jeton || ''))).maybeSingle();
  if (!j || new Date(j.expire_le) < new Date()) return json({ erreur: 'jeton refusé' }, 403);
  const cle = (Deno.env.get('FISH_AUDIO_API_KEY') || '').trim();
  if (!cle) return json({ erreur: 'Fish non configuré' }, 503);

  if (c.action === 'chercher') {
    const q = new URLSearchParams({ page_size: '20', language: 'fr', sort_by: 'score', ...(c.recherche ? { title: c.recherche } : {}) });
    const r = await fetch(`https://api.fish.audio/model?${q}`, { headers: { Authorization: `Bearer ${cle}` } });
    const d = await r.json();
    return json((d.items || []).map((m: any) => ({ id: m._id, titre: m.title, description: String(m.description || '').slice(0, 160), langues: m.languages, utilisations: m.task_count })));
  }
  const texte = String(c.texte || '').trim().slice(0, 2000);
  if (texte.length < 2) return json({ erreur: 'rien à dire' }, 400);
  const voix = /^[0-9a-f]{32}$/.test(String(c.voix || '')) ? String(c.voix) : undefined;
  const r = await fetch('https://api.fish.audio/v1/tts', {
    method: 'POST',
    headers: { Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json', model: 's1' },
    body: JSON.stringify({ text: texte, format: 'mp3', mp3_bitrate: 192, latency: 'normal', ...(voix ? { reference_id: voix } : {}) }),
  });
  if (!r.ok) return json({ erreur: `Fish ${r.status}`, detail: (await r.text()).slice(0, 200) }, 502);
  return new Response(r.body, { headers: { 'Content-Type': 'audio/mpeg' } });
});
