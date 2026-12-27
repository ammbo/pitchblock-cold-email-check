// Pure scoring. No network or file access, so the extension can reuse it as is.
import { FREE, rootOf } from './domain.mjs';
export { rootOf } from './domain.mjs';
const label = d => d.split('.')[0].replace(/-/g, '');
const under = (host, list = []) => list.some(s => host === s || host.endsWith('.' + s));
const UUID = /^<([0-9a-f]{8})-([0-9a-f]{4})-([0-9a-f])[0-9a-f]{3}-[0-9a-f]{4}-[0-9a-f]{12}@/i;

const patterns = {
  // Time-ordered ID whose clock matches the Date header, with Message-ID written before From.
  uuid7_first: m => uuid7(m) && m.order.indexOf('message-id') < m.order.indexOf('from'),
  uuid7_ruby: m => uuid7(m) && /_mimepart_/.test(m.contentType),
  python_cluster: m => /\[10\.42\./.test(m.received) && /^<\d{12}\.\d+\.\d+@/.test(m.messageId),
  // First 8 hex digits count in steps of 0.65536 seconds since 1970.
  uuid_clock: m => { const u = m.messageId.match(UUID); return !!u && Math.abs(parseInt(u[1], 16) * 0.65536 - m.date / 1000) < 172800; },
};
function uuid7(m) { const u = m.messageId.match(UUID); return !!u && u[3] === '7' && Math.abs(parseInt(u[1] + u[2], 16) - m.date) < 172800000; }

export function detectTool(m, rules, cnames = {}) {
  let best = null; const rank = { cold_first: 0, unnamed_sequencer: 1, sales_engagement: 2, mainstream: 3 };
  for (const t of rules.tools) {
    const cn = m.hosts.map(h => cnames[h]).filter(Boolean);
    const sure = (t.headers || []).some(h => m.headers[h.toLowerCase()] !== undefined) || m.hosts.some(h => under(h, t.hosts)) || cn.some(c => under(c, t.cname)) || (t.gmail_app || []).includes(m.gmailApp) || (t.pattern && patterns[t.pattern](m));
    const likely = !sure && (cn.some(c => under(c, t.cname_likely)) || (t.likely_pattern && patterns[t.likely_pattern](m)));
    if (!sure && !likely) continue;
    const r = rank[t.tier] + (sure ? 0 : 0.5);
    if (!best || r < best.r) best = { name: t.name, tier: t.tier, confidence: sure ? 'confirmed' : 'likely', r };
  }
  return best;
}
// Facts about how a sender is set up. Rewriting the email text cannot change these.
export const setupOf = (m, f, tool) => ({ domain: rootOf(m.from.split('@')[1] || ''), tool: tool && ['cold_first', 'unnamed_sequencer'].includes(tool.tier) ? tool.name : null, host: m.sentBy, site: f?.redirectsTo ? 'redirect' : f?.site === 'unknown' ? null : f?.site ?? null, dmarc: f?.dmarc ?? null, registrar: f?.registrar ?? null, registered: f?.registered ?? null });
const sameSetup = (a, b, days) => a.tool && a.site && a.domain !== b.domain && ['tool', 'host', 'site', 'dmarc'].every(k => a[k] === b[k]) && ((a.registrar && a.registrar === b.registrar) || (a.registered && b.registered && Math.abs(Date.parse(a.registered) - Date.parse(b.registered)) <= days * 864e5));

// context: { iWroteFirst:Boolean, cnames:{}, nuked:[setupOf(...)], unanswered:Number, jev:{answers}|null }
export function score(m, facts, rules, context = {}) {
  const S = rules.signals, st = rules.settings, d = rootOf(m.from.split('@')[1] || ''), hits = [];
  const N = rules.never_touch;
  if ((N.own_domain && st.my_domains.includes(d)) || (N.safelist && (st.safelist.includes(d) || st.safelist.includes(m.from))) || (N.i_have_written_to_them && context.iWroteFirst)) return { verdict: 'protected', total: 0, hits, tool: null, actions: [], block: null };
  const add = (id, note, pts) => { if (S[id]?.on) hits.push({ id, points: pts ?? S[id].points, note }); };
  const test = (id, text) => (S[id].patterns || []).filter(p => new RegExp(p, 'i').test(text));
  const tool = detectTool(m, rules, context.cnames);
  if (tool) { const t = rules.tool_tiers[tool.tier]; hits.push({ id: 'tool_' + tool.tier, points: tool.confidence === 'confirmed' ? t.points : t.points_if_likely, note: `${tool.name} (${tool.confidence})` }); }
  const free = FREE.test(d), f = free ? null : facts; let age = null;
  // Pasted text often has no date. The email cannot be from the future, so its domain was no older then than it is now.
  const now = context.now ?? Date.now(), sentAt = m.sentAt ?? m.date, dated = sentAt <= now + 864e5, sentBy = dated ? sentAt : now, daysSince = d => Math.floor((sentBy - Date.parse(d)) / 864e5);
  if (f) {
    // Mail older than the domain's registration means the domain changed hands, or a wrong date. Its age then is unknown, so it adds nothing.
    if (f.registered && daysSince(f.registered) < -1) { /* no age */ }
    else if (f.registered) { const days = Math.max(0, daysSince(f.registered)); if (dated) age = days; const k = ['domain_under_30_days', 'domain_under_90_days', 'domain_under_180_days', 'domain_under_365_days'].find(k => S[k].on && days < S[k].max_days); if (k) add(k, `${dated ? '' : 'no more than '}${days} days old`); }
    else if (f.lastChanged && sentBy - Date.parse(f.lastChanged) < S.domain_changed_recently.max_days * 864e5) add('domain_changed_recently', f.lastChanged);
    if (f.site === 'no_dns') add('domain_dead'); else if (f.site === 'placeholder') add('domain_placeholder', f.title); else if (f.site === 'down' || f.site === 'error') add('domain_site_failing');
    if (f.redirectsTo) { const a = label(d), b = label(f.redirectsTo), old = age !== null && age > S.redirects_elsewhere.max_days;
      if (a === b) add('redirects_same_name', '→ ' + f.redirectsTo); else if (!old) { add('redirects_elsewhere', '→ ' + f.redirectsTo); if (b.length > 3 && a.includes(b) || b.length > 8 && a.includes(b.replace(/(co|hq|inc|app)$/, ''))) add('lookalike_of_real_site', `${a} / ${b}`); }
      if (f.utm) add('redirect_adds_tracking'); }
    if (S.cheap_ending.endings.includes(d.split('.').pop())) add('cheap_ending', '.' + d.split('.').pop());
    const l = d.split('.')[0], w = S.sales_word_in_domain; if (w.starts.some(x => l.startsWith(x) && l.length > x.length + 3) || w.ends.some(x => l.endsWith(x) && l.length > x.length + 3)) add('sales_word_in_domain', l);
    if (age > S.established_domain.min_days && f.site === 'live' && !f.redirectsTo) add('established_domain');
  }
  const all = m.subject + '\n' + m.text;
  const J = context.jev?.answers, Q = rules.jev.questions, yes = id => J?.[id]?.noul >= Q[id].at;
  if (test('broken_merge_tag', all).length || yes('broken_merge_tag')) add('broken_merge_tag');
  if (/^\s*re:/i.test(m.subject) && !m.headers['in-reply-to'] && !m.headers.references) add('fake_reply');
  if (/in-addr\.arpa/.test(m.received)) add('no_reverse_name');
  const md = m.messageId.match(/@([^>\s]+)>/)?.[1]; if (md && m.oneToOne && md.includes('.') && rootOf(md) !== d && !/(google|gmail|outlook|superhuman|sfdc|icloud|yahoo|amazonses)/i.test(md)) add('message_id_mismatch', rootOf(md));
  if (J?.reply_to_opt_out ? yes('reply_to_opt_out') : test('reply_to_opt_out', m.text).length) add('reply_to_opt_out', J?.reply_to_opt_out ? 'Jev' : 'pattern');
  if (yes('unsolicited_pitch')) hits.push({ id: 'unsolicited_pitch', points: Q.unsolicited_pitch.points, note: 'Jev' });
  const kind = J?.message_type, kp = kind && kind.probabilities?.[kind.choice] >= Q.message_type.at ? Q.message_type.points_by_answer[kind.choice] : 0; if (kp) hits.push({ id: 'message_type', points: kp, note: kind.choice });
  const mine = setupOf(m, f, tool), twin = (context.nuked || []).find(n => sameSetup(mine, n, S.same_setup.max_days_apart)); if (twin) add('same_setup', 'like ' + twin.domain);
  if (m.oneToOne && (context.unanswered || 0) >= S.unanswered_streak.min_messages) add('unanswered_streak', `${context.unanswered} emails`);
  const total = Math.max(0, hits.reduce((a, h) => a + h.points, 0));
  const verdict = total >= st.confident_at ? 'cold (confident)' : total >= st.cold_at ? 'cold' : total >= st.review_at ? 'review' : 'ok';
  const disposable = !free && (f?.site === 'no_dns' || f?.site === 'placeholder' || f?.redirectsTo && label(f.redirectsTo) !== label(d) || age !== null && age < st.young_domain_blocks_whole_domain_days);
  return { verdict, total, hits: hits.sort((a, b) => b.points - a.points), tool, block: disposable ? 'domain' : 'address', actions: rules.tool_tiers[tool?.tier]?.actions || ['block', 'unsubscribe', 'report'], likelySeller: f?.redirectsTo || null, setup: mine };
}
