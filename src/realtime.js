import { useEffect, useRef } from 'react';
import { API_BASE, getToken } from './api';

let ws = null;
let pingTimer = null;
let reconnectTimer = null;
let reconnectAttempts = 0;
let manuallyClosed = false;
let connectedToken = null;

function getWsUrl() {
  const base = (API_BASE || window.location.origin).replace(/\/+$/, '');
  const wsBase = base.replace(/^https:/i, 'wss:').replace(/^http:/i, 'ws:');
  return `${wsBase}/realtime/ws`;
}

export function isRealtimeConnected() {
  return Boolean(ws && ws.readyState === WebSocket.OPEN);
}

export function disconnectRealtime() {
  manuallyClosed = true;
  connectedToken = null;
  if (pingTimer) {
    clearInterval(pingTimer);
    pingTimer = null;
  }
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (ws) {
    try {
      ws.close();
    } catch (_) {}
    ws = null;
  }
}

export function connectRealtime() {
  const token = getToken();
  if (!token) {
    disconnectRealtime();
    return;
  }
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) && connectedToken === token) {
    return;
  }

  disconnectRealtime();
  manuallyClosed = false;
  connectedToken = token;

  try {
    ws = new WebSocket(getWsUrl());
  } catch (err) {
    console.warn('[Realtime WS] Unable to open socket:', err);
    return;
  }

  ws.onopen = () => {
    reconnectAttempts = 0;
    try {
      ws.send(JSON.stringify({ type: 'auth', token }));
    } catch (_) {}
    if (pingTimer) clearInterval(pingTimer);
    pingTimer = setInterval(() => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(JSON.stringify({ type: 'ping' }));
        } catch (_) {}
      }
    }, 25000);
  };

  ws.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data);
      if (msg && msg.type && msg.type !== 'pong') {
        window.dispatchEvent(new CustomEvent('eduflow:realtime', { detail: msg }));
      }
    } catch (_) {}
  };

  ws.onclose = () => {
    if (pingTimer) {
      clearInterval(pingTimer);
      pingTimer = null;
    }
    ws = null;
    if (!manuallyClosed && getToken()) {
      const delay = Math.min(30000, 1500 * Math.pow(2, reconnectAttempts));
      reconnectAttempts += 1;
      reconnectTimer = setTimeout(() => {
        connectRealtime();
      }, delay);
    }
  };

  ws.onerror = () => {
    // onclose handles reconnect
  };
}

/**
 * Automatically calls `onRefresh` when a matching WebSocket DATA_UPDATED / NEW_NOTIFICATION
 * event arrives or when the browser tab becomes visible again (throttled).
 */
export function useRealtimeRefresh(resources = [], onRefresh) {
  const cbRef = useRef(onRefresh);
  useEffect(() => {
    cbRef.current = onRefresh;
  }, [onRefresh]);
  const lastFocusFetchRef = useRef(0);
  const resourceKey = Array.isArray(resources) ? resources.join(',') : String(resources || '');

  useEffect(() => {
    const resList = resourceKey ? resourceKey.split(',') : [];

    const handleRealtime = (e) => {
      const msg = e?.detail;
      if (!msg) return;
      if (msg.type === 'DATA_UPDATED') {
        if (resList.length === 0 || resList.includes(msg.resource)) {
          cbRef.current?.();
        }
      } else if (msg.type === 'NEW_NOTIFICATION') {
        const evt = String(msg.notification?.event_type || '').toUpperCase();
        const matches =
          resList.length === 0 ||
          (resList.includes('gate_passes') && evt.includes('GATE_PASS')) ||
          (resList.includes('fees') && evt.includes('FEE')) ||
          (resList.includes('parent_links') && (evt.includes('PARENT') || evt.includes('STUDENT_LINK'))) ||
          (resList.includes('timetable') && evt.includes('TIMETABLE')) ||
          (resList.includes('homework') && evt.includes('HOMEWORK')) ||
          (resList.includes('marks') && (evt.includes('MARKS') || evt.includes('RESULT'))) ||
          (resList.includes('leaves') && evt.includes('LEAVE')) ||
          (resList.includes('announcements') && (evt.includes('ANNOUNCEMENT') || evt.includes('BROADCAST') || evt.includes('NOTICE')));
        if (matches) {
          cbRef.current?.();
        }
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        const now = Date.now();
        if (now - lastFocusFetchRef.current > 10000) {
          lastFocusFetchRef.current = now;
          cbRef.current?.();
        }
      }
    };

    window.addEventListener('eduflow:realtime', handleRealtime);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('eduflow:realtime', handleRealtime);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [resourceKey]);
}
