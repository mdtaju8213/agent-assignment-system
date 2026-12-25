
export interface RecentRequest {
  id: number;
  title: string;
  skill: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  effortHours: number;
  status: "ASSIGNED" | "UNASSIGNED";
  unassignedReason: string | null;
  assignedAgent: {
    name: string;
  } | null;
}

export interface DashboardData {
  totalRequests: number;
  assignedRequests: number;
  unassignedRequests: number;
  totalAgents: number;
  recentRequests: RecentRequest[];
}
