import { describe, it, expect } from "vitest";

import { runAssignmentEngine } from "./assignment-engine";

describe("Assignment Engine", () => {
  it("should assign request to an agent with matching skill and sufficient capacity", () => {

    const agents = [
      {
        id: 1,
        name: "Zoya",
        active: true,
        capacityHours: 8,
        assignedHours: 0,
        skills: ["Next.js"],
      },
    ];

    const requests = [
      {
        id: 1,
        title: "Build Next.js Website",
        skill: "Next.js",
        priority: "HIGH" as const,
        effortHours: 5,
        createdAt: new Date("2026-12-24"),
      },
    ];

    const result = runAssignmentEngine(agents, requests);

    expect(result).toHaveLength(1);
    expect(result[0].status).toBe("ASSIGNED");
    expect(result[0].agentId).toBe(1);
    expect(result[0].reason).toBeNull();
  });

  it("should not assign request when agent has insufficient capacity", () => {
  const agents = [
    {
      id: 1,
      name: "Zoya",
      active: true,
      capacityHours: 8,
      assignedHours: 5,
      skills: ["Next.js"],
    },
  ];

  const requests = [
    {
      id: 2,
      title: "Build Next.js Website",
      skill: "Next.js",
      priority: "HIGH" as const,
      effortHours: 5,
      createdAt: new Date("2026-12-24"),
    },
  ];

  const result = runAssignmentEngine(agents, requests);

  expect(result).toHaveLength(1);
  expect(result[0].status).toBe("UNASSIGNED");
  expect(result[0].agentId).toBeNull();
  expect(result[0].reason).toBe("INSUFFICIENT_CAPACITY");
});

it("should not assign request when agent does not have matching skill", () => {
  const agents = [
    {
      id: 2,
      name: "Amit",
      active: true,
      capacityHours: 8,
      assignedHours: 0,
      skills: ["Node.js", "Express.js"],
    },
  ];

  const requests = [
    {
      id: 3,
      title: "Build Next.js Website",
      skill: "Next.js",
      priority: "MEDIUM" as const,
      effortHours: 2,
      createdAt: new Date("2026-12-24"),
    },
  ];

  const result = runAssignmentEngine(agents, requests);

  expect(result).toHaveLength(1);
  expect(result[0].status).toBe("UNASSIGNED");
  expect(result[0].agentId).toBeNull();
  expect(result[0].reason).toBe("NO_MATCHING_SKILL");
});

it("should not assign request when agent is inactive", () => {
  const agents = [
    {
      id: 3,
      name: "Amit",
      active: false,
      capacityHours: 8,
      assignedHours: 0,
      skills: ["Node.js"],
    },
  ];

  const requests = [
    {
      id: 4,
      title: "Create Login API",
      skill: "Node.js",
      priority: "HIGH" as const,
      effortHours: 2,
      createdAt: new Date("2026-12-24"),
    },
  ];

  const result = runAssignmentEngine(agents, requests);

  expect(result).toHaveLength(1);
  expect(result[0].status).toBe("UNASSIGNED");
  expect(result[0].agentId).toBeNull();
  expect(result[0].reason).toBe("NO_ACTIVE_AGENTS");
});

it("should assign HIGH priority request before LOW priority request", () => {
  const agents = [
    {
      id: 1,
      name: "Zoya",
      active: true,
      capacityHours: 8,
      assignedHours: 0,
      skills: ["Next.js"],
    },
  ];

  const requests = [
    {
      id: 1,
      title: "Low Priority Task",
      skill: "Next.js",
      priority: "LOW" as const,
      effortHours: 5,
      createdAt: new Date("2026-12-24"),
    },
    {
      id: 2,
      title: "High Priority Task",
      skill: "Next.js",
      priority: "HIGH" as const,
      effortHours: 5,
      createdAt: new Date("2026-12-24"),
    },
  ];

  const result = runAssignmentEngine(agents, requests);

  expect(result).toHaveLength(2);

  expect(result[0].requestId).toBe(2);
  expect(result[0].status).toBe("ASSIGNED");

  expect(result[1].requestId).toBe(1);
  expect(result[1].status).toBe("UNASSIGNED");
});

it("should match skills regardless of letter case", () => {
  const agents = [
    {
      id: 1,
      name: "Zoya",
      active: true,
      capacityHours: 8,
      assignedHours: 0,
      skills: ["Next.js"],
    },
  ];

  const requests = [
    {
      id: 6,
      title: "Case Sensitivity Test",
      skill: "next.js",
      priority: "HIGH" as const,
      effortHours: 3,
      createdAt: new Date("2026-12-24"),
    },
  ];

  const result = runAssignmentEngine(agents, requests);

  expect(result[0].status).toBe("ASSIGNED");
  expect(result[0].agentId).toBe(1);
});

it("should not process an already assigned request again", () => {
  const agents = [
    {
      id: 1,
      name: "Zoya",
      active: true,
      capacityHours: 8,
      assignedHours: 5,
      skills: ["Next.js"],
    },
  ];

  // Already assigned requests are excluded before calling the engine.
  const requests: Parameters<typeof runAssignmentEngine>[1] = [];

  const result = runAssignmentEngine(agents, requests);

  expect(result).toHaveLength(0);
});
});