// Calcule la part des joueurs du blind test qui ont gagné dès leur première partie.
// Même calcul que la partie « Jeu » du tableau de bord. N'écrit que des totaux, aucune donnée personnelle.
import { writeFileSync } from 'node:fs';
const share = process.env.UMAMI_SHARE_ID, out = process.argv[2] || 'premier.json';
if (!share) { console.log('Secret UMAMI_SHARE_ID absent : rien à faire.'); process.exit(0); }
const json = async (u, h) => { const r = await fetch(u, { headers: h, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
const s = await json(`https://cloud.umami.is/analytics/eu/api/share/${share}`);
const H = { 'x-umami-share-token': s.token, 'x-umami-share-context': '1' };
const qs = `startAt=${Date.parse('2026-12-21T00:00:00-04:00')}&endAt=${Date.now()}&hostname=senbyoz.fr&search=${encodeURIComponent('Jeu ·')}&pageSize=1000`;
const evs = [];
for (let p = 1; p <= 30; p++) {
  const r = await json(`https://gateway-eu.umami.is/api/websites/${s.websiteId}/events?${qs}&page=${p}`, H);
  evs.push(...r.data); if (!r.data.length || evs.length >= r.count) break;
}
const by = new Map();
for (const e of evs.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))) {
  const j = by.get(e.sessionId) || { t: 0, w: false }; by.set(e.sessionId, j);
  if (e.eventName === 'Jeu · partie lancée' && !j.w) j.t++;
  if (e.eventName === 'Jeu · gagné') j.w = true;
}
const l = [...by.values()].filter(j => j.t || j.w), first = l.filter(j => j.w && j.t <= 1).length;
if (l.length < 50) throw new Error('Trop peu de joueurs lus, résultat ignoré.');
writeFileSync(out, JSON.stringify({ pct: Math.max(1, Math.round(first / l.length * 100)), maj: new Date().toISOString() }) + '\n');
console.log(`${first} / ${l.length}`);
