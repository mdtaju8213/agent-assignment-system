
import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";

export async function GET() {
  try {
    // Total requests
    const totalRequests = await prisma.request.count();

    // Assigned requests
    const assignedRequests = await prisma.request.count({
      where: {
        status: "ASSIGNED",
      },
    });

    // Unassigned requests
    const unassignedRequests = await prisma.request.count({
      where: {
        status: "UNASSIGNED",
      },
    });

    // Total active agents
    const totalAgents = await prisma.agent.count({
      where: {
        active: true,
      },
    });

    // Recent requests
    const recentRequests = await prisma.request.findMany({
      take: 5,
      orderBy: {
        createdAt: "desc",
      },
      include: {
        assignedAgent: {
          select: {
            name: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        totalRequests,
        assignedRequests,
        unassignedRequests,
        totalAgents,
        recentRequests,
      },
    });
  } catch (error) {
    console.error("Dashboard API Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch dashboard data",
      },
      { status: 500 }
    );
  }
}
