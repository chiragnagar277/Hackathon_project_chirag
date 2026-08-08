const { EventEmitter } = require('events');

// One emitter shared across the process, namespaced by project id.
// Kept in-memory: fine for a single-server deployment. A multi-instance
// deployment would swap this for a Redis pub/sub channel instead.
const bus = new EventEmitter();
bus.setMaxListeners(0);

function emitProjectEvent(projectId, event) {
  bus.emit('project:' + projectId, event);
}

function onProjectEvent(projectId, handler) {
  bus.on('project:' + projectId, handler);
  return () => bus.off('project:' + projectId, handler);
}

module.exports = { emitProjectEvent, onProjectEvent };
