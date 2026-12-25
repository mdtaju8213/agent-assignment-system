
"use client";

import { useEffect, useState } from "react";

interface UnassignedRequest {
  id: number;
  title: string;
  skill: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  effortHours: number;
  unassignedReason: string | null;
  createdAt: string;
}

interface Assignment {
  id: number;
  createdAt: string;
  effortHours: number;
  request: {
    id: number;
    title: string;
    skill: string;
    priority: "HIGH" | "MEDIUM" | "LOW";
    effortHours: number;
    status: string;
  };
  agent: {
    id: number;
    name: string;
    email: string;
    active: boolean;
  };
}

interface AgentWorkload {
  id: number;
  name: string;
  active: boolean;
  capacityHours: number;
  assignedHours: number;
  availableHours: number;
  totalAssignments: number;
}

interface AssignmentData {
  totalAssignments: number;
  assignments: Assignment[];
  agentWorkloads: AgentWorkload[];
  unassignedRequests: UnassignedRequest[];
}

export default function AssignmentsPage() {
  const [data, setData] = useState<AssignmentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [agentFilter, setAgentFilter] = useState("ALL");

  const [retryingRequestId, setRetryingRequestId] =
    useState<number | null>(null);

  const [retryMessage, setRetryMessage] = useState("");

  const [selectedAgents, setSelectedAgents] = useState<
  Record<number, number>
>({});

const [manualAssigningId, setManualAssigningId] =
  useState<number | null>(null);

const [manualAssignMessage, setManualAssignMessage] =
  useState("");

  useEffect(() => {
    fetchAssignments();
  }, []);

  const fetchAssignments = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/assignments");
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to fetch assignments"
        );
      }

      setData(result.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRetryAssignment = async (requestId: number) => {
    try {
      setRetryingRequestId(requestId);
      setRetryMessage("");

      const response = await fetch(
        `/api/assignments/${requestId}/retry`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Retry failed");
      }

      setRetryMessage(result.message);

      // Refresh assignment history and workload.
      await fetchAssignments();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Something went wrong"
      );
    } finally {
      setRetryingRequestId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center">
        Loading assignment history...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8">
        <p className="text-red-600">{error}</p>
        <button
          onClick={fetchAssignments}
          className="mt-4 rounded bg-blue-600 px-4 py-2 text-white"
        >
          Retry
        </button>
      </div>
    );
  }


  if (!data) return null;

  const filteredAssignments = data.assignments.filter(
    (assignment) => {
      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        assignment.request.title
          .toLowerCase()
          .includes(searchText) ||
        assignment.agent.name
          .toLowerCase()
          .includes(searchText) ||
        assignment.request.skill
          .toLowerCase()
          .includes(searchText);

      const matchesPriority =
        priorityFilter === "ALL" ||
        assignment.request.priority === priorityFilter;

      const matchesAgent =
        agentFilter === "ALL" ||
        assignment.agent.id.toString() === agentFilter;

      return (
        matchesSearch &&
        matchesPriority &&
        matchesAgent
      );
    }
  );

  const clearFilters = () => {
    setSearch("");
    setPriorityFilter("ALL");
    setAgentFilter("ALL");
  };

const handleManualAssignment = async (requestId: number) => {
  const agentId = selectedAgents[requestId];

  if (!agentId) {
    setManualAssignMessage("Please select an agent.");
    return;
  }

  try {
    setManualAssigningId(requestId);
    setManualAssignMessage("");

    const response = await fetch("/api/assignments/manual", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        requestId,
        agentId,
      }),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Manual assignment failed.");
    }

    setManualAssignMessage(result.message);

    setSelectedAgents((prev) => {
      const updated = { ...prev };
      delete updated[requestId];
      return updated;
    });

    await fetchAssignments();

  } catch (error) {
    setManualAssignMessage(
      error instanceof Error
        ? error.message
        : "Something went wrong."
    );
  } finally {
    setManualAssigningId(null);
  }
};

  return (
    <main className="min-h-screen bg-gray-100 p-6">
      <div className="mx-auto max-w-7xl space-y-8">

        {/* Page heading */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Assignment History
            </h1>
            <p className="mt-2 text-gray-600">
              View assigned requests and agent workloads.
            </p>
          </div>

          {/* Search and Filters */}
          <div className="grid grid-cols-1 gap-4 border-b p-5 md:grid-cols-4">

            {/* Search */}
            <input
              type="text"
              placeholder="Search request, agent or skill..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-lg border px-4 py-2 outline-none focus:border-blue-500"
            />

            {/* Priority Filter */}
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="rounded-lg border px-4 py-2"
            >
              <option value="ALL">All Priorities</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>

            {/* Agent Filter */}
            <select
              value={agentFilter}
              onChange={(e) => setAgentFilter(e.target.value)}
              className="rounded-lg border px-4 py-2"
            >
              <option value="ALL">All Agents</option>

              {data.agentWorkloads.map((agent) => (
                <option key={agent.id} value={agent.id.toString()}>
                  {agent.name}
                </option>
              ))}
            </select>

            {/* Clear Filters */}
            <button
              onClick={clearFilters}
              className="rounded-lg bg-gray-200 px-4 py-2 hover:bg-gray-300"
            >
              Clear Filters
            </button>

          </div>

          <p className="px-5 py-3 text-sm text-gray-600">
            Showing {filteredAssignments.length} of {data.totalAssignments} assignments
          </p>

          <button
            onClick={fetchAssignments}
            className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
          >
            Refresh
          </button>
        </div>

        {/* Summary */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-white p-6 shadow">
            <p className="text-sm text-gray-500">
              Total Assignments
            </p>
            <h2 className="mt-2 text-3xl font-bold text-gray-900">
              {data.totalAssignments}
            </h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow">
            <p className="text-sm text-gray-500">
              Total Agents
            </p>
            <h2 className="mt-2 text-3xl font-bold text-gray-900">
              {data.agentWorkloads.length}
            </h2>
          </div>
        </section>

        {/* Assignment history table */}
        <section className="overflow-hidden rounded-xl bg-white shadow">
          <div className="border-b p-5">
            <h2 className="text-xl font-semibold text-gray-900">
              Assignment Records
            </h2>
          </div>

          {filteredAssignments.length === 0 ? (
            <p className="p-8 text-center text-gray-500">
              No matching assignments found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="p-4">Request</th>
                    <th className="p-4">Agent</th>
                    <th className="p-4">Skill</th>
                    <th className="p-4">Priority</th>
                    <th className="p-4">Effort</th>
                    <th className="p-4">Assigned Date</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredAssignments.map((assignment) => (
                    <tr
                      key={assignment.id}
                      className="border-t hover:bg-gray-50"
                    >
                      <td className="p-4">
                        <p className="font-medium text-gray-900">
                          {assignment.request.title}
                        </p>
                        <p className="text-xs text-gray-500">
                          Request #{assignment.request.id}
                        </p>
                      </td>

                      <td className="p-4">
                        <p className="font-medium text-gray-900">
                          {assignment.agent.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {assignment.agent.email}
                        </p>
                      </td>

                      <td className="p-4">
                        {assignment.request.skill}
                      </td>

                      <td className="p-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${assignment.request.priority === "HIGH"
                              ? "bg-red-100 text-red-700"
                              : assignment.request.priority === "MEDIUM"
                                ? "bg-yellow-100 text-yellow-700"
                                : "bg-green-100 text-green-700"
                            }`}
                        >
                          {assignment.request.priority}
                        </span>
                      </td>

                      <td className="p-4">
                        {assignment.effortHours} hours
                      </td>

                      <td className="p-4 text-gray-600">
                        {new Date(
                          assignment.createdAt
                        ).toLocaleDateString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>


       
{/* Unassigned Requests */}
<section className="overflow-hidden rounded-xl bg-white shadow">

  <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5">
    <div>
      <h2 className="text-xl font-semibold text-gray-900">
        Unassigned Requests
      </h2>
      <p className="mt-1 text-sm text-gray-500">
        Manage and manually assign unassigned requests.
      </p>
    </div>

    <span className="rounded-full bg-red-100 px-4 py-2 text-sm font-semibold text-red-700">
      {data.unassignedRequests.length} Unassigned
    </span>
  </div>

  {retryMessage && (
    <p className="border-b bg-blue-50 px-5 py-3 text-sm text-blue-700">
      {retryMessage}
    </p>
  )}

  {manualAssignMessage && (
    <p className="border-b bg-gray-50 px-5 py-3 text-sm text-gray-700">
      {manualAssignMessage}
    </p>
  )}

  {data.unassignedRequests.length === 0 ? (
    <p className="p-8 text-center text-green-700">
      All requests have been assigned successfully.
    </p>
  ) : (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">

        <thead className="bg-gray-50 text-gray-600">
          <tr>
            <th className="p-4">Request</th>
            <th className="p-4">Skill</th>
            <th className="p-4">Priority</th>
            <th className="p-4">Effort</th>
            <th className="p-4">Reason</th>
            <th className="p-4">Select Agent</th>
            <th className="p-4">Manual Assign</th>
            <th className="p-4">Retry</th>
          </tr>
        </thead>

        <tbody>
          {data.unassignedRequests.map((request) => (
            <tr key={request.id} className="border-t hover:bg-gray-50">

              <td className="p-4">
                <p className="font-medium text-gray-900">
                  {request.title}
                </p>
                <p className="text-xs text-gray-500">
                  Request #{request.id}
                </p>
              </td>

              <td className="p-4">{request.skill}</td>

              <td className="p-4">{request.priority}</td>

              <td className="p-4">
                {request.effortHours} hours
              </td>

              <td className="p-4">
                <span className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {request.unassignedReason || "Not specified"}
                </span>
              </td>

              <td className="p-4">
                <select
                  value={selectedAgents[request.id] ?? ""}
                  onChange={(e) => {
                    setSelectedAgents((prev) => ({
                      ...prev,
                      [request.id]: Number(e.target.value),
                    }));
                    setManualAssignMessage("");
                  }}
                  className="min-w-40 rounded-lg border px-3 py-2"
                  disabled={manualAssigningId === request.id}
                >
                  <option value="">Select Agent</option>

                  {data.agentWorkloads
                    .filter((agent) => agent.active)
                    .map((agent) => (
                      <option key={agent.id} value={agent.id}>
                        {agent.name} ({agent.availableHours} hrs)
                      </option>
                    ))}
                </select>
              </td>

              <td className="p-4">
                <button
                  onClick={() => handleManualAssignment(request.id)}
                  disabled={manualAssigningId === request.id}
                  className="whitespace-nowrap rounded-lg bg-green-600 px-4 py-2 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50"
                >
                  {manualAssigningId === request.id
                    ? "Assigning..."
                    : "Manual Assign"}
                </button>
              </td>

              <td className="p-4">
                <button
                  onClick={() => handleRetryAssignment(request.id)}
                  disabled={
                    retryingRequestId === request.id ||
                    manualAssigningId === request.id
                  }
                  className="whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {retryingRequestId === request.id
                    ? "Retrying..."
                    : "Retry Assignment"}
                </button>
              </td>

            </tr>
          ))}
        </tbody>

      </table>
    </div>
  )}
</section>


        {/* Agent workload */}
        <section className="rounded-xl bg-white p-5 shadow">
          <h2 className="mb-5 text-xl font-semibold text-gray-900">
            Agent Workload Summary
          </h2>

          {data.agentWorkloads.length === 0 ? (
            <p className="text-gray-500">No agents found.</p>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {data.agentWorkloads.map((agent) => {
                const percentage =
                  agent.capacityHours > 0
                    ? Math.min(
                      100,
                      (agent.assignedHours /
                        agent.capacityHours) *
                      100
                    )
                    : 0;

                return (
                  <div
                    key={agent.id}
                    className="rounded-lg border p-5"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-gray-900">
                        {agent.name}
                      </h3>

                      <span
                        className={`rounded-full px-2 py-1 text-xs ${agent.active
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-200 text-gray-600"
                          }`}
                      >
                        {agent.active ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="mt-4 space-y-2 text-sm">
                      <p>
                        Assigned:{" "}
                        <strong>{agent.assignedHours} hrs</strong>
                      </p>
                      <p>
                        Capacity:{" "}
                        <strong>{agent.capacityHours} hrs</strong>
                      </p>
                      <p>
                        Available:{" "}
                        <strong>{agent.availableHours} hrs</strong>
                      </p>
                      <p>
                        Total Assignments:{" "}
                        <strong>{agent.totalAssignments}</strong>
                      </p>
                    </div>

                    <div className="mt-4 h-3 overflow-hidden rounded-full bg-gray-200">
                      <div
                        className="h-full rounded-full bg-blue-600"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>

                    <p className="mt-2 text-right text-xs text-gray-500">
                      {percentage.toFixed(1)}% capacity used
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>

      </div>
    </main>
  );
}
