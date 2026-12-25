
import { PrismaClient, Priority } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Create agents only once
  const agents = [
    {
      name: "Rahul",
      email: "rahul@example.com",
      capacityHours: 8,
      skills: ["React.js", "Next.js"],
    },
    {
      name: "Amit",
      email: "amit@example.com",
      capacityHours: 6,
      skills: ["Node.js", "Express.js"],
    },
    {
      name: "Sara",
      email: "sara@example.com",
      capacityHours: 5,
      skills: ["Python"],
    },
  ];

  for (const item of agents) {
    const agent = await prisma.agent.upsert({
      where: { email: item.email },
      update: {},
      create: {
        name: item.name,
        email: item.email,
        capacityHours: item.capacityHours,
        skills: {
          create: item.skills.map((name) => ({ name })),
        },
      },
    });

    for (const skill of item.skills) {
      await prisma.agentSkill.upsert({
        where: {
          agentId_name: {
            agentId: agent.id,
            name: skill,
          },
        },
        update: {},
        create: {
          agentId: agent.id,
          name: skill,
        },
      });
    }
  }

  // Create initial requests only when queue is empty
  const count = await prisma.request.count();

  if (count === 0) {
    await prisma.request.createMany({
      data: [
        {
          title: "Build React Dashboard",
          skill: "React.js",
          priority: Priority.HIGH,
          effortHours: 4,
        },
        {
          title: "Create Login API",
          skill: "Node.js",
          priority: Priority.MEDIUM,
          effortHours: 3,
        },
        {
          title: "Python Data Analysis",
          skill: "Python",
          priority: Priority.HIGH,
          effortHours: 4,
        },
        {
          title: "Build Next.js Website",
          skill: "Next.js",
          priority: Priority.LOW,
          effortHours: 5,
        },
      ],
    });
  }

  console.log("Seed completed successfully!");
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
