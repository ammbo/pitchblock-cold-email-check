// Plain wording for each signal, and the label for each result. The skill and the connector both answer with these.
export const REASONS = {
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
export const LABELS = { 'cold (confident)': 'Cold email/Likely', cold: 'Cold email/Likely', review: 'Cold email/Review' };
