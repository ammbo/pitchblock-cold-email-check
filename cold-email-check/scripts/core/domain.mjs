import { parse } from '../vendor/tldts.mjs';

// Mail services anyone can join. One address there says nothing about the others, so each sender counts alone and the domain is never
// looked up, blocked or protected as a whole. Internet providers' mailboxes belong here too.
const SHARED = ['(?:hotmail|outlook|yahoo|gmx)\\.(?:com|net|[a-z]{2}|com?\\.[a-z]{2})', 'live\\.(?:com|nl|fr|de|it|be|dk|se|no|ca|at|ie|jp|co\\.(?:uk|kr|za)|com\\.(?:au|mx|ar|pt|my|sg))', 'aol\\.(?:com|de|fr|ca|co\\.uk)', 'zoho\\.(?:com|eu|in)', 'proton(?:mail)?\\.(?:me|com|ch)',
  '(?:gmail|googlemail|msn|ymail|rocketmail|icloud|me|mac|appleid|zohomail|fastmail|hey|duck|mozmail|tutanota|tuta|hushmail|mailfence|mail|email|rediffmail|btinternet|virginmedia|ntlworld|bigpond|naver|qq|163|126|sina)\\.com', '(?:mail|bk|list|inbox|rambler|yandex)\\.ru', '(?:comcast|verizon|att|sbcglobal|bellsouth|cox|charter|earthlink|optonline|daum|hanmail|talktalk|laposte|ukr)\\.net',
  'yandex\\.com', '(?:pm|proton)\\.me', 'fastmail\\.fm', 'tuta\\.io', '(?:web|t-online|freenet|posteo)\\.de', 'mailbox\\.org', '(?:orange|wanadoo|free|sfr)\\.fr', 'libero\\.it', 'blueyonder\\.co\\.uk', '(?:shaw|sympatico)\\.ca', 'telus\\.net', 'optusnet\\.com\\.au', '(?:uol|bol|terra)\\.com\\.br', 'seznam\\.cz', '(?:wp|o2|interia)\\.pl', 'abv\\.bg', 'ziggo\\.nl', 'telenet\\.be', 'bluewin\\.ch'];
export const FREE = new RegExp(`^(?:${SHARED.join('|')})$`);

// Include private suffixes: tenants of github.io, blogspot.com, etc. are separate senders.
export function domainInfo(host) {
  return parse(String(host || '').toLowerCase().replace(/\.$/, ''), { allowPrivateDomains: true, extractHostname: false, validateHostname: true });
}
export function rootOf(host) {
  const p = domainInfo(host);
  return p.domain || p.hostname || '';
}
export function canBlockDomain(host) {
  const p = domainInfo(host);
  return !!p.domain && (p.isIcann === true || p.isPrivate === true);
}
