
"use client";

import { useEffect, useState } from "react";
import type { DashboardData } from "@/src/types";

export default function Home() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [assignmentResult, setAssignmentResult] = useState<any>(null);

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const response = await fetch("/api/dashboard");

        if (!response.ok) {
          throw new Error("Failed to fetch dashboard");
        }

        const result = await response.json();

        if (!result.success) {
          throw new Error(result.message);
        }

        setData(result.data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong"
        );
      } finally {
        setLoading(false);
      }
    }

    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Loading Dashboard...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-10 text-center text-red-600">
        {error || "Dashboard data not available"}
      </div>
    );
  }

  const handleRunAssignment = async () => {
    try {
      setAssigning(true);
      setAssignmentResult(null);

      const response = await fetch("/api/assignments/run", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Assignment failed");
      }

      setAssignmentResult(data);

      // Refresh dashboard data
      const dashboardResponse = await fetch("/api/dashboard");
const dashboardResult = await dashboardResponse.json();

if (dashboardResponse.ok && dashboardResult.success) {
  setData(dashboardResult.data);
}
    } catch (error) {
      console.error(error);
      alert("Assignment process failed");
    } finally {
      setAssigning(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-7xl">

        <h1 className="text-3xl font-bold text-slate-900">
          Agent Assignment Dashboard
        </h1>

        <button
          onClick={handleRunAssignment}
          disabled={assigning}
          className="rounded-lg bg-blue-600 px-5 py-3 text-white
          hover:bg-blue-700 disabled:opacity-50"
        >
          {assigning ? "Assigning..." : "Run Assignment"}
        </button>

        {assignmentResult && (
  <div className="mt-6 rounded-lg border p-5">
    <h2 className="mb-4 text-xl font-bold">
      Assignment Results
    </h2>

    <p>
      Total Processed: {assignmentResult.totalProcessed}
    </p>

    <p>
      Assigned: {assignmentResult.assignedCount}
    </p>

    <p>
      Unassigned: {assignmentResult.unassignedCount}
    </p>

    <div className="mt-4">
      {assignmentResult.decisions.map((item: any) => (
        <div key={item.requestId} className="border-t py-2">
          Request #{item.requestId} — {item.status}
          {item.reason && (
            <span className="ml-2 text-red-600">
              ({item.reason})
            </span>
          )}
        </div>
      ))}
    </div>
  </div>
)}

        <p className="mt-2 text-slate-500">
          Monitor requests and agent assignments.
        </p>

        {/* Dashboard Cards */}
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

          <DashboardCard
            title="Total Requests"
            value={data.totalRequests}
          />

          <DashboardCard
            title="Assigned"
            value={data.assignedRequests}
            color="text-green-600"
          />

          <DashboardCard
            title="Unassigned"
            value={data.unassignedRequests}
            color="text-orange-500"
          />

          <DashboardCard
            title="Active Agents"
            value={data.totalAgents}
            color="text-blue-600"
          />

        </div>

        {/* Recent Requests */}
        <div className="mt-10 overflow-hidden rounded-xl bg-white shadow-sm">

          <div className="border-b p-5">
            <h2 className="text-xl font-semibold">
              Recent Requests
            </h2>
          </div>

          <div className="overflow-x-auto">

            <table className="w-full text-left">

              <thead className="bg-slate-50 text-sm text-slate-500">
                <tr>
                  <th className="p-4">Request</th>
                  <th className="p-4">Skill</th>
                  <th className="p-4">Priority</th>
                  <th className="p-4">Effort</th>
                  <th className="p-4">Agent</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>

              <tbody>
                {data.recentRequests.map((request) => (

                  <tr key={request.id} className="border-t text-sm">

                    <td className="p-4 font-medium">
                      {request.title}
                    </td>

                    <td className="p-4">
                      {request.skill}
                    </td>

                    <td className="p-4">
                      {request.priority}
                    </td>

                    <td className="p-4">
                      {request.effortHours} hours
                    </td>

                    <td className="p-4">
                      {request.assignedAgent?.name ?? "Not assigned"}
                    </td>

                    <td className="p-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${request.status === "ASSIGNED"
                            ? "bg-green-100 text-green-700"
                            : "bg-orange-100 text-orange-700"
                          }`}
                      >
                        {request.status}
                      </span>
                    </td>

                  </tr>

                ))}

                {data.recentRequests.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-slate-500">
                      No requests found.
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>
        </div>

      </div>
    </main>
  );
}

function DashboardCard({
  title,
  value,
  color = "text-slate-900",
}: {
  title: string;
  value: number;
  color?: string;
}) {
  return (
    <div className="rounded-xl bg-white p-6 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>

      <h2 className={`mt-3 text-3xl font-bold ${color}`}>
        {value}
      </h2>
    </div>
  );
}
