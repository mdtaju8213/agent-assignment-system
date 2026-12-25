
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { agentSchema } from "@/src/lib/validations";

// GET: Fetch all agents
export async function GET() {
  try {
    const agents = await prisma.agent.findMany({
      include: {
        skills: true,
        assignments: {
          select: {
            effortHours: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const result = agents.map((agent) => {
      const assignedHours = agent.assignments.reduce(
        (total, assignment) =>
          total + assignment.effortHours,
        0
      );

      return {
        ...agent,
        assignedHours,
        availableHours: Math.max(
          0,
          agent.capacityHours - assignedHours
        ),
      };
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch agents" },
      { status: 500 }
    );
  }
}

// POST: Create new agent
export async function POST(req: NextRequest) {
  try {
    const body: unknown = await req.json();

    const validation = agentSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { name, email, capacityHours, skills } =
      validation.data;

    const existingAgent = await prisma.agent.findUnique({
      where: { email },
    });

    if (existingAgent) {
      return NextResponse.json(
        {
          success: false,
          message: "Email already exists",
        },
        { status: 409 }
      );
    }

    const agent = await prisma.agent.create({
      data: {
        name,
        email,
        capacityHours,
        skills: {
          create: skills.map((skill) => ({
            name: skill,
          })),
        },
      },
      include: {
        skills: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Agent created successfully",
        data: agent,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { success: false, message: "Failed to create agent" },
      { status: 500 }
    );
  }
}
