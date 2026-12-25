
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { requestSchema } from "@/src/lib/validations";

type Context = {
  params: Promise<{ id: string }>;
};

// PUT: Update request
export async function PUT(
  req: NextRequest,
  { params }: Context
) {
  try {
    const { id } = await params;
    const requestId = Number(id);

    if (!Number.isInteger(requestId) || requestId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid request ID" },
        { status: 400 }
      );
    }

    const existing = await prisma.request.findUnique({
      where: { id: requestId },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Request not found" },
        { status: 404 }
      );
    }

    // Assigned requests cannot be edited in this version.
    if (existing.status === "ASSIGNED") {
      return NextResponse.json(
        {
          success: false,
          message: "Cannot edit an assigned request",
        },
        { status: 409 }
      );
    }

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

    const updated = await prisma.request.update({
      where: { id: requestId },
      data: validation.data,
    });

    return NextResponse.json({
      success: true,
      message: "Request updated successfully",
      data: updated,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { success: false, message: "Update failed" },
      { status: 500 }
    );
  }
}

// DELETE: Delete request
export async function DELETE(
  req: NextRequest,
  { params }: Context
) {
  try {
    const { id } = await params;
    const requestId = Number(id);

    if (!Number.isInteger(requestId) || requestId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid request ID" },
        { status: 400 }
      );
    }

    const existing = await prisma.request.findUnique({
      where: { id: requestId },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Request not found" },
        { status: 404 }
      );
    }

    if (existing.status === "ASSIGNED") {
      return NextResponse.json(
        {
          success: false,
          message: "Cannot delete an assigned request",
        },
        { status: 409 }
      );
    }

    await prisma.request.delete({
      where: { id: requestId },
    });

    return NextResponse.json({
      success: true,
      message: "Request deleted successfully",
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { success: false, message: "Delete failed" },
      { status: 500 }
    );
  }
}
