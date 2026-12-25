
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/src/lib/prisma";
import { POST } from "./route";

describe("Assignment API Integration Test", () => {
  let agentId: number;
  let requestId: number;

  beforeAll(async () => {
    // Clean up test records
    await prisma.assignment.deleteMany({
      where: {
        request: {
          title: "Integration Test Request",
        },
      },
    });

    await prisma.request.deleteMany({
      where: {
        title: "Integration Test Request",
      },
    });

    await prisma.agent.deleteMany({
      where: {
        email: "integration-test@example.com",
      },
    });

    // Create test agent
    const agent = await prisma.agent.create({
      data: {
        name: "Integration Test Agent",
        email: "integration-test@example.com",
        capacityHours: 8,
        active: true,
        skills: {
          create: [{ name: "Next.js" }],
        },
      },
    });

    agentId = agent.id;

    // Create test request
    const request = await prisma.request.create({
      data: {
        title: "Integration Test Request",
        skill: "Next.js",
        priority: "HIGH",
        effortHours: 3,
      },
    });

    requestId = request.id;
  });

  afterAll(async () => {
    await prisma.assignment.deleteMany({
      where: { requestId },
    });

    await prisma.request.deleteMany({
      where: { id: requestId },
    });

    await prisma.agent.deleteMany({
      where: { id: agentId },
    });

    await prisma.$disconnect();
  });

  it("should assign request on first API call", async () => {
    const response = await POST();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.assignedCount).toBe(1);
    expect(body.totalProcessed).toBe(1);

    const assignment = await prisma.assignment.findUnique({
      where: { requestId },
    });

    expect(assignment).not.toBeNull();
    expect(assignment?.agentId).toBe(agentId);
  });

  it("should not create duplicate assignment on second API call", async () => {
    const response = await POST();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.totalProcessed).toBe(0);
    expect(body.assignedCount).toBe(0);

    const assignments = await prisma.assignment.findMany({
      where: { requestId },
    });

    expect(assignments).toHaveLength(1);
  });
});
