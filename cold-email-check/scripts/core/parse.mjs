// Turns a raw email into the fields score.mjs needs.
const bytes = s => Uint8Array.from(s, c => c.charCodeAt(0) & 255);
const dec = (b, cs = 'utf-8') => { try { return new TextDecoder(cs).decode(b); } catch { return new TextDecoder().decode(b); } };
// One stray character at the end, as in a cut-off copy, must not lose the whole text.
const b64 = s => { s = s.replace(/[^A-Za-z0-9+/]/g, ''); try { return bytes(atob(s.length % 4 === 1 ? s.slice(0, -1) : s)); } catch { return new Uint8Array(); } };
const qp = s => bytes(s.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))));
const word = s => s.replace(/\?=\s+=\?/g, '?==?').replace(/=\?([^?*]+)[^?]*\?([BQ])\?([^?]*)\?=/gi, (_, c, e, t) => dec(e.toUpperCase() === 'B' ? b64(t) : qp(t.replace(/_/g, ' ')), c));
// A number that is no character would throw, and one bad code must not stop a message from being scored.
const char = n => n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : ' ';
const ent = s => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;|&ldquo;|&rdquo;/g, '"').replace(/&#0?39;|&rsquo;|&lsquo;/g, "'").replace(/&#(\d+);/g, (_, n) => char(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => char(parseInt(n, 16)));
function split(raw) { const i = raw.search(/\r?\n\r?\n/); const head = i < 0 ? raw : raw.slice(0, i); return [head.replace(/\r?\n[ \t]+/g, ' ').split(/\r?\n/).map(l => l.match(/^([^:\s]+):\s*(.*)$/)).filter(Boolean).map(x => [x[1].toLowerCase(), x[2]]), i < 0 ? '' : raw.slice(i).replace(/^(\r?\n){2}/, '')]; }
function parts(raw, out = []) { const [h, body] = split(raw), H = Object.fromEntries(h), ct = H['content-type'] || 'text/plain', bd = ct.match(/boundary="?([^";]+)"?/i);
  if (bd) { for (const p of body.split('--' + bd[1]).slice(1)) if (!p.startsWith('--')) parts(p.replace(/^\r?\n/, ''), out); }
  else if (/^text\//i.test(ct)) { const e = (H['content-transfer-encoding'] || '').toLowerCase().trim(); out.push({ html: /html/i.test(ct), text: dec(e === 'base64' ? b64(body) : e === 'quoted-printable' ? qp(body) : bytes(body), ct.match(/charset="?([^";\s]+)/i)?.[1]) }); }
  return out; }
// What a reader sees. Comments go first: they hold Outlook-only copies, which can carry a sender's harmless template code. A cut-off last tag goes too.
// Each step reads the text once, so a message built to be slow is not.
function visible(s) {
  s = s.replace(/<!--[\s\S]*?(?:-->|$)/g, ' ');
  for (const t of ['style', 'script', 'head']) s = s.split(new RegExp(`</${t}>`, 'i')).map((x, i, all) => i < all.length - 1 ? x.replace(new RegExp(`<${t}\\b[\\s\\S]*`, 'i'), ' ') : x).join('');
  const end = s.lastIndexOf('>') + 1;
  return s.slice(0, end).replace(/<(br|\/p|\/div)[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ') + s.slice(end).replace(/<\/?[a-z][\s\S]*/i, ' ');
}
// HTML that arrives labelled as plain text, as when an agent pastes a message's source without its Content-Type line.
const MARKUP = /<!doctype html|<\/?(?:html|head|body|table|tr|td|div|span|p|br|img)(?:\s[^<>]*)?\/?>/i;
// The address in a From header. Quoted names and comments go first: a sender can write someone else's address in either.
export const addressOf = header => { const s = String(header || '').replace(/"(?:\\.|[^"\\])*"/g, ' ').replace(/\([^()]*\)/g, ' '); return ([...s.matchAll(/<([^<>]+)>/g)].at(-1)?.[1] || s).trim().toLowerCase(); };
export function parse(raw) { // raw: latin1 string
  const [list] = split(raw), headers = {}; for (const [k, v] of list) headers[k] ??= v;
  const ps = parts(raw), html = ps.filter(p => p.html).map(p => p.text).join('\n'), plain = ps.filter(p => !p.html).map(p => p.text).join('\n');
  const clean = ent(!plain.trim() ? visible(html) : MARKUP.test(plain) ? visible(plain) : plain).replace(/[­͏​-‏⁠﻿]/g, '');
  const text = clean.replace(/\n\s+/g, '\n').split(/\n(?:On .{5,120}wrote:|-{3,} ?Original|From: )/)[0].replace(/\s+/g, ' ').trim();
  const urls = [...(ent(html) + ' ' + plain + ' ' + (headers['list-unsubscribe'] || '')).matchAll(/https?:\/\/([a-z0-9.-]+)/gi)].map(x => x[1].toLowerCase());
  const received = list.filter(x => x[0] === 'received').map(x => x[1]).join(' \n ');
  // Trust only the result Gmail itself stamped on top, never one the sender included.
  const auth = /^mx\.google\.com/.test(headers['authentication-results'] || '') ? headers['authentication-results'] : '', from = addressOf(headers.from), fd = from.split('@')[1] || '-';
  const aligned = d => d && (d === fd || fd.endsWith('.' + d) || d.endsWith('.' + fd));
  const verified = [...auth.matchAll(/dkim=pass[^;]*?header\.[id]=@?([^\s;]+)/gi)].some(x => aligned(x[1].toLowerCase())) || aligned(auth.match(/dmarc=pass[^;]*?header\.from=([^\s;]+)/i)?.[1]?.toLowerCase());
  // The first Received line is the mail service's own. The sender writes the Date header, and can write any date there.
  const date = Date.parse(headers.date), arrived = Date.parse(headers.received?.split(';').at(-1));
  const lu = headers['list-unsubscribe'] || '';
  return { headers, verified: !!verified, sentBy: /outbound\.protection\.outlook\.com/.test(received) ? 'microsoft' : /mail-sor-f|gmailapi\.google\.com/.test(received) ? 'google' : 'other', senderIp: headers['received-spf']?.match(/client-ip=([0-9a-f.:]+)/i)?.[1] || null, oneClickUrl: /one-click/i.test(headers['list-unsubscribe-post'] || '') ? lu.match(/<(https:\/\/[^>]+)>/i)?.[1] || null : null, order: [...new Set(list.map(x => x[0]))].filter(k => ['message-id', 'from', 'date'].includes(k)), from, subject: word(headers.subject || ''), messageId: (headers['message-id'] || '').trim(), contentType: headers['content-type'] || '', date, sentAt: Number.isFinite(arrived) ? arrived : date, received, gmailApp: received.match(/from (\d{9,14}) named unknown by gmailapi/)?.[1] || null, hosts: [...new Set(urls)], oneToOne: !headers['list-id'] && !headers['feedback-id'] && !/bulk|list/i.test(headers.precedence || ''), text };
}
