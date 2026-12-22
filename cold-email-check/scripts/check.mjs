#!/usr/bin/env node
// Scores one email with Pitchblock's rules (https://pitchblock.email) and prints JSON. No network access; changes nothing.
// Usage: node check.mjs [file] [options]      Reads stdin when no file is given.
//   --sent N               messages the user has sent to this sender (any number above 0 protects the sender)
//   --received N           messages this sender has sent to the user, this one included
//   --protect LIST         domains or addresses to never score, separated by commas, such as mycompany.com,pat@example.com
//   --settings FILE        the user's settings (default: ~/.pitchblock.json, if it exists)
//   --doctor               check that the script works and show the settings in use
//   --service-request      connected mode: print what to send to Pitchblock's check_email tool
//   --service-result FILE  connected mode: score again with that tool's answer
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { parse } from './core/parse.mjs';
import { rootOf, score } from './core/score.mjs';

// On free mail, look up the address rather than the whole domain.
const FREE = /^(gmail|googlemail|outlook|hotmail|live|msn|yahoo|icloud|me|proton|protonmail|aol|gmx|zoho|fastmail)\.(com|net|me|de|co\.uk|fr|ca)$/;
const REASONS = {
  broken_merge_tag: 'Leaked template code',
  fake_reply: 'The subject says "Re:" but the message replies to nothing',
  reply_to_opt_out: 'Asks you to reply to opt out',
  no_reverse_name: 'The sending server has no proper name',
  message_id_mismatch: 'Generated on a different domain than the sender’s',
  unanswered_streak: 'Several one-to-one emails with no reply from you',
  tool_cold_first: 'Sent with a tool used mainly for cold outreach',
  tool_unnamed_sequencer: 'Matches the signature of an unidentified sending tool',
  tool_sales_engagement: 'Sent with a sales tool used for both wanted and cold mail',
  tool_mainstream: 'Sent with a mainstream newsletter or CRM tool',
  // Connected mode only.
  domain_under_30_days: 'The sender’s domain is new', domain_under_90_days: 'The sender’s domain is new',
  domain_under_180_days: 'The sender’s domain is fairly new', domain_under_365_days: 'The sender’s domain is under a year old',
  domain_changed_recently: 'The sender’s domain record changed recently', domain_dead: 'The sender’s domain has no website',
  domain_placeholder: 'The sender’s website is a placeholder page', domain_site_failing: 'The sender’s website does not load',
  redirects_elsewhere: 'The sender’s domain only forwards to a differently named site', lookalike_of_real_site: 'The domain is the real site’s name plus extra letters',
  redirects_same_name: 'The domain forwards to the same name on another ending', redirect_adds_tracking: 'The forward adds campaign tracking tags',
  cheap_ending: 'The domain uses an ending often bought in bulk', sales_word_in_domain: 'Sales-style domain name',
  established_domain: 'Established domain with its own site', same_setup: 'Same setup as a sender you already acted on',
  unsolicited_pitch: 'Reads as an unsolicited pitch', message_type: 'Kind of message',
};
const LABELS = { 'cold (confident)': 'Cold email/Likely', cold: 'Cold email/Likely', review: 'Cold email/Review' };
const fail = text => { console.error(text); process.exit(1); };
const count = (name, value) => value === undefined ? null : /^\d+$/.test(value) ? Number(value) : fail(`--${name} needs a whole number`);
const rulesFile = () => JSON.parse(readFileSync(new URL('./core/rules.json', import.meta.url), 'utf8'));
const print = value => console.log(JSON.stringify(value, null, 2));

// Refuse a bad file with a clear reason. Ignoring a mistake here could drop someone from the protected list.
function readSettings(file, rules) {
  const defaults = { mode: 'free', protect: [], hide: [], labels: false, reviewAt: rules.settings.review_at, coldAt: rules.settings.cold_at, off: [] };
  const path = file || join(homedir(), '.pitchblock.json'); if (!file && !existsSync(path)) return { file: null, ...defaults };
  let s; try { s = JSON.parse(readFileSync(path, 'utf8')); } catch (e) { fail(`Could not read the settings in ${path}: ${e.message}`); }
  if (!s || typeof s !== 'object' || Array.isArray(s)) fail(`The settings in ${path} must be a JSON object`);
  const all = { ...defaults, ...s }, list = v => Array.isArray(v) && v.every(x => typeof x === 'string'), points = v => Number.isInteger(v) && v > 0, wrong = [
    ...Object.keys(s).filter(k => !(k in defaults)).map(k => `unknown setting "${k}"`),
    !['free', 'connected'].includes(all.mode) && 'mode must be "free" or "connected"',
    ...['protect', 'hide', 'off'].filter(k => !list(all[k])).map(k => `${k} must be a list of text values`),
    typeof all.labels !== 'boolean' && 'labels must be true or false',
    !(points(all.reviewAt) && points(all.coldAt) && all.reviewAt <= all.coldAt) && 'reviewAt and coldAt must be whole numbers, with reviewAt no higher than coldAt',
    ...(list(all.off) ? all.off.filter(id => !rules.signals[id]).map(id => `unknown signal "${id}" in off`) : []),
  ].filter(Boolean);
  if (wrong.length) fail(`Fix the settings in ${path}: ${wrong.join('; ')}`);
  return { file: path, ...all };
}

function check(raw, { settings, protect = [], sent = null, received = null, service = null }) {
  if (raw && !raw.includes(':')) raw = Buffer.from(raw, 'base64').toString('latin1'); // Gmail's API hands raw mail over as base64.
  const rules = rulesFile(), m = parse(raw.replace(/^(\xef\xbb\xbf|\s)+/, ''));
  if (!/^[\w.+=-]+@[\w.-]+$/.test(m.from)) fail('This email has no usable sender address. The input needs a From: line with an address.');
  // Delivered mail always has Received and Message-ID headers. Without them this is pasted text or a connector's parsed
  // fields, where a missing header proves nothing: a real reply would look like a fake "Re:", a newsletter like personal mail.
  const full = !!(m.received && m.messageId), off = [...settings.off, ...(full ? [] : ['fake_reply', 'unanswered_streak'])];
  if (!full) m.messageId = ''; for (const id of off) rules.signals[id].on = false;
  Object.assign(rules.settings, { review_at: settings.reviewAt, cold_at: settings.coldAt, confident_at: Math.max(rules.settings.confident_at, settings.coldAt) });
  // An address protects that address. A domain, with or without a leading @, protects everyone on it.
  rules.settings.safelist = [...settings.protect, ...protect].flatMap(v => v.split(',')).map(v => v.trim().toLowerCase().replace(/^@/, '')).filter(Boolean).map(v => v.includes('@') ? v : rootOf(v) || fail(`Could not read the protected entry "${v}"`));
  const r = score(m, service?.facts ?? null, rules, { iWroteFirst: sent > 0, unanswered: received ?? 0, cnames: service?.cnames || {}, jev: service?.jev || null });
  return { m, r, rules, full, domain: rootOf(m.from.split('@')[1]) };
}

function report({ m, r, rules, full, domain }, { settings, sent, received, service }) {
  const free = FREE.test(domain), notChecked = r.verdict === 'protected' ? [] : [
    sent === null && 'Whether the user has written to this sender, which would protect them',
    full && received === null && 'How many emails this sender has sent without a reply',
    !full && 'Delivery headers: fake "Re:" subjects, unnamed sending servers, mismatched message IDs, unanswered streaks, and sending tools that show only in headers',
    !service?.facts && !free && 'Domain age, website and redirects',
    service && !service.jev && 'The wording check, which did not answer',
  ].filter(Boolean);
  return {
    from: m.from, verdict: r.verdict, points: r.total,
    ...(r.verdict === 'protected' && { protectedBecause: sent > 0 ? 'The user has written to this sender' : 'On the protected list' }),
    reasons: r.hits.map(h => ({ id: h.id, points: h.points, reason: REASONS[h.id], ...(h.note && !['pattern', 'Jev'].includes(h.note) && !h.note.startsWith('Unnamed') && { detail: h.note }) })),
    ...(settings.labels && LABELS[r.verdict] && { label: LABELS[r.verdict] }),
    headers: full ? 'full' : 'missing', relationship: sent === null ? 'not checked' : 'checked', notChecked,
    searches: { sent: `in:sent to:${free ? m.from : domain}`, received: `from:${m.from}` },
    settings: settings.file || 'defaults', scoredWith: `Pitchblock rules v${rules.version}, https://pitchblock.email`,
  };
}

// The least the service needs: no recipient, no headers, and the user's own names and addresses taken out.
function serviceRequest({ m, r, rules, domain }, settings) {
  if (r.verdict === 'protected') fail('Protected sender: nothing should be sent to the service.');
  const own = ['to', 'cc', 'delivered-to'].flatMap(k => (m.headers[k] || '').match(/[\w.+-]+@[\w.-]+\w/g) || []), esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const words = [...new Set([...settings.hide, ...own].map(w => w.trim()).filter(Boolean))].sort((a, b) => b.length - a.length).map(w => (w.includes('.') && !w.includes('@') ? '(?:[\\w.+-]+@)?' : '') + esc(w));
  const hide = text => words.length ? text.replace(new RegExp(`(?<![\\p{L}\\p{N}])(?:${words.join('|')})(?![\\p{L}\\p{N}])`, 'giu'), '[me]') : text;
  return { domain: FREE.test(domain) ? null : domain, ip: m.sentBy === 'other' ? m.senderIp : null, hosts: m.hosts.filter(h => !/[0-9a-f-]{20,}/.test(h) && hide(h) === h).slice(0, 12), subject: hide(m.subject), text: hide(m.text).slice(0, rules.jev.max_chars) };
}

const TEST = ['Received: from mail.getacme.example by mx.google.com', 'Message-ID: <1@getacme.example>', 'From: pat@getacme.example', 'Subject: Re: Quick question', 'Date: Wed, 16 Dec 2026 10:00:00 -0500', '', 'Reply "stop" to opt out.'].join('\r\n');
function doctor(settings) {
  const rules = rulesFile(), { r } = check(TEST, { settings: { off: [], protect: [], reviewAt: rules.settings.review_at, coldAt: rules.settings.cold_at } });
  if (r.total !== 90) fail(`The built-in test message scored ${r.total}, not 90. Install the skill again.`);
  const { file, ...values } = settings; check(TEST, { settings }); // Also proves that every protected entry can be read.
  return { ok: true, node: process.version, rules: rules.version, selfTest: 'passed', settingsFile: file || 'none yet', settings: values };
}

let args; try { args = parseArgs({ allowPositionals: true, options: { sent: { type: 'string' }, received: { type: 'string' }, protect: { type: 'string', multiple: true }, settings: { type: 'string' }, doctor: { type: 'boolean' }, 'service-request': { type: 'boolean' }, 'service-result': { type: 'string' } } }); } catch (e) { fail(e.message); }
const { values, positionals } = args; if (positionals.length > 1) fail('Give one message at a time');
const settings = readSettings(values.settings, rulesFile());
if (values.doctor) print(doctor(settings));
else {
  const sent = count('sent', values.sent), received = count('received', values.received);
  if (received !== null && sent === null) fail('--received needs --sent: a streak only counts as unanswered once sent mail was checked');
  if (sent === null && (values['service-request'] || values['service-result'])) fail('Connected mode needs --sent: check the user’s sent mail first, so a real contact’s email is never sent to the service');
  let raw, service = null;
  try { raw = readFileSync(!positionals[0] || positionals[0] === '-' ? 0 : positionals[0], 'latin1'); } catch (e) { fail(`Could not read the message: ${e.message}`); }
  if (values['service-result']) try { service = JSON.parse(readFileSync(values['service-result'], 'utf8')); if (!service || !('facts' in service)) throw new Error('no facts in it'); } catch (e) { fail(`Could not read the service result: ${e.message}`); }
  const options = { settings, protect: values.protect, sent, received, service }, result = check(raw, options);
  print(values['service-request'] ? serviceRequest(result, settings) : report(result, options));
}
