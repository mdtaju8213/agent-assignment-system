
export type Priority = "HIGH" | "MEDIUM" | "LOW";

export type AgentInput = {
  id: number;
  name: string;
  active: boolean;
  capacityHours: number;
  assignedHours: number;
  skills: string[];
};

export type RequestInput = {
  id: number;
  title: string;
  skill: string;
  priority: Priority;
  effortHours: number;
  createdAt: Date;
};

export type UnassignedReason =
  | "NO_ACTIVE_AGENTS"
  | "NO_MATCHING_SKILL"
  | "INSUFFICIENT_CAPACITY";

export type AssignmentDecision = {
  requestId: number;
  status: "ASSIGNED" | "UNASSIGNED";
  agentId: number | null;
  reason: UnassignedReason | null;
};

const priorityRank: Record<Priority, number> = {
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

function normalizeSkill(skill: string): string {
  return skill.trim().toLowerCase();
}

export function runAssignmentEngine(
  agents: AgentInput[],
  requests: RequestInput[]
): AssignmentDecision[] {
  // Track each agent's remaining capacity.
  const remainingCapacity = new Map<number, number>();

  for (const agent of agents) {
    remainingCapacity.set(
      agent.id,
      Math.max(0, agent.capacityHours - agent.assignedHours)
    );
  }

  // Process HIGH priority requests first.
  // For equal priority, process older requests first.
  const sortedRequests = [...requests].sort((a, b) => {
    const priorityDifference =
      priorityRank[a.priority] - priorityRank[b.priority];

    if (priorityDifference !== 0) {
      return priorityDifference;
    }

    const dateDifference =
      new Date(a.createdAt).getTime() -
      new Date(b.createdAt).getTime();

    if (dateDifference !== 0) {
      return dateDifference;
    }

    return a.id - b.id;
  });

  const decisions: AssignmentDecision[] = [];

  for (const request of sortedRequests) {
    const activeAgents = agents.filter((agent) => agent.active);

    if (activeAgents.length === 0) {
      decisions.push({
        requestId: request.id,
        status: "UNASSIGNED",
        agentId: null,
        reason: "NO_ACTIVE_AGENTS",
      });

      continue;
    }

    // Find agents with the required skill.
    const matchingAgents = activeAgents.filter((agent) =>
      agent.skills.some(
        (skill) =>
          normalizeSkill(skill) === normalizeSkill(request.skill)
      )
    );

    if (matchingAgents.length === 0) {
      decisions.push({
        requestId: request.id,
        status: "UNASSIGNED",
        agentId: null,
        reason: "NO_MATCHING_SKILL",
      });

      continue;
    }

    // Keep only agents who have enough remaining capacity.
    const availableAgents = matchingAgents.filter((agent) => {
      const remaining = remainingCapacity.get(agent.id) ?? 0;
      return remaining >= request.effortHours;
    });

    if (availableAgents.length === 0) {
      decisions.push({
        requestId: request.id,
        status: "UNASSIGNED",
        agentId: null,
        reason: "INSUFFICIENT_CAPACITY",
      });

      continue;
    }

    // Best Fit: choose the agent with the least capacity
    // remaining after this request is assigned.
    availableAgents.sort((a, b) => {
      const aRemaining =
        (remainingCapacity.get(a.id) ?? 0) - request.effortHours;

      const bRemaining =
        (remainingCapacity.get(b.id) ?? 0) - request.effortHours;

      if (aRemaining !== bRemaining) {
        return aRemaining - bRemaining;
      }

      const nameDifference = a.name.localeCompare(b.name);

      if (nameDifference !== 0) {
        return nameDifference;
      }

      return a.id - b.id;
    });

    const selectedAgent = availableAgents[0];

    // Update capacity immediately so the next request
    // cannot use the same hours again.
    const currentRemaining =
      remainingCapacity.get(selectedAgent.id) ?? 0;

    remainingCapacity.set(
      selectedAgent.id,
      currentRemaining - request.effortHours
    );

    decisions.push({
      requestId: request.id,
      status: "ASSIGNED",
      agentId: selectedAgent.id,
      reason: null,
    });
  }

  return decisions;
}
