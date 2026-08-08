import { useEffect, useRef, useCallback } from 'react';

export function useSSE(projectId: string | null, onEvent: (event: string, data: any) => void) {
  const eventSourceRef = useRef<EventSource | null>(null);

  const connect = useCallback(() => {
    if (!projectId) return;
    const es = new EventSource(`/api/stream/${projectId}`);
    eventSourceRef.current = es;

    es.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        onEvent(parsed.type || 'message', parsed);
      } catch {
        onEvent('message', event.data);
      }
    };

    es.onerror = () => {
      es.close();
      setTimeout(connect, 3000);
    };
  }, [projectId, onEvent]);

  useEffect(() => {
    connect();
    return () => { eventSourceRef.current?.close(); };
  }, [connect]);
}