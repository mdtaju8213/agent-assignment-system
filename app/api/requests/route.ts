
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { requestSchema } from "@/src/lib/validations";

// GET: Fetch all requests
export async function GET() {
  try {
    const requests = await prisma.request.findMany({
      include: {
        assignedAgent: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      data: requests,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch requests" },
      { status: 500 }
    );
  }
}

// POST: Create new request
export async function POST(req: NextRequest) {
  try {
    const body: unknown = await req.json();

    const validation = requestSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const request = await prisma.request.create({
      data: validation.data,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Request created successfully",
        data: request,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { success: false, message: "Failed to create request" },
      { status: 500 }
    );
  }
}
