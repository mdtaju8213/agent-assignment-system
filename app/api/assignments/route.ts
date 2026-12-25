
import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";

export async function GET() {
  try {
    // 1. Fetch all assignment records.
    const assignments = await prisma.assignment.findMany({
      include: {
        request: {
          select: {
            id: true,
            title: true,
            skill: true,
            priority: true,
            effortHours: true,
            status: true,
          },
        },
        agent: {
          select: {
            id: true,
            name: true,
            email: true,
            active: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    // Fetch all unassigned requests.
const unassignedRequests = await prisma.request.findMany({
  where: {
    status: "UNASSIGNED",
  },
  select: {
    id: true,
    title: true,
    skill: true,
    priority: true,
    effortHours: true,
    unassignedReason: true,
    createdAt: true,
  },
  orderBy: {
    createdAt: "asc",
  },
});

    // 2. Fetch agents and their assigned workload.
    const agents = await prisma.agent.findMany({
      include: {
        assignments: {
          select: {
            effortHours: true,
          },
        },
      },
      orderBy: {
        name: "asc",
      },
    });

    // 3. Calculate agent-wise workload.
    const agentWorkloads = agents.map((agent) => {
      const assignedHours = agent.assignments.reduce(
        (total, assignment) =>
          total + assignment.effortHours,
        0
      );

      return {
        id: agent.id,
        name: agent.name,
        active: agent.active,
        capacityHours: agent.capacityHours,
        assignedHours,
        availableHours: Math.max(
          0,
          agent.capacityHours - assignedHours
        ),
        totalAssignments: agent.assignments.length,
      };
    });

    // 4. Return API response.
    return NextResponse.json({
      success: true,
      data: {
        totalAssignments: assignments.length,
        assignments,
        agentWorkloads,
         unassignedRequests,
      },
    });

  //  return NextResponse.json({
  //success: true,
  //data: {
   // totalAssignments: assignments.length,
   // assignments,
   // agentWorkloads,
   // unassignedRequests,
  //},
//});

  } catch (error) {
    console.error("Assignment history error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch assignment history.",
      },
      { status: 500 }
    );
  }
}
