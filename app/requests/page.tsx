
"use client";

import { useEffect, useState } from "react";

type RequestItem = {
  id: number;
  title: string;
  description: string | null;
  skill: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  effortHours: number;
  status: "ASSIGNED" | "UNASSIGNED";
  unassignedReason: string | null;
  assignedAgent: {
    id: number;
    name: string;
  } | null;
};

type FormData = {
  title: string;
  description: string;
  skill: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  effortHours: string;
};

const initialForm: FormData = {
  title: "",
  description: "",
  skill: "",
  priority: "MEDIUM",
  effortHours: "4",
};

export default function RequestsPage() {
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [form, setForm] = useState<FormData>(initialForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadRequests() {
    try {
      setLoading(true);
      const response = await fetch("/api/requests");
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load requests");
      }

      setRequests(result.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRequests();
  }, []);

  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setMessage("");
    setSaving(true);

    try {
      const payload = {
        ...form,
        effortHours: Number(form.effortHours),
      };

      const response = await fetch(
        editingId ? `/api/requests/${editingId}` : "/api/requests",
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
        const validationMessages = result.errors
          ? Object.values(result.errors).flat().join(", ")
          : "";

        throw new Error(
          validationMessages || result.message || "Request failed"
        );
      }

      setMessage(result.message);
      setForm(initialForm);
      setEditingId(null);

      await loadRequests();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(request: RequestItem) {
    setEditingId(request.id);

    setForm({
      title: request.title,
      description: request.description || "",
      skill: request.skill,
      priority: request.priority,
      effortHours: String(request.effortHours),
    });

    setMessage("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id: number) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this request?"
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/requests/${id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Delete failed");
      }

      setMessage(result.message);
      await loadRequests();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Delete failed"
      );
    }
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(initialForm);
    setError("");
    setMessage("");
  }

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-7xl">

        <h1 className="text-3xl font-bold text-slate-900">
          Request Management
        </h1>

        <p className="mt-2 text-slate-500">
          Create and manage your task requests.
        </p>

        {/* Request Form */}
        <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">

          <h2 className="text-xl font-semibold">
            {editingId ? "Edit Request" : "Add New Request"}
          </h2>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">

            <div>
              <label className="mb-2 block text-sm font-medium">
                Request Title
              </label>

              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                required
                minLength={3}
                maxLength={100}
                placeholder="Enter request title"
                className="w-full rounded-lg border p-3 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Description
              </label>

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                maxLength={500}
                placeholder="Describe the task"
                className="w-full rounded-lg border p-3 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-3">

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Required Skill
                </label>

                <input
                  name="skill"
                  value={form.skill}
                  onChange={handleChange}
                  required
                  minLength={2}
                  placeholder="e.g. React.js"
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Priority
                </label>

                <select
                  name="priority"
                  value={form.priority}
                  onChange={handleChange}
                  className="w-full rounded-lg border p-3"
                >
                  <option value="HIGH">High</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="LOW">Low</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Effort (Hours)
                </label>

                <input
                  type="number"
                  name="effortHours"
                  value={form.effortHours}
                  onChange={handleChange}
                  min="0.1"
                  max="100"
                  step="0.5"
                  required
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
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-6 py-3 text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Request"
                    : "Create Request"}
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

        {/* Request List */}
        <section className="mt-8 overflow-hidden rounded-xl bg-white shadow-sm">

          <div className="border-b p-6">
            <h2 className="text-xl font-semibold">
              All Requests ({requests.length})
            </h2>
          </div>

          {loading ? (
            <p className="p-6">Loading requests...</p>
          ) : requests.length === 0 ? (
            <p className="p-6 text-slate-500">
              No requests found. Create your first request.
            </p>
          ) : (

            <div className="overflow-x-auto">

              <table className="w-full text-left text-sm">

                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="p-4">Title</th>
                    <th className="p-4">Skill</th>
                    <th className="p-4">Priority</th>
                    <th className="p-4">Effort</th>
                    <th className="p-4">Assignment</th>
                    <th className="p-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {requests.map((request) => (

                    <tr key={request.id} className="border-t">

                      <td className="p-4 font-medium">
                        {request.title}
                      </td>

                      <td className="p-4">{request.skill}</td>

                      <td className="p-4">{request.priority}</td>

                      <td className="p-4">
                        {request.effortHours} hours
                      </td>

                      <td className="p-4">
                        {request.assignedAgent?.name || "Unassigned"}
                      </td>

                      <td className="space-x-2 p-4">

                        <button
                          type="button"
                          disabled={request.status === "ASSIGNED"}
                          onClick={() => handleEdit(request)}
                          className="rounded bg-blue-100 px-3 py-2 text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          disabled={request.status === "ASSIGNED"}
                          onClick={() => handleDelete(request.id)}
                          className="rounded bg-red-100 px-3 py-2 text-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Delete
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
