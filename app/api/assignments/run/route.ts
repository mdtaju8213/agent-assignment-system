import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { runAssignmentEngine } from "@/src/lib/assignment-engine";

export async function POST() {
  try {
    const result = await prisma.$transaction(async (tx) => {
      // 1. Fetch agents with their existing assignments.
      const agents = await tx.agent.findMany({
        where: { active: true },
        include: {
          skills: true,
          assignments: true,
        },
        orderBy: { id: "asc" },
      });

      // 2. Calculate already assigned workload.
      const agentInputs = agents.map((agent) => ({
        id: agent.id,
        name: agent.name,
        active: agent.active,
        capacityHours: agent.capacityHours,
        assignedHours: agent.assignments.reduce(
          (total, assignment) => total + assignment.effortHours,
          0
        ),
        skills: agent.skills.map((skill) => skill.name),
      }));

      // 3. Fetch only unassigned requests.
      const requests = await tx.request.findMany({
        where: { status: "UNASSIGNED" },
        orderBy: { createdAt: "asc" },
      });

      // 4. Run our pure assignment engine.
      const decisions = runAssignmentEngine(
        agentInputs,
        requests.map((request) => ({
          id: request.id,
          title: request.title,
          skill: request.skill,
          priority: request.priority,
          effortHours: request.effortHours,
          createdAt: request.createdAt,
        }))
      );

      let assignedCount = 0;
      let unassignedCount = 0;

      // 5. Save every decision.
      for (const decision of decisions) {
        if (decision.status === "ASSIGNED") {
          // Guard against a request being assigned twice.
          const updated = await tx.request.updateMany({
            where: {
              id: decision.requestId,
              status: "UNASSIGNED",
              assignedAgentId: null,
            },
            data: {
              status: "ASSIGNED",
              assignedAgentId: decision.agentId,
              unassignedReason: null,
            },
          });

          if (updated.count !== 1) {
            throw new Error(
              `Request ${decision.requestId} was modified concurrently.`
            );
          }

          await tx.assignment.create({
            data: {
              requestId: decision.requestId,
              agentId: decision.agentId!,
              effortHours:
                requests.find(
                  (request) => request.id === decision.requestId
                )!.effortHours,
            },
          });

          assignedCount++;
        } else {
          await tx.request.updateMany({
            where: {
              id: decision.requestId,
              status: "UNASSIGNED",
              assignedAgentId: null,
            },
            data: {
              unassignedReason: decision.reason,
            },
          });

          unassignedCount++;
        }
      }

      return {
        totalProcessed: decisions.length,
        assignedCount,
        unassignedCount,
        decisions,
      };
    });

    return NextResponse.json({
      success: true,
      message: "Assignment process completed successfully.",
      ...result,
    });
  } catch (error) {
    console.error("Assignment error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to run assignment process.",
      },
      { status: 500 }
    );
  }
}