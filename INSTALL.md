# Install steps for an AI agent

You are helping a user install the cold-email-check skill from this repository. It is a folder of instructions and Node scripts with no dependencies to install. The scripts make no network requests.

Tell the user what you will install and where, and get their yes first.

## If you can run commands and keep files (Claude Code and similar)

1. Check that `node --version` shows 18 or later.
2. Clone the repository into a temporary folder:

   ```sh
   git clone --depth 1 https://github.com/ammbo/pitchblock-cold-email-check "$(mktemp -d)/pitchblock"
   ```

3. Copy its `cold-email-check` folder into the user's skills folder. For Claude Code that is `~/.claude/skills/`. For Codex, Gemini CLI, OpenClaw and Muse Code it is `~/.agents/skills/`. For Hermes Agent it is `~/.hermes/skills/`. For another agent, use the folder its documentation names. If `cold-email-check` is already there, ask before replacing it. The user's settings are in `~/.pitchblock.json`, so replacing the folder keeps them.
4. Test the copy, using the folder you chose:

   ```sh
   node ~/.claude/skills/cold-email-check/scripts/check.mjs --doctor
   ```

   It should print `"ok": true`.
5. Delete the temporary folder.
6. Read `references/setup.md` in the installed skill and walk the user through it. If the skill does not show up yet in Claude Code, the user can enter `/reload-skills`.

## If you cannot (Claude on the web or desktop)

You cannot install a skill for the user there. Give them these steps:

1. Download https://github.com/ammbo/pitchblock-cold-email-check/raw/main/cold-email-check.zip and leave it zipped.
2. Turn on code execution in **Settings > Capabilities**.
3. Open **Plugins** in the sidebar, choose **Add > Upload plugin** and pick the zip. If the sidebar shows **Customize** instead, go to **Customize > Skills > + > Create skill > Upload a skill**.
4. Start a new chat and say "Set up cold-email-check".

## If you are in another app that can't run Node

The skill will not work there. Pitchblock's connector gives the same scores without it. The steps for ChatGPT, Grok, Muse, Gemini and others are at https://pitchblock.email/agents/.
