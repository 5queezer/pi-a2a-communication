import { describe, expect, it } from "vitest";
import { A2AServer } from "./a2a-server.js";
import type { ExtensionContext } from "@mariozechner/pi-coding-agent";
import type { SecurityConfig, ServerConfig } from "./types.js";

const security: SecurityConfig = {
  defaultScheme: "none",
  verifySsl: true,
};

const ctx = {
  model: undefined,
} as unknown as ExtensionContext;

function serverConfig(overrides: Partial<ServerConfig> = {}): ServerConfig {
  return {
    enabled: true,
    port: 0,
    host: "127.0.0.1",
    basePath: "/a2a",
    executionMode: "session",
    ...overrides,
  };
}

describe("A2AServer session reply mode", () => {
  it("await mode returns the active Pi session reply", async () => {
    const server = new A2AServer(serverConfig({ sessionReplyMode: "await", taskTimeout: 1234 }), security, ctx, {
      submitToSession: () => {
        throw new Error("submit-only executor should not be used in await mode");
      },
      submitToSessionAndWait: async (message, timeoutMs) => {
        expect(message).toContain("A2A task received");
        expect(message).toContain("What is the autoresearch state?");
        expect(timeoutMs).toBe(1234);
        return "Current autoresearch state: best run kept.";
      },
    });

    await expect((server as any).executePiTask("What is the autoresearch state?")).resolves.toBe(
      "Current autoresearch state: best run kept."
    );
  });

  it("submit mode preserves the immediate submission confirmation", async () => {
    let submitted = "";
    const server = new A2AServer(serverConfig({ sessionReplyMode: "submit" }), security, ctx, {
      submitToSession: (message) => {
        submitted = message;
      },
      submitToSessionAndWait: async () => {
        throw new Error("await executor should not be used in submit mode");
      },
    });

    await expect((server as any).executePiTask("ping")).resolves.toContain(
      "A2A task submitted to the active Pi session"
    );
    expect(submitted).toContain("ping");
  });
});
