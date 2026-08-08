const { EventEmitter } = require('events');
const repo = require('./repo');
const { callClaude } = require('./claudeClient');
const { emitProjectEvent } = require('./events');
const P = require('./prompts');

// Local bus just for approval resolution signalling between the
// approvals route (HTTP request) and the orchestrator loop (background task).
const approvalBus = new EventEmitter();
approvalBus.setMaxListeners(0);

function resolveApprovalWait(taskId, decision) {
  approvalBus.emit('resolved:' + taskId, decision);
}

function waitForApprovalDecision(taskId) {
  return new Promise((resolve) => {
    approvalBus.once('resolved:' + taskId, resolve);
  });
}

async function log(projectId, kind, text) {
  const row = await repo.insertLog(projectId, kind, text);
  emitProjectEvent(projectId, { type: 'log', log: row });
  return row;
}

async function pushTask(projectId, task) {
  emitProjectEvent(projectId, { type: 'task', task });
}

async function pushStatus(projectId, status, extra) {
  emitProjectEvent(projectId, { type: 'status', status, extra: extra || {} });
}

async function pushAgent(projectId, agentKey, action, tools) {
  emitProjectEvent(projectId, { type: 'agent', agentKey: agentKey || null, action: action || null, tools: tools || [] });
}

async function callAgent(projectId, taskId, agentKey, system, userText, opts, toolName) {
  const started = Date.now();
  const run = await repo.startAgentRun(projectId, taskId, agentKey, userText.slice(0, 4000));
  try {
    const result = await callClaude(system, userText, opts);
    await repo.finishAgentRun(run.id, 'completed', typeof result.value === 'string' ? result.value.slice(0, 4000) : JSON.stringify(result.value).slice(0, 4000));
    await repo.insertToolCall(projectId, taskId, agentKey, toolName || 'model-call', userText, result.raw, 'ok', result.durationMs || (Date.now() - started), null);
    return result.value;
  } catch (err) {
    await repo.finishAgentRun(run.id, 'failed', err.message);
    await repo.insertToolCall(projectId, taskId, agentKey, toolName || 'model-call', userText, null, 'error', Date.now() - started, err.message);
    throw err;
  }
}

async function generateFileContent(project, task, filename, existingFiles) {
  const otherFiles = Object.keys(existingFiles)
    .map((f) => '--- ' + f + ' ---\n' + existingFiles[f]).join('\n\n');
  let system;
  let userText;

  if (/refine|responsiv/i.test(task.title) && existingFiles['style.css']) {
    system = P.SYSTEM_REFINE_CSS;
    userText = 'Project goal: ' + project.goal + '\nCurrent CSS:\n' + existingFiles['style.css'] +
      '\n\nHTML it styles:\n' + (existingFiles['index.html'] || '(not yet generated)');
  } else {
    if (filename === 'index.html') system = P.SYSTEM_CODE_HTML;
    else if (filename === 'style.css') system = P.SYSTEM_CODE_CSS;
    else if (filename === 'script.js') system = P.SYSTEM_CODE_JS;
    else system = P.SYSTEM_CODE_HTML;

    userText = 'Project goal: ' + project.goal + '\nDesign style: ' + project.design_style + '\nOutput type: ' + project.output_type +
      '\nRequirements:\n- ' + (project.requirements || []).join('\n- ') +
      '\nCurrent task: ' + task.title + ' — ' + task.description +
      (otherFiles ? ('\n\nExisting project files for reference:\n' + otherFiles) : '');
  }
  return callAgent(project.id, task.id, task.agent_key, system, userText, {}, 'code-generation');
}

async function runTests(project, task, filename, existingFiles) {
  await pushAgent(project.id, 'testing', 'Validating ' + filename, ['file-analysis']);
  await log(project.id, 'info', 'Testing ' + filename + ' for issues');
  const context = 'Goal: ' + project.goal + '\nFile being tested: ' + filename + '\n\n' +
    Object.keys(existingFiles).map((f) => '--- ' + f + ' ---\n' + existingFiles[f]).join('\n\n');
  return callAgent(project.id, task.id, 'testing', P.SYSTEM_TEST, context, { json: true }, 'run-tests');
}

async function debugFix(project, task, filename, issues, existingFiles) {
  await pushAgent(project.id, 'debugger', 'Fixing issues in ' + filename, ['code-patch']);
  await log(project.id, 'warn', 'Debugging: ' + issues.join('; '));
  const context = 'Goal: ' + project.goal + '\nFile: ' + filename + '\nCurrent content:\n' + existingFiles[filename] +
    '\n\nIssues found:\n- ' + issues.join('\n- ') +
    '\n\nOther project files for context:\n' + Object.keys(existingFiles).filter((f) => f !== filename)
      .map((f) => '--- ' + f + ' ---\n' + existingFiles[f]).join('\n\n');
  return callAgent(project.id, task.id, 'debugger', P.SYSTEM_DEBUG, context, {}, 'debug-fix');
}

async function executeTask(project, task, existingFiles) {
  await pushAgent(project.id, task.agent_key, task.title, task.output_file ? ['file-generation'] : ['reasoning']);
  await log(project.id, 'info', task.title + ' — started');

  if (task.kind === 'file' && task.output_file) {
    const content = await generateFileContent(project, task, task.output_file, existingFiles);
    existingFiles[task.output_file] = content;
    await repo.upsertFileVersion(project.id, task.output_file, content);
    await repo.insertMemory(project.id, 'decision', task.title + ' → generated ' + task.output_file);
    await log(project.id, 'ok', 'Generated ' + task.output_file + ' (' + content.length + ' chars)');
    emitProjectEvent(project.id, { type: 'file', filename: task.output_file, content });

    let testResult = await runTests(project, task, task.output_file, existingFiles);
    let attempt = 0;
    while (!testResult.passed && project.auto_fix && attempt < project.max_retries) {
      attempt++;
      await repo.updateTask(task.id, { retry_count: attempt });
      await log(project.id, 'warn', 'Found ' + testResult.issues.length + ' issue(s): ' + testResult.issues.join('; '));
      const fixed = await debugFix(project, task, task.output_file, testResult.issues, existingFiles);
      existingFiles[task.output_file] = fixed;
      await repo.upsertFileVersion(project.id, task.output_file, fixed);
      emitProjectEvent(project.id, { type: 'file', filename: task.output_file, content: fixed });
      await log(project.id, 'info', 'Applied fix, retesting ' + task.output_file + ' (attempt ' + attempt + ')');
      testResult = await runTests(project, task, task.output_file, existingFiles);
    }

    if (testResult.passed) {
      await log(project.id, 'ok', task.output_file + ' passed validation');
      return { ok: true };
    }
    await log(project.id, 'err', task.output_file + ' still has issues after ' + attempt + ' fix attempt(s): ' + testResult.issues.join('; '));
    await repo.insertError(project.id, task.id, testResult.issues.join('; '));
    return { ok: false, error: testResult.issues.join('; ') };
  }

  const agentRole = { design: 'UI/UX & layout', coding: 'Writes & modifies code', testing: 'Validates generated output',
    review: 'Checks against requirements', optimization: 'Performance & quality', planner: 'Goal analysis & planning',
    finalizer: 'Packages the final result' }[task.agent_key] || 'General agent';
  const note = await callAgent(project.id, task.id, task.agent_key, P.SYSTEM_THINK,
    'Goal: ' + project.goal + '\nAgent role: ' + agentRole + '\nTask: ' + task.title + ' — ' + task.description, {}, 'reasoning');
  await repo.updateTask(task.id, { result: note });
  await repo.insertMemory(project.id, 'decision', task.title + ': ' + note.slice(0, 200));
  await log(project.id, 'ok', note);
  return { ok: true };
}

async function runAutonomousLoop(projectId) {
  let project = await repo.getProjectRaw(projectId);
  if (!project) return;

  await repo.updateProjectStatus(projectId, 'planning', { startedAt: new Date() });
  await pushStatus(projectId, 'planning');
  await pushAgent(projectId, 'planner', 'Analyzing the goal and drafting a build plan', ['requirement-analysis']);
  await log(projectId, 'info', 'Goal received: "' + project.goal + '"');
  await log(projectId, 'info', 'Analyzing goal and generating execution plan');

  let plan;
  try {
    plan = await callAgent(projectId, null, 'planner', P.SYSTEM_PLANNER,
      'User goal: ' + project.goal + '\nPreferred technology: ' + project.tech +
      '\nDesign style: ' + project.design_style + '\nOutput type: ' + project.output_type,
      { json: true }, 'planning');
  } catch (err) {
    await log(projectId, 'err', 'Planning failed: ' + err.message);
    await repo.updateProjectStatus(projectId, 'failed');
    await pushStatus(projectId, 'failed');
    return;
  }

  const requirements = plan.requirements || [];
  for (const r of requirements) await repo.insertMemory(projectId, 'requirement', r);
  await repo.updateProjectStatus(projectId, 'running', { requirements });
  await pushStatus(projectId, 'running', { requirements });

  const taskInputs = (plan.tasks || []).map((t) => ({
    title: t.title, description: t.description, agent: t.agent || 'creator',
    outputFile: t.outputFile || null, kind: t.kind || (t.outputFile ? 'file' : 'thinking'),
  }));
  const tasks = await repo.insertTasks(projectId, taskInputs);
  await log(projectId, 'ok', 'Plan generated: ' + tasks.length + ' tasks, ' + requirements.length + ' requirements');
  for (const t of tasks) await pushTask(projectId, t);

  const existingFiles = {};
  project.requirements = requirements;

  for (const task of tasks) {
    const fresh = await repo.getProjectRaw(projectId);
    if (fresh.stop_requested) {
      await repo.updateTask(task.id, { status: 'waiting' });
      await pushTask(projectId, await repo.getTask(task.id));
      continue;
    }

    if (project.mode !== 'auto') {
      await repo.updateTask(task.id, { status: 'needs-approval' });
      await pushTask(projectId, await repo.getTask(task.id));
      const approval = await repo.createApproval(projectId, task.id);
      emitProjectEvent(projectId, { type: 'approval-needed', task: await repo.getTask(task.id), approvalId: approval.id });
      const decision = await waitForApprovalDecision(task.id);
      await repo.resolveApproval(approval.id, decision === 'approve' ? 'approved' : decision === 'skip' ? 'skipped' : 'stopped');
      if (decision === 'skip') {
        await repo.updateTask(task.id, { status: 'completed', result: '(skipped by user)' });
        await pushTask(projectId, await repo.getTask(task.id));
        continue;
      }
      if (decision === 'stop') {
        await repo.setStopRequested(projectId, true);
        await repo.updateTask(task.id, { status: 'waiting' });
        await pushTask(projectId, await repo.getTask(task.id));
        continue;
      }
    }

    await repo.updateTask(task.id, { status: 'running', started_at: new Date() });
    await pushTask(projectId, await repo.getTask(task.id));

    try {
      const result = await executeTask(project, task, existingFiles);
      await repo.updateTask(task.id, {
        status: result.ok ? 'completed' : 'failed',
        error: result.ok ? null : result.error,
        ended_at: new Date(),
      });
    } catch (err) {
      await repo.updateTask(task.id, { status: 'failed', error: err.message, ended_at: new Date() });
      await log(projectId, 'err', 'Error in "' + task.title + '": ' + err.message);
      await repo.insertError(projectId, task.id, err.message);
    }
    await pushTask(projectId, await repo.getTask(task.id));
  }

  await repo.updateProjectStatus(projectId, 'reviewing');
  await pushStatus(projectId, 'reviewing');
  await pushAgent(projectId, 'review', 'Comparing final output against the original goal', ['requirement-check']);
  await log(projectId, 'info', 'Running final quality review');

  try {
    const filesSummary = Object.keys(existingFiles).map((f) => '--- ' + f + ' ---\n' + existingFiles[f]).join('\n\n');
    const review = await callAgent(projectId, null, 'review', P.SYSTEM_REVIEW,
      'Original goal: ' + project.goal + '\nRequirements:\n- ' + requirements.join('\n- ') +
      '\n\nDelivered files:\n' + (filesSummary || '(none generated)'), { json: true }, 'final-review');
    const finalStatus = review.meetsRequirements ? 'completed' : 'needs-attention';
    await repo.updateProjectStatus(projectId, finalStatus, { review });
    await pushStatus(projectId, finalStatus, { review });
    await log(projectId, review.meetsRequirements ? 'ok' : 'warn',
      review.meetsRequirements ? 'Final review passed — project complete' : 'Final review found gaps: ' + (review.missing || []).join('; '));
  } catch (err) {
    await repo.updateProjectStatus(projectId, 'needs-attention');
    await pushStatus(projectId, 'needs-attention');
    await log(projectId, 'err', 'Final review could not be completed: ' + err.message);
  }

  await pushAgent(projectId, null, null, []);
}

module.exports = { runAutonomousLoop, resolveApprovalWait };
