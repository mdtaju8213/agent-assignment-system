
"use client";

import { useEffect, useState } from "react";

type Agent = {
  id: number;
  name: string;
  email: string;
  capacityHours: number;
  assignedHours: number;
  availableHours: number;
  active: boolean;
  skills: {
    id: number;
    name: string;
  }[];
};

const emptyForm = {
  name: "",
  email: "",
  capacityHours: "8",
  skills: "",
};

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadAgents() {
    try {
      setLoading(true);

      const response = await fetch("/api/agents");
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to fetch agents");
      }

      setAgents(result.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAgents();
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        capacityHours: Number(form.capacityHours),
        skills: form.skills
          .split(",")
          .map((skill) => skill.trim())
          .filter(Boolean),
      };

      const response = await fetch(
        editingId ? `/api/agents/${editingId}` : "/api/agents",
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        const errors = result.errors
          ? Object.values(result.errors).flat().join(", ")
          : "";

        throw new Error(errors || result.message || "Request failed");
      }

      setMessage(result.message);
      setForm(emptyForm);
      setEditingId(null);

      await loadAgents();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(agent: Agent) {
    setEditingId(agent.id);

    setForm({
      name: agent.name,
      email: agent.email,
      capacityHours: String(agent.capacityHours),
      skills: agent.skills.map((skill) => skill.name).join(", "),
    });

    setError("");
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDeactivate(id: number) {
    if (!window.confirm("Deactivate this agent?")) return;

    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/agents/${id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Deactivation failed");
      }

      setMessage(result.message);
      await loadAgents();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    }
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setMessage("");
  }

  const activeCount = agents.filter((agent) => agent.active).length;

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-7xl">

        <h1 className="text-3xl font-bold text-slate-900">
          Agent Management
        </h1>

        <p className="mt-2 text-slate-500">
          Manage agents, skills and available capacity.
        </p>

        {/* Statistics */}
        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Total Agents</p>
            <h2 className="mt-2 text-3xl font-bold">
              {agents.length}
            </h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Active Agents</p>
            <h2 className="mt-2 text-3xl font-bold text-green-600">
              {activeCount}
            </h2>
          </div>
        </div>

        {/* Agent Form */}
        <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold">
            {editingId ? "Edit Agent" : "Add New Agent"}
          </h2>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">

            <div>
              <label className="mb-2 block text-sm font-medium">
                Agent Name
              </label>

              <input
                required
                minLength={2}
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                placeholder="Enter agent name"
                className="w-full rounded-lg border p-3"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Email
              </label>

              <input
                type="email"
                required
                value={form.email}
                onChange={(e) =>
                  setForm({ ...form, email: e.target.value })
                }
                placeholder="agent@example.com"
                className="w-full rounded-lg border p-3"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Capacity (Hours)
                </label>

                <input
                  type="number"
                  min="0.1"
                  max="168"
                  step="0.5"
                  required
                  value={form.capacityHours}
                  onChange={(e) =>
                    setForm({ ...form, capacityHours: e.target.value })
                  }
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Skills (comma separated)
                </label>

                <input
                  required
                  value={form.skills}
                  onChange={(e) =>
                    setForm({ ...form, skills: e.target.value })
                  }
                  placeholder="React.js, Next.js, Node.js"
                  className="w-full rounded-lg border p-3"
                />
              </div>

            </div>

            {error && (
              <p className="text-sm text-red-600">{error}</p>
            )}

            {message && (
              <p className="text-sm text-green-600">{message}</p>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                disabled={saving}
                className="rounded-lg bg-blue-600 px-6 py-3 text-white disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Agent"
                    : "Add Agent"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="rounded-lg border px-6 py-3"
                >
                  Cancel
                </button>
              )}
            </div>

          </form>
        </section>

        {/* Agent List */}
        <section className="mt-8 overflow-hidden rounded-xl bg-white shadow-sm">

          <div className="border-b p-6">
            <h2 className="text-xl font-semibold">
              All Agents
            </h2>
          </div>

          {loading ? (
            <p className="p-6">Loading agents...</p>
          ) : agents.length === 0 ? (
            <p className="p-6">No agents found.</p>
          ) : (

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">

                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="p-4">Agent</th>
                    <th className="p-4">Skills</th>
                    <th className="p-4">Capacity</th>
                    <th className="p-4">Assigned</th>
                    <th className="p-4">Available</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {agents.map((agent) => (
                    <tr key={agent.id} className="border-t">

                      <td className="p-4">
                        <p className="font-semibold">{agent.name}</p>
                        <p className="text-xs text-slate-500">
                          {agent.email}
                        </p>
                      </td>

                      <td className="p-4">
                        {agent.skills.map((skill) => skill.name).join(", ")}
                      </td>

                      <td className="p-4">
                        {agent.capacityHours}h
                      </td>

                      <td className="p-4">
                        {agent.assignedHours}h
                      </td>

                      <td className="p-4 font-semibold text-green-600">
                        {agent.availableHours}h
                      </td>

                      <td className="p-4">
                        <span className={
                          agent.active
                            ? "rounded-full bg-green-100 px-3 py-1 text-green-700"
                            : "rounded-full bg-red-100 px-3 py-1 text-red-700"
                        }>
                          {agent.active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="space-x-2 p-4">

                        <button
                          disabled={!agent.active}
                          onClick={() => handleEdit(agent)}
                          className="rounded bg-blue-100 px-3 py-2 text-blue-700 disabled:opacity-40"
                        >
                          Edit
                        </button>

                        <button
                          disabled={!agent.active}
                          onClick={() => handleDeactivate(agent.id)}
                          className="rounded bg-red-100 px-3 py-2 text-red-700 disabled:opacity-40"
                        >
                          Deactivate
                        </button>

                      </td>

                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}

        </section>

      </div>
    </main>
  );
}
