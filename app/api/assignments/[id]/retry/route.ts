
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { runAssignmentEngine } from "@/src/lib/assignment-engine";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const requestId = Number(id);

    if (!Number.isInteger(requestId) || requestId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid request ID." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Find the requested record.
      const task = await tx.request.findUnique({
        where: { id: requestId },
      });

      if (!task) {
        throw new Error("REQUEST_NOT_FOUND");
      }

      if (task.status !== "UNASSIGNED" || task.assignedAgentId !== null) {
        throw new Error("REQUEST_ALREADY_ASSIGNED");
      }

      // 2. Fetch active agents and their existing workload.
      const agents = await tx.agent.findMany({
        where: { active: true },
        include: {
          skills: true,
          assignments: true,
        },
        orderBy: { id: "asc" },
      });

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

      // 3. Run engine for this request only.
      const decisions = runAssignmentEngine(agentInputs, [
        {
          id: task.id,
          title: task.title,
          skill: task.skill,
          priority: task.priority,
          effortHours: task.effortHours,
          createdAt: task.createdAt,
        },
      ]);

      const decision = decisions[0];

      if (!decision) {
        throw new Error("NO_ASSIGNMENT_DECISION");
      }

      // 4. Save the assignment if an agent is available.
      if (decision.status === "ASSIGNED") {
        const updated = await tx.request.updateMany({
          where: {
            id: task.id,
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
          throw new Error("REQUEST_MODIFIED");
        }

        await tx.assignment.create({
          data: {
            requestId: task.id,
            agentId: decision.agentId!,
            effortHours: task.effortHours,
          },
        });

        return {
          status: "ASSIGNED",
          agentId: decision.agentId,
          reason: null,
        };
      }

      // 5. If no suitable agent exists, save the new reason.
      const updated = await tx.request.updateMany({
        where: {
          id: task.id,
          status: "UNASSIGNED",
          assignedAgentId: null,
        },
        data: {
          unassignedReason: decision.reason,
        },
      });

      if (updated.count !== 1) {
        throw new Error("REQUEST_MODIFIED");
      }

      return {
        status: "UNASSIGNED",
        agentId: null,
        reason: decision.reason,
      };
    });

    return NextResponse.json({
      success: true,
      message:
        result.status === "ASSIGNED"
          ? "Request successfully assigned!"
          : `Request is still unassigned. Reason: ${result.reason}`,
      data: result,
    });
  } catch (error) {
    console.error("Retry assignment error:", error);

    const message =
      error instanceof Error ? error.message : "";

    if (message === "REQUEST_NOT_FOUND") {
      return NextResponse.json(
        { success: false, message: "Request not found." },
        { status: 404 }
      );
    }

    if (message === "REQUEST_ALREADY_ASSIGNED") {
      return NextResponse.json(
        { success: false, message: "This request is already assigned." },
        { status: 409 }
      );
    }

    if (message === "REQUEST_MODIFIED") {
      return NextResponse.json(
        { success: false, message: "Request was modified. Refresh and try again." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Failed to retry assignment.",
      },
      { status: 500 }
    );
  }
}
