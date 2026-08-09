export type TaskStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
export type ProjectStatus = 'DRAFT' | 'PLANNING' | 'RUNNING' | 'REVIEWING' | 'COMPLETED' | 'FAILED';
export type AgentRole = 'PLANNER' | 'EXECUTOR' | 'REVIEWER' | 'DEVELOPER' | 'RESEARCH' | 'CONTENT';

export type ProjectTask = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  assignedAgent?: string;
  result?: string;
  error?: string;
};
export type Project = { id: string; name: string; description: string; status: ProjectStatus; progress: number; tasks: ProjectTask[]; createdAt: string; updatedAt: string; executionId?: string; };
export type Agent = { id: string; name: string; description: string; role: AgentRole; status: 'IDLE' | 'RUNNING' | 'FAILED'; model: string; instructions: string; temperature: number; tools: string[]; maxSteps: number; autoRun: boolean; createdAt: string; lastExecution?: string; executionCount: number; successfulRuns: number; failedRuns: number; };
export type AgentExecution = { id: string; agentId: string; projectId?: string; status: 'RUNNING' | 'COMPLETED' | 'FAILED'; input: string; output?: string; startedAt: string; finishedAt?: string; error?: string; };
export type AgentLog = { id: string; executionId?: string; projectId?: string; agentId?: string; event: string; message: string; level: 'INFO' | 'SUCCESS' | 'ERROR' | 'WARN'; createdAt: string; };

const globalStore = globalThis as typeof globalThis & { __devilGudduStore?: { projects: Project[]; agents: Agent[]; executions: AgentExecution[]; logs: AgentLog[]; running: Set<string> } };
const defaults: { name: string; description: string; role: AgentRole; instructions: string }[] = [
  { name: 'Project Planner', description: 'Breaks project goals into executable tasks.', role: 'PLANNER', instructions: 'Analyze the project goal and return a JSON object with a tasks array. Each task must have title and description.' },
  { name: 'Project Executor', description: 'Executes project tasks sequentially and records results.', role: 'EXECUTOR', instructions: 'Execute the assigned application task and return a concise result.' },
  { name: 'Project Reviewer', description: 'Evaluates completed work against the original goal.', role: 'REVIEWER', instructions: 'Review the execution result against the project goal and return JSON with passed boolean, feedback string.' },
  { name: 'Developer Agent', description: 'Handles implementation and technical changes.', role: 'DEVELOPER', instructions: 'Provide a concrete implementation result for the assigned task.' },
  { name: 'Research Agent', description: 'Gathers relevant project information and constraints.', role: 'RESEARCH', instructions: 'Research the assigned project context and return concise actionable findings.' },
  { name: 'Content Agent', description: 'Creates and refines project content.', role: 'CONTENT', instructions: 'Create useful, specific content for the assigned task.' },
];
function makeAgent(item: typeof defaults[number]): Agent { return { ...item, id: crypto.randomUUID(), model: process.env.OLLAMA_MODEL || 'llama3.2', temperature: 0.2, tools: ['project', 'task', 'workspace'], maxSteps: 8, autoRun: true, createdAt: new Date().toISOString(), executionCount: 0, successfulRuns: 0, failedRuns: 0, status: 'IDLE' }; }
export function getStore() { if (!globalStore.__devilGudduStore) globalStore.__devilGudduStore = { projects: [], agents: defaults.map(makeAgent), executions: [], logs: [], running: new Set() }; return globalStore.__devilGudduStore; }
export function now() { return new Date().toISOString(); }
export function addLog(input: Omit<AgentLog, 'id' | 'createdAt'>) { const log = { ...input, id: crypto.randomUUID(), createdAt: now() }; getStore().logs.push(log); return log; }
export function findAgent(role: AgentRole) { return getStore().agents.find((agent) => agent.role === role); }
