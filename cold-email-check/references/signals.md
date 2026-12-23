# Signals in plain words

Points add up for each message. 30 or more is possibly cold, 50 or more is likely cold, 80 or more is cold. The points are heuristic and set by hand. They are not a probability. The values live in `scripts/core/rules.json`.

## Never scored

A sender is protected, and gets no points, if the user has written to them or if they were passed with `--protect`.

## What this skill can find

"Needs headers" means the signal works only with an .eml file, Gmail's Show original or the connector's RAW format. It is lost with pasted text or the connector's parsed fields.

| Signal | Points | Say it as | Needs headers |
| --- | --- | --- | --- |
| `broken_merge_tag` | 60 | Leaked template code, such as an unfilled `{{first_name}}` or visible `{Hi\|Hello}` spintax | No |
| `fake_reply` | 45 | The subject says "Re:" but the message replies to nothing | Yes |
| `reply_to_opt_out` | 45 | Asks you to reply to opt out | No |
| `no_reverse_name` | 20 | The sending server has no proper name | Yes |
| `message_id_mismatch` | 10 | Generated on a different domain than the sender's | Yes |
| `unanswered_streak` | 10 | Three or more one-to-one emails with no reply from you | Yes, plus a Gmail search |
| `tool_cold_first` | 40, or 25 if likely | Sent with a tool used mainly for cold outreach: Instantly, Smartlead, lemlist, Amplemarket or Apollo | Partly |
| `tool_unnamed_sequencer` | 30 | Matches the technical signature of an unidentified sending tool | Partly |
| `tool_sales_engagement` | 15, or 10 if likely | Sent with a sales tool used for both wanted and cold mail, such as Outreach, Salesloft or Gong | Partly |
| `tool_mainstream` | 5, or 0 if likely | Sent with a mainstream newsletter or CRM tool, such as HubSpot or Brevo | Partly |

**Partly:** a tool can be recognized from a link in the message or from its headers. Without headers only the links count, so some tools are missed. "Confirmed" means a tool's own link, header or app ID was found, or its exact signature. "Likely" means a weaker match.

**A tool is not a verdict.** It says how the message was sent, not whether it was wanted or whether anyone did something wrong.

Without headers the script also switches off `fake_reply` and `unanswered_streak`. A real reply with its headers stripped would otherwise look fake, and a newsletter would look like personal mail.

## Connected mode only

These need Pitchblock's online checks. In free mode they never appear in the results, so do not claim them.

If the message has no date, the script measures the domain's age up to today, and the detail says "no more than". The email was sent before today, so the domain was no older then.

| Signal | Points | Meaning |
| --- | --- | --- |
| `domain_under_30_days` | 45 | Domain registered less than 30 days before the email |
| `domain_under_90_days` | 40 | Domain registered less than 90 days before |
| `domain_under_180_days` | 15 | Domain registered less than 180 days before |
| `domain_under_365_days` | 10 | Domain registered less than a year before |
| `domain_changed_recently` | 15 | Domain record changed in the last 90 days, where the registration date is hidden |
| `domain_dead` | 40 | Domain has no website address |
| `domain_placeholder` | 25 | Website is parked, empty or a default page |
| `domain_site_failing` | 15 | Website does not load |
| `redirects_elsewhere` | 25 | Domain only forwards to a site with a different name |
| `lookalike_of_real_site` | 15 | Domain is the real site's name plus extra letters |
| `redirects_same_name` | 5 | Domain forwards to the same name on another ending |
| `redirect_adds_tracking` | 20 | The forward adds campaign tracking tags |
| `cheap_ending` | 10 | Uses an ending often bought in bulk, such as .xyz |
| `sales_word_in_domain` | 5 | Sales-style name, such as get- or -hq |
| `same_setup` | 25 | Same technical setup as a sender the user already acted on |
| `established_domain` | -15 | Over five years old with its own working site. Lowers the score |

Connected mode also has an AI model read the wording: `unsolicited_pitch` adds 30, and `message_type` takes off 10 to 40 for receipts, existing work, personal mail and newsletters. It can also find `broken_merge_tag` and `reply_to_opt_out` where the word patterns miss them.

Passing SPF, DKIM or DMARC never changes the points, because nearly every sender passes.
