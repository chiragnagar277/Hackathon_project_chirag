export type ToolContext = { projectId?: string; taskId?: string };
export type ApplicationTool = { name: string; description: string; inputSchema: Record<string, string>; execute: (input: Record<string, unknown>, context: ToolContext) => Promise<unknown> };

export const applicationTools: ApplicationTool[] = [
  { name: 'project', description: 'Read the current project goal and status.', inputSchema: { projectId: 'string' }, execute: async (_, context) => ({ projectId: context.projectId }) },
  { name: 'task', description: 'Read or update an application task.', inputSchema: { taskId: 'string', action: 'string' }, execute: async (_, context) => ({ taskId: context.taskId }) },
  { name: 'workspace', description: 'Read project workspace metadata and generated results.', inputSchema: { projectId: 'string' }, execute: async (_, context) => ({ projectId: context.projectId }) },
];
