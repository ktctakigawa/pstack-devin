---
name: make-bot-ui
description: >-
  Explain the unsupported Cursor/Grok Bot webhook workflow when asked to use
  /make-bot-ui. This Devin distribution does not provision webhook routines or
  a replacement automation service.
disable-model-invocation: true
---
# Bot UI availability

The upstream skill creates a Cursor/Grok Bot webhook routine, requests its sender key through Cursor's secret card, and hosts a page that wakes that routine. Those routine and secret-card tools are not Devin CLI features. This distribution does not provide that integration.

When invoked, explain that the bot-triggering part is unavailable here. Do not call Cursor's `update_state` or `SendToUser`, ask the user to configure a Cloud Automation, create an API integration, or install a server, scheduler, daemon, or Tailscale to imitate the missing routine.

If the user instead wants an ordinary page or dashboard, handle that as a separate application task using the project's existing tools. An already-authorized, existing webhook may be connected only when the user asks for that specific integration and its supported interface is known. Keep any existing credentials on the server, never in the browser or chat. A working page alone is not evidence that a bot can be triggered.
