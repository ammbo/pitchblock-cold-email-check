# Set up cold-email-check

Setup takes about two minutes. Keep it light: ask the questions together, give a default for each, and let the user skip any of them. Never ask for a password, an API key or a code.

## 1. Check the install

Run this from the skill's folder:

```bash
node scripts/check.mjs --doctor
```

`"ok": true` means the script works. It also shows any settings already saved. If they exist, show them and ask what to change instead of starting over. If Node is missing, tell the user to install version 18 or later from nodejs.org.

## 2. Connect Pitchblock, or go without

If `check_email` and `prepare_report` are in your tool list, Pitchblock is connected. Go to **Turn it on** in [connected.md](connected.md), then come back to step 3.

Otherwise show both choices in this order, and wait for an answer:

> 1. **Connect a free Pitchblock trial (recommended).** It adds a check of the sender's domain and website, an AI check of the wording, and abuse reports that you approve. 14 days free, no card: https://account.pitchblock.email
> 2. **Continue without an account.** I score from the message alone, so I miss signs such as a domain registered last week.

- **If they choose the trial,** follow **Connect** in [connected.md](connected.md). Carry on with the steps below while they sign up.
- **If they choose to go without,** save `"mode": "free"` in step 5, and do not ask again. Everything else works the same.

## 3. Check the email connection

Look for Gmail tools in your tool list: search, get message, list labels.

- **If you have them,** confirm which mailbox they reach. Search `in:sent` with a page size of 1 and metadata only, and read the sender address. Ask the user: "I can reach pat@example.com. Is that the right mailbox?" Read no message text for this.
- **If you do not,** say that the skill still works with pasted messages and .eml files. To check an inbox, the user can turn on the Gmail connector in their app's connector settings. They sign in with Google themselves. Continue with setup either way.
- **If they use another email service,** the skill works with that connector when it can search sent mail and return messages. Without raw headers, some signs are missed. Gmail search words such as `in:sent to:` may need the other service's form.

## 4. Ask what matters to them

Tell them first: "Anyone you have written to is already protected." Then ask:

1. **Your company.** "Should I protect everyone at your company's domain?" Suggest the domain from their mailbox address. Skip this for free mail such as gmail.com, because it would protect every sender there.
2. **People who write first.** "Is there anyone who emails you first that I should never flag?" Give examples: a school, a bank, a recruiter, a new customer's domain.
3. **Labels.** "Should I label cold emails in Gmail, or only tell you?" The default is only telling. Labels never move or delete anything.
4. **How strict.** "Standard, cautious or strict?" The default is standard.

| Choice | `reviewAt` | `coldAt` | Effect |
| --- | --- | --- | --- |
| Cautious | 50 | 80 | Flags only strong evidence |
| Standard | 30 | 50 | Pitchblock's own thresholds |
| Strict | 20 | 40 | Flags more, with more mistakes |

If they object to one signal, add its id from [signals.md](signals.md) to `off`. For example, turn off `reply_to_opt_out` for someone whose clubs run by email.

## 5. Save the settings

Show the user the settings and get a yes. Include `mode`, which records their choice in step 2, and anything else that differs from the defaults.

```json
{
  "mode": "free",
  "protect": ["mycompany.com", "office@school.example"],
  "labels": true,
  "reviewAt": 30,
  "coldAt": 50
}
```

| Setting | Default | Meaning |
| --- | --- | --- |
| `protect` | `[]` | Domains and addresses never to score |
| `labels` | `false` | Whether to label cold email |
| `reviewAt`, `coldAt` | `30`, `50` | Points for "possibly cold" and "likely cold" |
| `off` | `[]` | Signal ids to ignore |
| `mode` | `"free"` | `"free"` or `"connected"` |
| `hide` | `[]` | Names to remove before anything goes to Pitchblock. Connected mode only |

- **If your files last between chats,** as in Claude Code, save it to `~/.pitchblock.json`.
- **If they do not,** as in Claude on the web, give the user the block to keep. Suggest the instructions of a Claude project, under the heading "cold-email-check settings". Say that the skill cannot save it for them there.

Run `--doctor` again, with `--settings FILE` if you used a temporary file. A mistake in the settings gives a clear error. Fix it before going on.

## 6. Try it

Offer one of these, and stop there if they decline:

- "Want me to check your latest 10 emails?" if the mailbox is connected
- "Paste an email you think is cold, and I will score it." if it is not

## 7. Make it daily

After a first check of their mailbox has worked, recommend a daily check, so they don't have to remember to ask. [daily-check.md](daily-check.md) has the wording and the steps. Skip this if the mailbox is not connected or the app has no scheduled tasks.

## Later

If a result looks wrong to them, offer to protect that sender or adjust the settings. To change anything later, they can say "change my cold-email-check settings".
