"use client";
import { FormEvent, useEffect, useState } from "react";
import {
  Bot,
  CheckCircle2,
  Cpu,
  Plus,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { AppShell } from "../../components/layout/AppShell";

type Agent = {
  id: string;
  name: string;
  description: string;
  role: string;
  status: string;
  model: string;
  instructions: string;
  temperature: number;
  tools: string[];
  maxSteps: number;
  autoRun: boolean;
  executionCount: number;
  successfulRuns: number;
  failedRuns: number;
};
const roles = [
  "PLANNER",
  "EXECUTOR",
  "REVIEWER",
  "DEVELOPER",
  "RESEARCH",
  "CONTENT",
];

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState<Agent | null>(null);
  const [message, setMessage] = useState("");
  const [input, setInput] = useState("");
  const [connection, setConnection] = useState<{
    ready?: boolean;
    error?: string;
  } | null>(null);
  const [testing, setTesting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    role: "DEVELOPER",
    description: "",
    instructions: "",
    model: "llama3.2",
    temperature: 0.2,
    maxSteps: 8,
    autoRun: true,
  });
  const load = () =>
    fetch("/api/agents")
      .then((response) => response.json())
      .then(setAgents);
  useEffect(() => {
    void load();
  }, []);
  async function testConnection() {
    setTesting(true);
    try {
      const response = await fetch("/api/ai/connection");
      const data = await response.json();
      setConnection(data);
    } catch {
      setConnection({
        error: "Ollama is not running. Start Ollama and try again.",
      });
    } finally {
      setTesting(false);
    }
  }
  async function createAgent(event: FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/agents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await response.json();
    if (!response.ok) return setMessage(data.error);
    setAgents((current) => [...current, data]);
    setCreateOpen(false);
  }
  async function runAgent() {
    if (!selected || !input.trim()) return;
    setMessage("Running agent...");
    const response = await fetch(`/api/agents/${selected.id}/run`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ input }),
    });
    const data = await response.json();
    setMessage(response.ok ? data.output : data.error);
    load();
  }
  return (
    <AppShell breadcrumb="AI Agents">
      <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-10 lg:py-9">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="eyebrow mb-3 flex items-center gap-2">
              <Bot className="h-3.5 w-3.5 text-cyan-300" /> Autonomous system
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              AI Agents
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Configure the specialists that plan, execute, review, and improve
              your projects.
            </p>
          </div>
          <button
            className="btn-primary inline-flex items-center gap-2"
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="h-4 w-4" /> Create agent
          </button>
        </div>
        <section className="card mb-8 flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="eyebrow mb-2">AI Provider</div>
            <div className="flex items-center gap-3 text-sm text-white">
              <span className={`h-2 w-2 rounded-full ${connection?.ready ? "bg-emerald-300" : "bg-slate-500"}`} />
              LOCAL / OLLAMA
            </div>
            <div className="mt-2 text-xs text-slate-500">Model: <span className="text-slate-300">llama3.2</span></div>
            {connection?.ready ? <div className="mt-2 flex items-center gap-2 text-xs text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5" /> Ollama connected · Model available · AI service ready</div> : connection?.error ? <div className="mt-2 text-xs text-rose-300">{connection.error}</div> : <div className="mt-2 text-xs text-slate-500">Connection not tested</div>}
          </div>
          <button className="btn-secondary inline-flex items-center gap-2" onClick={testConnection} disabled={testing}>
            {testing ? <RefreshCw className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            {testing ? "Testing..." : "Test AI Connection"}
          </button>
        </section>
        <div className="mb-8 grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[
            ["Total agents", agents.length],
            [
              "Active agents",
              agents.filter((agent) => agent.status === "RUNNING").length,
            ],
            [
              "Executions",
              agents.reduce((sum, agent) => sum + agent.executionCount, 0),
            ],
            [
              "Successful runs",
              agents.reduce((sum, agent) => sum + agent.successfulRuns, 0),
            ],
          ].map(([label, value]) => (
            <div
              className="card bg-gradient-to-br from-indigo-500/10 to-transparent p-5"
              key={String(label)}
            >
              <div className="text-2xl font-semibold text-white">{value}</div>
              <div className="mt-1 text-xs text-slate-500">{label}</div>
            </div>
          ))}
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {agents.map((agent) => (
            <Link
              href={`/agents/${agent.id}`}
              key={agent.id}
              className="card group text-left transition hover:-translate-y-0.5 hover:border-cyan-400/25 hover:bg-[#151d2b]"
            >
              <div className="mb-5 flex items-start justify-between">
                <div className="rounded-xl bg-indigo-400/10 p-3 text-indigo-300">
                  <Cpu className="h-5 w-5" />
                </div>
                <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  {agent.status}
                </span>
              </div>
              <h2 className="font-semibold text-white">{agent.name}</h2>
              <p className="mt-2 min-h-10 text-sm leading-5 text-slate-500">
                {agent.description}
              </p>
              <div className="mt-5 border-t border-white/[.06] pt-4 text-xs text-slate-500">
                {agent.role} · {agent.model}
              </div>
            </Link>
          ))}
        </div>
        {message && (
          <div className="mt-5 whitespace-pre-wrap rounded-xl border border-cyan-400/20 bg-cyan-400/10 p-3 text-sm text-cyan-100">
            {message}
          </div>
        )}
        {createOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <form
              onSubmit={createAgent}
              className="card max-h-[90vh] w-full max-w-2xl overflow-y-auto bg-[#0d141f] p-6"
            >
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <div className="eyebrow mb-2">Agent configuration</div>
                  <h2 className="text-xl font-semibold text-white">
                    Create agent
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setCreateOpen(false)}
                >
                  <X className="h-5 w-5 text-slate-500" />
                </button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm text-slate-400">
                  Agent name
                  <input
                    required
                    value={form.name}
                    onChange={(event) =>
                      setForm({ ...form, name: event.target.value })
                    }
                    className="mt-2 w-full rounded-xl border border-white/[.08] bg-[#080b12] p-3 text-white"
                  />
                </label>
                <label className="text-sm text-slate-400">
                  Role
                  <select
                    value={form.role}
                    onChange={(event) =>
                      setForm({ ...form, role: event.target.value })
                    }
                    className="mt-2 w-full rounded-xl border border-white/[.08] bg-[#080b12] p-3 text-white"
                  >
                    {roles.map((role) => (
                      <option key={role}>{role}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="mt-4 block text-sm text-slate-400">
                Description
                <textarea
                  required
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  className="mt-2 min-h-20 w-full rounded-xl border border-white/[.08] bg-[#080b12] p-3 text-white"
                />
              </label>
              <label className="mt-4 block text-sm text-slate-400">
                System instructions
                <textarea
                  required
                  value={form.instructions}
                  onChange={(event) =>
                    setForm({ ...form, instructions: event.target.value })
                  }
                  className="mt-2 min-h-28 w-full rounded-xl border border-white/[.08] bg-[#080b12] p-3 text-white"
                />
              </label>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <label className="text-sm text-slate-400">
                  Model
                  <input
                    value={form.model}
                    onChange={(event) =>
                      setForm({ ...form, model: event.target.value })
                    }
                    className="mt-2 w-full rounded-xl border border-white/[.08] bg-[#080b12] p-3 text-white"
                  />
                </label>
                <label className="text-sm text-slate-400">
                  Temperature
                  <input
                    type="number"
                    min="0"
                    max="1"
                    step=".1"
                    value={form.temperature}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        temperature: Number(event.target.value),
                      })
                    }
                    className="mt-2 w-full rounded-xl border border-white/[.08] bg-[#080b12] p-3 text-white"
                  />
                </label>
                <label className="text-sm text-slate-400">
                  Max steps
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={form.maxSteps}
                    onChange={(event) =>
                      setForm({ ...form, maxSteps: Number(event.target.value) })
                    }
                    className="mt-2 w-full rounded-xl border border-white/[.08] bg-[#080b12] p-3 text-white"
                  />
                </label>
              </div>
              <label className="mt-4 flex items-center gap-3 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={form.autoRun}
                  onChange={(event) =>
                    setForm({ ...form, autoRun: event.target.checked })
                  }
                />{" "}
                Allow autonomous project execution
              </label>
              <button className="btn-primary mt-6 w-full" type="submit">
                Save agent
              </button>
            </form>
          </div>
        )}
        {selected && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
            <div className="card max-h-[90vh] w-full max-w-2xl overflow-y-auto bg-[#0d141f] p-6">
              <div className="mb-6 flex items-start justify-between">
                <div>
                  <div className="eyebrow mb-2">Agent detail</div>
                  <h2 className="text-2xl font-semibold text-white">
                    {selected.name}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {selected.role} · {selected.model}
                  </p>
                </div>
                <button aria-label="Close" onClick={() => setSelected(null)}>
                  <X className="h-5 w-5 text-slate-500" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[
                  ["Executions", selected.executionCount],
                  ["Successful", selected.successfulRuns],
                  ["Failed", selected.failedRuns],
                ].map(([label, value]) => (
                  <div
                    className="rounded-xl border border-white/[.06] bg-white/[.03] p-3"
                    key={String(label)}
                  >
                    <div className="text-lg font-semibold text-white">
                      {value}
                    </div>
                    <div className="text-xs text-slate-500">{label}</div>
                  </div>
                ))}
              </div>
              <div className="mt-5 rounded-xl border border-white/[.06] bg-white/[.02] p-4">
                <div className="eyebrow mb-2">System instructions</div>
                <p className="whitespace-pre-wrap text-sm leading-6 text-slate-300">
                  {selected.instructions}
                </p>
              </div>
              <label className="mt-5 block text-sm text-slate-400">
                Run this agent
                <input
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="Describe the task or context..."
                  className="mt-2 w-full rounded-xl border border-white/[.08] bg-[#080b12] p-3 text-white"
                />
              </label>
              <button
                onClick={runAgent}
                className="btn-primary mt-4 inline-flex items-center gap-2"
              >
                <Sparkles className="h-4 w-4" /> Run agent
              </button>
            </div>
          </div>
        )}
      </main>
    </AppShell>
  );
}
