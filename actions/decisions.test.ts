import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createDecision: vi.fn(),
  deleteDecision: vi.fn(),
  listDecisions: vi.fn(),
  updateDecision: vi.fn(),
}));

vi.mock("../server/lib/decisions.js", () => ({
  createDecision: mocks.createDecision,
  deleteDecision: mocks.deleteDecision,
  listDecisions: mocks.listDecisions,
  updateDecision: mocks.updateDecision,
}));

vi.mock("../server/lib/current-user.js", () => ({
  requireUserEmail: (email: string | undefined) => {
    if (!email) throw new Error("Authentication required.");
    return email;
  },
}));

import createDecisionAction from "./create-decision.js";
import deleteDecisionAction from "./delete-decision.js";
import listDecisionsAction from "./list-decisions.js";
import updateDecisionAction from "./update-decision.js";

const sampleDecision = {
  id: "decision-1",
  title: "Choose a local database",
  context: "Keep local setup lightweight.",
  chosenOption: "PGlite",
  status: "open" as const,
  createdAt: "2026-12-15T10:00:00.000Z",
  updatedAt: "2026-12-15T10:00:00.000Z",
};

const context = {
  userEmail: "demo@example.com",
  caller: "test" as const,
};

describe("decision actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists decisions scoped to the current user", async () => {
    mocks.listDecisions.mockResolvedValue([sampleDecision]);

    await expect(
      listDecisionsAction.run({ status: "open" }, context),
    ).resolves.toEqual({ decisions: [sampleDecision] });
    expect(mocks.listDecisions).toHaveBeenCalledWith(
      "demo@example.com",
      "open",
    );
  });

  it("creates a decision with a trimmed title", async () => {
    mocks.createDecision.mockResolvedValue(sampleDecision);

    await expect(
      createDecisionAction.run(
        {
          title: "Choose a local database",
          context: "Keep local setup lightweight.",
          chosenOption: "PGlite",
        },
        context,
      ),
    ).resolves.toEqual({ decision: sampleDecision });
    expect(mocks.createDecision).toHaveBeenCalledWith({
      ownerEmail: "demo@example.com",
      title: "Choose a local database",
      context: "Keep local setup lightweight.",
      chosenOption: "PGlite",
    });
  });

  it("updates a decision status and chosen option", async () => {
    const decided = {
      ...sampleDecision,
      status: "decided" as const,
      updatedAt: "2026-12-15T11:00:00.000Z",
    };
    mocks.updateDecision.mockResolvedValue(decided);

    await expect(
      updateDecisionAction.run(
        {
          id: "decision-1",
          status: "decided",
          chosenOption: "PGlite",
        },
        context,
      ),
    ).resolves.toEqual({ decision: decided });
    expect(mocks.updateDecision).toHaveBeenCalledWith({
      ownerEmail: "demo@example.com",
      id: "decision-1",
      chosenOption: "PGlite",
      status: "decided",
    });
  });

  it("deletes a decision owned by the current user", async () => {
    mocks.deleteDecision.mockResolvedValue(true);

    await expect(
      deleteDecisionAction.run({ id: "decision-1" }, context),
    ).resolves.toEqual({ ok: true, id: "decision-1" });
    expect(mocks.deleteDecision).toHaveBeenCalledWith({
      ownerEmail: "demo@example.com",
      id: "decision-1",
    });
  });

  it("rejects updates without any changed field", () => {
    expect(() =>
      updateDecisionAction.schema.parse({ id: "decision-1" }),
    ).toThrow();
  });
});
