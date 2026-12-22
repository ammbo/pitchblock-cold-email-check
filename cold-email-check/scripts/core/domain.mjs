import { parse } from '../vendor/tldts.mjs';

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
