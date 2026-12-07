---
name: benny
description: Run Benny once when the user explicitly requests the workflow, for example with /pstack:benny, "run benny", or "check the bug channel". List unhandled Slack reports and process only the reports the user picks.
---

# Benny

Read [the Devin adapter](../../docs/harness/devin.md) and [Benny in Devin](../../docs/harness/devin-benny.md) before anything else. They map Benny's Cursor Automation wording to this session.

This skill is the only entry to Benny in Devin. Start only after an explicit request to run Benny in this session, by slash command or in natural language. If the user only mentions Benny or asks how it works, answer the question without starting the workflow. A run reads the source channel once, handles the reports the user picks, and stops. Do not schedule a later run, poll, or wait for new reports.

## 1. Load the configuration

Read `.devin/benny/configuration.yaml` in the workspace, or `~/.config/benny/configuration.yaml` when that is absent. The shape is [`configuration.example.yaml`](../../automations/benny/templates/configuration.example.yaml).

Compare the workspace's `origin` remote with `repository.url` using the repository identity rule in Benny in Devin. If they name different repositories, stop with no writes and tell the user to start the session in a checkout of the configured repository.

If no file exists, do not post anything. Tell the user to set Benny up, point them at the Setup table in Benny in Devin and at [`setup-benny`](../../automations/benny/skills/setup-benny/SKILL.md), and stop.

## 2. Check the Slack tools

Read the schemas of the session's Slack tools. The run needs a tool that reads a channel, one that reads a thread, and one that sends a message with a thread timestamp. If any is missing, report which and stop with no writes.

Read the Slack user id the tools post as. If it differs from `slack.triage_identity_user_id`, stop with no writes.

## 3. List the unhandled reports

Read the top-level messages of `slack.source_channel_id` from the last seven days, or the range the user gave. Leave out join, leave and other system messages.

For each message with replies, read the thread. A report is handled when the thread holds a verdict, as Benny in Devin defines one. Every other top-level message is unhandled.

A handled report needs a second look when someone other than the triage identity replied after its latest verdict. List those apart from the unhandled ones.

Read only. Post nothing in this step.

## 4. Let the user pick

Show the unhandled reports as a table with the time, the author, the first line and the link. Show the reports that need a second look in their own table, with the earlier verdict. State the range you read. A report posted before it is not listed, even when its thread has a new reply, so offer to read a wider range.

Ask which to handle: all, some, or none. When you cannot ask, or the user picks none, stop here with the table as the report.

## 5. Handle each picked report, one at a time

Do not run two reports in parallel. For each one:

1. Take its channel id and message timestamp as the trigger.
2. Read [`triage-issue-reports`](../../automations/benny/skills/triage-issue-reports/SKILL.md) and follow it to its single verdict.
3. If the verdict's marker is `bug` or `performance`, read [`reproduce-and-fix-issues`](../../automations/benny/skills/reproduce-and-fix-issues/SKILL.md) and follow it for the same report. Otherwise go to the next report.

A report that stops fail-closed does not stop the run. Record why and go to the next one.

## 6. Report and stop

End with one table: each report's link, its verdict, the repro outcome, and the tracker issue and draft pull request when they exist. List every step that an adapter row skipped and every report that stopped, with the reason.
