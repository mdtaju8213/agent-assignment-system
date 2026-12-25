
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { agentSchema } from "@/src/lib/validations";

type Context = {
  params: Promise<{ id: string }>;
};

// PUT: Update agent
export async function PUT(
  req: NextRequest,
  { params }: Context
) {
  try {
    const { id } = await params;
    const agentId = Number(id);

    if (!Number.isInteger(agentId) || agentId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid agent ID" },
        { status: 400 }
      );
    }

    const existing = await prisma.agent.findUnique({
      where: { id: agentId },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Agent not found" },
        { status: 404 }
      );
    }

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

    // Check duplicate email
    const duplicateEmail = await prisma.agent.findFirst({
      where: {
        email,
        NOT: { id: agentId },
      },
    });

    if (duplicateEmail) {
      return NextResponse.json(
        { success: false, message: "Email already exists" },
        { status: 409 }
      );
    }

    // Check existing workload
    const assignments = await prisma.assignment.aggregate({
      where: { agentId },
      _sum: { effortHours: true },
    });

    const assignedHours = assignments._sum.effortHours ?? 0;

    if (capacityHours < assignedHours) {
      return NextResponse.json(
        {
          success: false,
          message: `Capacity cannot be less than assigned workload (${assignedHours} hours)`,
        },
        { status: 409 }
      );
    }

    const updatedAgent = await prisma.$transaction(
      async (tx) => {
        await tx.agent.update({
          where: { id: agentId },
          data: {
            name,
            email,
            capacityHours,
          },
        });

        await tx.agentSkill.deleteMany({
          where: { agentId },
        });

        await tx.agentSkill.createMany({
          data: skills.map((skill) => ({
            agentId,
            name: skill,
          })),
        });

        return tx.agent.findUnique({
          where: { id: agentId },
          include: { skills: true },
        });
      }
    );

    return NextResponse.json({
      success: true,
      message: "Agent updated successfully",
      data: updatedAgent,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { success: false, message: "Agent update failed" },
      { status: 500 }
    );
  }
}

// DELETE: Deactivate agent
export async function DELETE(
  req: NextRequest,
  { params }: Context
) {
  try {
    const { id } = await params;
    const agentId = Number(id);

    if (!Number.isInteger(agentId) || agentId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid agent ID" },
        { status: 400 }
      );
    }

    const agent = await prisma.agent.findUnique({
      where: { id: agentId },
    });

    if (!agent) {
      return NextResponse.json(
        { success: false, message: "Agent not found" },
        { status: 404 }
      );
    }

    if (!agent.active) {
      return NextResponse.json(
        { success: false, message: "Agent is already inactive" },
        { status: 409 }
      );
    }

    await prisma.agent.update({
      where: { id: agentId },
      data: { active: false },
    });

    return NextResponse.json({
      success: true,
      message: "Agent deactivated successfully",
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { success: false, message: "Agent deactivation failed" },
      { status: 500 }
    );
  }
}
