const { pool } = require('./pool');

/* ---------------------------- users ---------------------------- */

async function createUser({ email, passwordHash, name }) {
  const { rows } = await pool.query(
    'INSERT INTO users (email, password_hash, name) VALUES ($1,$2,$3) RETURNING id, email, name, created_at',
    [email.toLowerCase(), passwordHash, name || null]
  );
  return rows[0];
}

async function findUserByEmail(email) {
  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
  return rows[0] || null;
}

async function findUserById(id) {
  const { rows } = await pool.query('SELECT id, email, name, created_at FROM users WHERE id = $1', [id]);
  return rows[0] || null;
}

/* --------------------------- projects --------------------------- */

async function createProject(userId, p) {
  const { rows } = await pool.query(
    `INSERT INTO projects (user_id, name, goal, tech, design_style, output_type, mode, auto_fix, max_retries, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'idle') RETURNING *`,
    [userId, p.name, p.goal, p.tech, p.designStyle, p.outputType, p.mode, p.autoFix, p.maxRetries]
  );
  return rows[0];
}

async function listProjectsForUser(userId) {
  const { rows } = await pool.query(
    'SELECT id, name, goal, status, updated_at FROM projects WHERE user_id = $1 ORDER BY updated_at DESC',
    [userId]
  );
  return rows;
}

async function getProjectRaw(projectId) {
  const { rows } = await pool.query('SELECT * FROM projects WHERE id = $1', [projectId]);
  return rows[0] || null;
}

async function assertProjectOwnership(projectId, userId) {
  const project = await getProjectRaw(projectId);
  if (!project) {
    const err = new Error('Project not found.');
    err.status = 404;
    throw err;
  }
  if (project.user_id !== userId) {
    const err = new Error('Not authorized to access this project.');
    err.status = 403;
    throw err;
  }
  return project;
}

async function updateProjectStatus(projectId, status, extra) {
  extra = extra || {};
  const sets = ['status = $2', 'updated_at = now()'];
  const values = [projectId, status];
  let i = 3;
  if (extra.requirements !== undefined) { sets.push('requirements = $' + i); values.push(JSON.stringify(extra.requirements)); i++; }
  if (extra.review !== undefined) { sets.push('review = $' + i); values.push(JSON.stringify(extra.review)); i++; }
  if (extra.startedAt !== undefined) { sets.push('started_at = $' + i); values.push(extra.startedAt); i++; }
  if (extra.stopRequested !== undefined) { sets.push('stop_requested = $' + i); values.push(extra.stopRequested); i++; }
  const { rows } = await pool.query(`UPDATE projects SET ${sets.join(', ')} WHERE id = $1 RETURNING *`, values);
  return rows[0];
}

async function setStopRequested(projectId, value) {
  await pool.query('UPDATE projects SET stop_requested = $2, updated_at = now() WHERE id = $1', [projectId, value]);
}

/* ----------------------------- tasks ----------------------------- */

async function insertTasks(projectId, tasks) {
  const inserted = [];
  for (let i = 0; i < tasks.length; i++) {
    const t = tasks[i];
    const { rows } = await pool.query(
      `INSERT INTO tasks (project_id, order_index, title, description, agent_key, output_file, kind, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'pending') RETURNING *`,
      [projectId, i, t.title, t.description || '', t.agent, t.outputFile || null, t.kind]
    );
    inserted.push(rows[0]);
  }
  return inserted;
}

async function getTasksForProject(projectId) {
  const { rows } = await pool.query('SELECT * FROM tasks WHERE project_id = $1 ORDER BY order_index ASC', [projectId]);
  return rows;
}

async function getTask(taskId) {
  const { rows } = await pool.query('SELECT * FROM tasks WHERE id = $1', [taskId]);
  return rows[0] || null;
}

async function updateTask(taskId, fields) {
  const sets = [];
  const values = [taskId];
  let i = 2;
  for (const key of Object.keys(fields)) {
    sets.push(`${key} = $${i}`);
    values.push(fields[key]);
    i++;
  }
  if (!sets.length) return getTask(taskId);
  const { rows } = await pool.query(`UPDATE tasks SET ${sets.join(', ')} WHERE id = $1 RETURNING *`, values);
  return rows[0];
}

/* ---------------------------- agent runs ---------------------------- */

async function startAgentRun(projectId, taskId, agentKey, input) {
  const { rows } = await pool.query(
    `INSERT INTO agent_runs (task_id, project_id, agent_key, input, status) VALUES ($1,$2,$3,$4,'running') RETURNING *`,
    [taskId, projectId, agentKey, input]
  );
  return rows[0];
}

async function finishAgentRun(runId, status, output) {
  await pool.query(
    'UPDATE agent_runs SET status = $2, output = $3, ended_at = now() WHERE id = $1',
    [runId, status, output]
  );
}

/* ----------------------------- files ----------------------------- */

async function upsertFileVersion(projectId, filename, content) {
  const fileRes = await pool.query(
    `INSERT INTO files (project_id, filename) VALUES ($1,$2)
     ON CONFLICT (project_id, filename) DO UPDATE SET filename = EXCLUDED.filename RETURNING *`,
    [projectId, filename]
  );
  const file = fileRes.rows[0];
  const countRes = await pool.query('SELECT COUNT(*)::int AS n FROM file_versions WHERE file_id = $1', [file.id]);
  const versionNumber = countRes.rows[0].n + 1;
  const verRes = await pool.query(
    'INSERT INTO file_versions (file_id, content, version_number) VALUES ($1,$2,$3) RETURNING *',
    [file.id, content, versionNumber]
  );
  return { file, version: verRes.rows[0] };
}

async function getFilesForProject(projectId) {
  const { rows } = await pool.query('SELECT * FROM files WHERE project_id = $1 ORDER BY created_at ASC', [projectId]);
  return rows;
}

async function getLatestFileContent(projectId, filename) {
  const { rows } = await pool.query(
    `SELECT fv.content FROM file_versions fv
     JOIN files f ON f.id = fv.file_id
     WHERE f.project_id = $1 AND f.filename = $2
     ORDER BY fv.version_number DESC LIMIT 1`,
    [projectId, filename]
  );
  return rows[0] ? rows[0].content : null;
}

async function getAllLatestFiles(projectId) {
  const { rows } = await pool.query(
    `SELECT DISTINCT ON (f.filename) f.filename, fv.content, fv.version_number
     FROM files f JOIN file_versions fv ON fv.file_id = f.id
     WHERE f.project_id = $1
     ORDER BY f.filename, fv.version_number DESC`,
    [projectId]
  );
  const map = {};
  rows.forEach((r) => { map[r.filename] = r.content; });
  return map;
}

async function getFileVersions(projectId, filename) {
  const { rows } = await pool.query(
    `SELECT fv.* FROM file_versions fv JOIN files f ON f.id = fv.file_id
     WHERE f.project_id = $1 AND f.filename = $2 ORDER BY fv.version_number ASC`,
    [projectId, filename]
  );
  return rows;
}

/* ---------------------------- logs & tools ---------------------------- */

async function insertLog(projectId, kind, text) {
  const { rows } = await pool.query(
    'INSERT INTO execution_logs (project_id, kind, text) VALUES ($1,$2,$3) RETURNING *',
    [projectId, kind, text]
  );
  return rows[0];
}

async function getLogsForProject(projectId, limit) {
  const { rows } = await pool.query(
    'SELECT * FROM execution_logs WHERE project_id = $1 ORDER BY created_at DESC LIMIT $2',
    [projectId, limit || 500]
  );
  return rows;
}

async function insertToolCall(projectId, taskId, agentKey, toolName, input, output, status, durationMs, error) {
  await pool.query(
    `INSERT INTO tool_calls (project_id, task_id, agent_key, tool_name, input, output, status, execution_time_ms, error)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [projectId, taskId, agentKey, toolName, input ? String(input).slice(0, 4000) : null,
      output ? String(output).slice(0, 4000) : null, status, durationMs || null, error || null]
  );
}

async function insertError(projectId, taskId, message) {
  await pool.query('INSERT INTO errors (project_id, task_id, message) VALUES ($1,$2,$3)', [projectId, taskId, message]);
}

/* ---------------------------- memories ---------------------------- */

async function insertMemory(projectId, type, content) {
  await pool.query('INSERT INTO memories (project_id, type, content) VALUES ($1,$2,$3)', [projectId, type, content]);
}

async function getMemoriesForProject(projectId) {
  const { rows } = await pool.query('SELECT * FROM memories WHERE project_id = $1 ORDER BY created_at ASC', [projectId]);
  return rows;
}

/* ---------------------------- approvals ---------------------------- */

async function createApproval(projectId, taskId) {
  const { rows } = await pool.query(
    `INSERT INTO approvals (project_id, task_id, status) VALUES ($1,$2,'pending') RETURNING *`,
    [projectId, taskId]
  );
  return rows[0];
}

async function resolveApproval(approvalId, status) {
  const { rows } = await pool.query(
    'UPDATE approvals SET status = $2, resolved_at = now() WHERE id = $1 RETURNING *',
    [approvalId, status]
  );
  return rows[0];
}

async function getPendingApprovalForTask(taskId) {
  const { rows } = await pool.query(
    `SELECT * FROM approvals WHERE task_id = $1 AND status = 'pending' ORDER BY created_at DESC LIMIT 1`,
    [taskId]
  );
  return rows[0] || null;
}

module.exports = {
  createUser, findUserByEmail, findUserById,
  createProject, listProjectsForUser, getProjectRaw, assertProjectOwnership, updateProjectStatus, setStopRequested,
  insertTasks, getTasksForProject, getTask, updateTask,
  startAgentRun, finishAgentRun,
  upsertFileVersion, getFilesForProject, getLatestFileContent, getAllLatestFiles, getFileVersions,
  insertLog, getLogsForProject, insertToolCall, insertError,
  insertMemory, getMemoriesForProject,
  createApproval, resolveApproval, getPendingApprovalForTask,
};
