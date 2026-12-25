
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const requestId = Number(body.requestId);
    const agentId = Number(body.agentId);

    if (
      !Number.isInteger(requestId) ||
      requestId <= 0 ||
      !Number.isInteger(agentId) ||
      agentId <= 0
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid request or agent ID." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Find request
      const task = await tx.request.findUnique({
        where: { id: requestId },
      });

      if (!task) {
        throw new Error("REQUEST_NOT_FOUND");
      }

      if (task.status !== "UNASSIGNED" || task.assignedAgentId !== null) {
        throw new Error("REQUEST_ALREADY_ASSIGNED");
      }

      // 2. Find active agent with skills and assignments
      const agent = await tx.agent.findFirst({
        where: {
          id: agentId,
          active: true,
        },
        include: {
          skills: true,
          assignments: true,
        },
      });

      if (!agent) {
        throw new Error("AGENT_NOT_AVAILABLE");
      }

      // 3. Check skill
      const hasSkill = agent.skills.some(
        (skill) =>
          skill.name.trim().toLowerCase() ===
          task.skill.trim().toLowerCase()
      );

      if (!hasSkill) {
        throw new Error("SKILL_MISMATCH");
      }

      // 4. Calculate available capacity
      const assignedHours = agent.assignments.reduce(
        (total, assignment) => total + assignment.effortHours,
        0
      );

      const availableHours = Math.max(
        0,
        agent.capacityHours - assignedHours
      );

      if (availableHours < task.effortHours) {
        throw new Error("INSUFFICIENT_CAPACITY");
      }

      // 5. Update request
      const updated = await tx.request.updateMany({
        where: {
          id: requestId,
          status: "UNASSIGNED",
          assignedAgentId: null,
        },
        data: {
          status: "ASSIGNED",
          assignedAgentId: agentId,
          unassignedReason: null,
        },
      });

      if (updated.count !== 1) {
        throw new Error("REQUEST_MODIFIED");
      }

      // 6. Create assignment record
      await tx.assignment.create({
        data: {
          requestId,
          agentId,
          effortHours: task.effortHours,
        },
      });

      return {
        requestId,
        agentId,
        agentName: agent.name,
        effortHours: task.effortHours,
        availableHoursBeforeAssignment: availableHours,
      };
    });

    return NextResponse.json({
      success: true,
      message: "Request manually assigned successfully!",
      data: result,
    });

  } catch (error) {
     console.error("MANUAL ASSIGNMENT ERROR:", error);
    const message =
      error instanceof Error ? error.message : "";

    const errors: Record<string, { status: number; message: string }> = {
      REQUEST_NOT_FOUND: {
        status: 404,
        message: "Request not found.",
      },
      REQUEST_ALREADY_ASSIGNED: {
        status: 409,
        message: "Request is already assigned.",
      },
      AGENT_NOT_AVAILABLE: {
        status: 404,
        message: "Agent not found or inactive.",
      },
      SKILL_MISMATCH: {
        status: 400,
        message: "Agent does not have the required skill.",
      },
      INSUFFICIENT_CAPACITY: {
        status: 400,
        message: "Agent does not have sufficient capacity.",
      },
      REQUEST_MODIFIED: {
        status: 409,
        message: "Request was modified. Please try again.",
      },
    };

    const errorDetails = errors[message];

    return NextResponse.json(
      {
        success: false,
        message: errorDetails?.message || "Manual assignment failed.",
      },
      { status: errorDetails?.status || 500 }
    );
  }
}
