# Daily check

A scheduled task means the user does not have to remember to ask. Recommend it once, after a first check has worked. If they decline, do not bring it up again.

## Offer it

> Want me to do this every morning? I would check the last day's mail and send you one short list of anything that looks cold. I would not move or delete anything.

Ask what time suits them. The default is every day at 8 in the morning. Create nothing before they say yes.

## Set it up

If you have a tool for scheduled tasks, use it with this text. If not, give the user the text and the place to paste it.

```
Every day at 8 in the morning, do this: check the mail that reached my inbox in the last 24 hours for cold email, up to 30 messages. Skip anyone I have ever written to, unless Pitchblock lists them as a company I asked to stop. Score the rest with Pitchblock, using the cold-email-check skill if you have it. Give me one short list of the cold ones: sender, points and main reason, highest first. Say who wrote again after I asked them to stop. If there are none, say so in one line. Don't move, delete, block, report, unsubscribe or reply.
```

| App | Where |
| --- | --- |
| Claude | Ask in a chat, or **Scheduled > New task**. Needs a paid plan |
| ChatGPT | **Scheduled > New task** |
| Grok Bot | Ask in the Bot's chat. It makes a routine |
| Muse, Perplexity Computer | Ask in a chat |
| OpenClaw | Ask in a chat, or `openclaw automations create` |
| Hermes Agent | Ask in a chat, or `hermes cron create` |

A scheduled run may start with nothing from this chat. If the user's settings are not in `~/.pitchblock.json`, or the task runs on another computer, add their settings block to the task's text.

## Make sure it can run

1. Run the task once while the user is there, if the app allows it.
2. If the app asks for permission, the user can allow the email search and read tools, `score_email`, `check_email`, `list_stop_requests` and `list_team_senders` for later runs. A run that needs a click can stop and wait.
3. Tell them to leave `prepare_report`, `prepare_stop_request`, `update_team_senders` and anything that sends mail on "ask first".
4. If the user is in connected mode, say that each scored message uses one check, so 30 a day at most.

## During a scheduled run

Score, list, and label if labels are on. Never prepare or send a report or a request to stop, never change a team's lists, and never reply, delete, block or unsubscribe. If the mailbox or Pitchblock cannot be reached, say so in the result. Do not show an empty list as if no cold email was found.
