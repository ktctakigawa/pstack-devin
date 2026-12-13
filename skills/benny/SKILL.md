---
name: benny
description: Run Benny once when the user explicitly requests the workflow, for example with /pstack:benny, "run benny", or "check the bug channel". List unhandled Slack reports and process only the reports the user picks.
---

# Benny

Read [the Devin adapter](../../docs/harness/devin.md) and [Benny in Devin](../../docs/harness/devin-benny.md) before anything else. They map Benny's Cursor Automation wording to this session.

This skill is the only entry to Benny in Devin. Start only after an explicit request to run Benny in this session, by slash command or in natural language. If the user only mentions Benny or asks how it works, answer the question without starting the workflow. A run reads the source channel once, handles the reports the user picks, and stops. Do not schedule a later run, poll, or wait for new reports.

## 1. Load the configuration

Load the workspace configuration or its fallback from the [entry mapping](../../docs/harness/devin-benny.md#entry-and-trigger). Use the [configuration template](../../automations/benny/templates/configuration.example.yaml) for its shape. If neither file exists, stop and point the user to [Setup](../../docs/harness/devin-benny.md#setup) and [`setup-benny`](../../automations/benny/skills/setup-benny/SKILL.md).

Check the workspace's `origin` against the configured repository using the [repository identity rule](../../docs/harness/devin-benny.md#repository-tracker-and-control). If the check fails, stop, explain why, and tell the user to start in a checkout of the configured repository.

## 2. Check the Slack tools

Check the required tool schemas and then the posting identity using the [Slack preflight rules](../../docs/harness/devin-benny.md#slack). If a requirement fails, explain which and stop before any writes.

## 3. List the unhandled reports

Read the top-level messages of `slack.source_channel_id` from the last seven days, or the range the user gave. Leave out join, leave and other system messages.

Read the complete thread snapshot for each report and use [the Local journal](../../docs/harness/devin-benny.md#local-journal) with `inspect` to classify it. Use the reported digest as the selection version. List second looks separately. List interrupted or pending work and confirmed verdicts whose reproduction is still incomplete separately. An old verdict without a journal entry remains handled.

Read only. Post nothing in this step.

## 4. Let the user pick

Show the unhandled reports as a table with the time, the author, the first line and the link. Show the reports that need a second look in their own table, with the earlier verdict. State the range you read. A report posted before it is not listed, even when its thread has a new reply, so offer to read a wider range.

Ask which to handle: all, some, or none. When you cannot ask, or the user picks none, stop here with the table as the report.

## 5. Handle each picked report, one at a time

Do not run two reports in parallel. For each one:

1. Fetch the latest complete thread and acquire its journal lock with the selected digest. Stop if the journal detects a change. If an operation is pending, reconcile it from verified evidence before doing further work. Never resend a pending operation. If the connector proves that the operation did not write, record the rejection and apply any required compensation before ending the report.
2. For an unhandled report or a second look, read [`triage-issue-reports`](../../automations/benny/skills/triage-issue-reports/SKILL.md) and follow it to one journal-confirmed verdict.
3. For a newly confirmed `bug` or `performance` verdict, or a selected report with incomplete reproduction, read [`reproduce-and-fix-issues`](../../automations/benny/skills/reproduce-and-fix-issues/SKILL.md) and follow it for the same report. Continue from its trusted verdict without posting it again. Record the observed reproduction outcome with the journal.
4. Use the journal before each external write and confirm the result after a fresh read. Release the lock at the end, including when a pending operation must be left for later review.

A report that stops fail-closed does not stop the run. Record why and go to the next one.

## 6. Report and stop

End with one table: each report's link, its verdict, the repro outcome, and the tracker issue and draft pull request when they exist. List every step that an adapter row skipped and every report that stopped, with the reason.
