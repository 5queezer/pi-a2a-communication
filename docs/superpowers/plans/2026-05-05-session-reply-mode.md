# Session Reply Mode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add configurable A2A session response behavior so callers can either get the current fire-and-forget submission confirmation or await the active Pi session's final reply.

**Architecture:** Extend server config with `sessionReplyMode: "submit" | "await"`, defaulting to `"await"`. `A2AServer` will call a new `submitToSessionAndWait` executor when in await mode, falling back to existing submit-only behavior when configured. `index.ts` will provide a small event-based reply bridge that correlates A2A-submitted user messages to subsequent Pi turn endings.

**Tech Stack:** TypeScript, Node HTTP server, Vitest, Pi extension event API.

---

### Task 1: Server config and executor contract

**Files:**
- Modify: `types.ts`
- Modify: `config.ts`
- Modify: `a2a-server.ts`
- Test: `a2a-server.test.ts`

- [ ] Add `ServerSessionReplyMode = "submit" | "await"` and optional `sessionReplyMode?: ServerSessionReplyMode` to `ServerConfig`.
- [ ] Set `server.sessionReplyMode: "await"` in default configs.
- [ ] Extend `SessionExecutor` with `submitToSessionAndWait?: (message: string, timeoutMs: number) => Promise<string>`.
- [ ] Change `submitToActiveSession` to be async. If `sessionReplyMode === "submit"`, preserve the old canned response. If `"await"`, require `submitToSessionAndWait` and return its result.
- [ ] Add Vitest coverage that constructs `A2AServer` with fake executor and verifies await mode returns executor text while submit mode returns the old canned message.

### Task 2: Pi event reply bridge

**Files:**
- Modify: `index.ts`

- [ ] Add a small in-file `SessionReplyBridge` class.
- [ ] Register `message_start` and `turn_end` handlers once in the extension factory.
- [ ] On `submitAndWait`, prepend a hidden correlation marker to the user message, enqueue pending request, call `pi.sendUserMessage(..., { deliverAs: "followUp" })`, and resolve on the `turn_end` for the correlated request.
- [ ] Extract assistant text from `turn_end.message.content` text parts; use a clear fallback if empty.
- [ ] Timeout pending requests using `server.taskTimeout ?? 120000` and reject with an actionable error.

### Task 3: Docs and verification

**Files:**
- Modify: `README.md`

- [ ] Document `server.sessionReplyMode` with both modes and note that `await` is now default.
- [ ] Run `npm test` and `npm run build`.
