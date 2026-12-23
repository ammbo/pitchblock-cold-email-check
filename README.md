# Cold email check, a Claude skill by Pitchblock

Ask Claude "Is this a cold email?" and get a score with the reasons behind it.

This skill uses the scoring rules from [Pitchblock](https://pitchblock.email). It looks for signs of mass outreach, such as a "Re:" that replies to nothing, leftover template code, or a request to reply "stop" to opt out. It can also label cold email in Gmail, if you want that. It never blocks, deletes, marks spam or unsubscribes on its own.

> **Cold email, 90 points** (pat@getacme.example)
> - The subject says "Re:" but the message replies to nothing: 45
> - Asks you to reply to opt out: 45
>
> Not checked: whether you have written to this sender, and the age of their domain.

## Two modes

| | Free | Connected |
| --- | --- | --- |
| Account | None | [Pitchblock account](https://account.pitchblock.email). 14 days free with no card, then paid |
| Scores and labels email | Yes | Yes |
| Checks the sender's domain and the wording online | No | Yes |
| Prepares abuse reports | No | Yes. You approve each one before it is sent |
| Asks a company to stop, and notices if it writes again | No | Yes. You approve the request before it is sent |
| Shares who to block and who to leave alone with a team | No | Yes, during a trial or with the Team plan |
| Sends email text to Pitchblock | Never | Yes, for messages you check. Never for people you know |

## Install

### Let your agent do it

In Claude Code, or another agent that can run commands, paste this:

> Install the cold-email-check skill from https://github.com/ammbo/pitchblock-cold-email-check. Follow its INSTALL.md, then walk me through setup.

It needs [Node.js](https://nodejs.org) 18 or later. The steps it follows are in [INSTALL.md](INSTALL.md).

### Claude on the web or desktop

1. [Download cold-email-check.zip](https://github.com/ammbo/pitchblock-cold-email-check/raw/main/cold-email-check.zip) and leave it zipped. GitHub's own **Code > Download ZIP** will not work here, because it packs the whole repository.
2. Turn on code execution in **Settings > Capabilities**. On a Team or Enterprise plan, an owner may need to allow it.
3. Open **Plugins** in the sidebar, choose **Add > Upload plugin** and pick the zip. If your sidebar shows **Customize** instead, go to **Customize > Skills > + > Create skill > Upload a skill**.

### Claude Code, by hand

```sh
mkdir -p ~/.claude/skills
unzip -o ~/Downloads/cold-email-check.zip -d ~/.claude/skills
```

If Claude Code is already running and does not find the skill, enter `/reload-skills`.

## Set it up

Say **"Set up cold-email-check."** Claude then:

1. Tests that the skill works.
2. Asks whether to connect a free Pitchblock trial or continue without an account.
3. Checks whether your email is connected, and confirms which mailbox.
4. Asks who to protect, whether to label cold email, and how strict to be.
5. Saves your settings and offers a first check.
6. Recommends a daily check, so you don't have to remember to ask.

You can skip all of it. The defaults work without setup.

Claude Code saves your settings in `~/.pitchblock.json`. Claude on the web cannot keep files between chats, so it gives you a short block to paste into a project's instructions.

## Connect Pitchblock

Go to **[account.pitchblock.email](https://account.pitchblock.email)**. Enter your email and the code we send, choose **Connect to Claude**, and press **Allow**. Your 14-day trial starts by itself, with no card. You never need an AI key of your own.

In Claude Code, run these instead. The second opens the same page:

```sh
claude mcp add --transport http --scope user pitchblock https://api.pitchblock.email/mcp
claude mcp login pitchblock
```

For ChatGPT, Codex, Grok, Muse, Gemini, OpenClaw, Hermes, Perplexity and others, follow **[the steps for your agent](https://pitchblock.email/agents/)**. They work without this skill too.

Then say **"Turn on connected mode."** To disconnect, or to delete your account, use the same page.

## Use it

- "Is this a cold email?" with the message attached or pasted
- "Is this a real reply or a fake Re:?"
- "Which of my last 20 emails are cold?" with Claude's Gmail connector turned on
- "Label the cold emails from this week."
- "Check my new mail for cold email every morning at 8."
- "Never flag anyone from mycompany.com."

If Claude answers without a score, name the skill: "Use cold-email-check on this."

### Give it the original message

The best evidence is in the hidden headers, and pasted text leaves those out. To save the full message:

- **Gmail on the web:** open the message, choose **⋮ > Show original**, then **Download Original**.
- **Apple Mail:** choose **File > Save As**, with the format **Raw Message Source**.

Attach that file to your chat. Pasted text works too, but some signs cannot be checked, and the answer says so.

### People you know are protected

Anyone you have written to is never scored. Claude checks your sent mail if the Gmail connector is on. Otherwise, tell it. Add anyone else, such as a school or a bank, to your protected list.

## What the score means

| Points | Result |
| --- | --- |
| 80 or more | Cold email |
| 50 to 79 | Likely cold email |
| 30 to 49 | Possibly cold email |
| Below 30 | Few signs of cold email |

These are the standard thresholds. Setup can make them stricter or more cautious.

Points are a rule of thumb, not a probability. A high score is not proof of wrongdoing, and a low score does not mean you wanted the email. The skill does not detect phishing, scams or malware. Every signal and its points are listed in [signals.md](cold-email-check/references/signals.md).

Free mode does not look up the sender's domain, so it misses signs such as a domain registered last week. Connected mode checks that.

## Privacy

**Free mode:** the scoring script runs where Claude runs code, and it makes no network requests. Nothing is sent to Pitchblock.

**Connected mode** sends Pitchblock the sender's domain and mail server address, the names of linked sites, the subject and up to 6,000 characters of each message you check. An AI model reads the text. Your address and the names you list are removed first, but the text can still hold private details. An abuse report includes the original message. A request to stop sends its headers, and Pitchblock keeps the company's domain and the date. Pitchblock does not keep the text. Claude asks you before turning this mode on. See the [privacy notes](https://pitchblock.email/privacy/).

In both modes, Claude itself reads any message you give it, under your own Claude account and privacy settings.

## Run it without Claude

Clone or download this repository, then:

```sh
node cold-email-check/scripts/check.mjs examples/cold.eml
node cold-email-check/scripts/check.mjs examples/real-reply.eml
```

The first scores 90 and the second 0. Both messages are invented. Options:

| Option | Meaning |
| --- | --- |
| `--sent 0` | How many messages you have sent this sender. Anything above 0 protects them |
| `--received 4` | How many messages they have sent you, this one included. Needs `--sent` |
| `--protect mycompany.com,pat@example.com` | Domains or addresses never to score |
| `--settings FILE` | Use this settings file instead of `~/.pitchblock.json` |
| `--doctor` | Check that the script works, and show your settings |

[setup.md](cold-email-check/references/setup.md) lists every setting.

## Questions and problems

Open an issue in this repository. Issues are public, so never paste a real email into one. Replace names, addresses and links first.

For your account, a payment or anything private, email help@pitchblock.email.

## Credit and license

Made by [Pitchblock](https://pitchblock.email). Free to use, change and share under the [MIT License](LICENSE). Copies must keep the copyright and license notice. If you build on it, please also credit Pitchblock with a link to https://pitchblock.email. The license covers this repository, not the Pitchblock service.

The skill includes [tldts](https://github.com/remusao/tldts) by its authors, under the [MIT License](cold-email-check/scripts/vendor/tldts.LICENSE). It contains data from the [Public Suffix List](https://publicsuffix.org), under the [Mozilla Public License 2.0](https://mozilla.org/MPL/2.0/).

Not affiliated with Anthropic, Google or any sending tool named here. Product names belong to their owners. Recognizing a tool says how a message was sent and nothing more.
