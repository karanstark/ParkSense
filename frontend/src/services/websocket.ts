import { Violation, WebSocketMessage } from '../types';

// ============================================
// WEBSOCKET SERVICE WITH AUTO-RECONNECT
// ============================================

export interface WebSocketCallbacks {
  onViolation?: (violation: Violation) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onMessage?: (message: WebSocketMessage) => void;
  onError?: (error: Event) => void;
}

export interface WebSocketConnection {
  send: (data: string) => void;
  close: () => void;
  getReadyState: () => number;
}

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000';
const HEARTBEAT_INTERVAL = 30000; // 30 seconds
const MAX_RECONNECT_ATTEMPTS = 10;
const INITIAL_RECONNECT_DELAY = 1000; // 1 second
const MAX_RECONNECT_DELAY = 30000; // 30 seconds

export function createWebSocketConnection(
  callbacks: WebSocketCallbacks
): () => void {
  let ws: WebSocket | null = null;
  let reconnectAttempts = 0;
  let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
  let heartbeatInterval: ReturnType<typeof setInterval> | null = null;
  let isManualClose = false;

  function getReconnectDelay(): number {
    // Exponential backoff with jitter
    const delay = Math.min(
      INITIAL_RECONNECT_DELAY * Math.pow(2, reconnectAttempts),
      MAX_RECONNECT_DELAY
    );
    // Add jitter: ±20%
    const jitter = delay * 0.2 * (Math.random() - 0.5);
    return delay + jitter;
  }

  function startHeartbeat(): void {
    if (heartbeatInterval) clearInterval(heartbeatInterval);
    heartbeatInterval = setInterval(() => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'heartbeat', timestamp: new Date().toISOString() }));
      }
    }, HEARTBEAT_INTERVAL);
  }

  function stopHeartbeat(): void {
    if (heartbeatInterval) {
      clearInterval(heartbeatInterval);
      heartbeatInterval = null;
    }
  }

  function connect(): void {
    if (isManualClose) return;

    try {
      const token = localStorage.getItem('parksense_token');
      const wsUrl = token
        ? `${WS_URL}/ws/violations/?token=${encodeURIComponent(token)}`
        : `${WS_URL}/ws/violations/`;

      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        console.log('[WebSocket] Connected');
        reconnectAttempts = 0;
        startHeartbeat();
        callbacks.onConnect?.();
      };

      ws.onmessage = (event: MessageEvent) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data as string);
          callbacks.onMessage?.(message);

          if (message.type === 'new_violation' && message.data) {
            callbacks.onViolation?.(message.data as Violation);
          }
        } catch (err) {
          console.warn('[WebSocket] Failed to parse message:', err);
        }
      };

      ws.onerror = (error: Event) => {
        console.error('[WebSocket] Error:', error);
        callbacks.onError?.(error);
      };

      ws.onclose = (event: CloseEvent) => {
        console.log('[WebSocket] Disconnected. Code:', event.code);
        stopHeartbeat();
        callbacks.onDisconnect?.();

        if (!isManualClose && reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
          const delay = getReconnectDelay();
          console.log(`[WebSocket] Reconnecting in ${Math.round(delay / 1000)}s... (attempt ${reconnectAttempts + 1}/${MAX_RECONNECT_ATTEMPTS})`);
          reconnectTimeout = setTimeout(() => {
            reconnectAttempts++;
            connect();
          }, delay);
        } else if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
          console.error('[WebSocket] Max reconnect attempts reached. Giving up.');
        }
      };
    } catch (err) {
      console.error('[WebSocket] Failed to create connection:', err);
    }
  }

  // Start the connection
  connect();

  // Return cleanup function
  return () => {
    isManualClose = true;
    stopHeartbeat();
    if (reconnectTimeout) {
      clearTimeout(reconnectTimeout);
      reconnectTimeout = null;
    }
    if (ws) {
      ws.close(1000, 'Component unmounted');
      ws = null;
    }
  };
}

// ============================================
// MOCK WEBSOCKET FOR DEVELOPMENT
// ============================================
export function createMockWebSocketConnection(
  callbacks: WebSocketCallbacks
): () => void {
  let interval: ReturnType<typeof setInterval> | null = null;
  let timeout: ReturnType<typeof setTimeout> | null = null;

  const areas = ['Koramangala', 'Indiranagar', 'MG Road', 'JP Nagar', 'Whitefield', 'BTM Layout', 'HSR Layout'];
  const vehicleTypes: Violation['vehicle_type'][] = ['car', 'bike', 'truck', 'auto', 'bus'];
  const violationTypes = ['No Parking', 'Expired Meter', 'Double Parking', 'Blocking Driveway', 'Footpath Parking'];

  function generateMockViolation(): Violation {
    const area = areas[Math.floor(Math.random() * areas.length)];
    const cisScore = Math.random() * 1;
    let cisCategory: Violation['cis_category'] = 'LOW';
    if (cisScore >= 0.75) cisCategory = 'CRITICAL';
    else if (cisScore >= 0.5) cisCategory = 'HIGH';
    else if (cisScore >= 0.25) cisCategory = 'MEDIUM';

    return {
      id: Math.floor(Math.random() * 100000),
      violation_id: `VIO-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      latitude: 12.9716 + (Math.random() - 0.5) * 0.1,
      longitude: 77.5946 + (Math.random() - 0.5) * 0.1,
      address: `${Math.floor(Math.random() * 100) + 1}, ${area}, Bengaluru`,
      area,
      ward: `Ward ${Math.floor(Math.random() * 50) + 1}`,
      vehicle_type: vehicleTypes[Math.floor(Math.random() * vehicleTypes.length)],
      vehicle_number: `KA${Math.floor(Math.random() * 99).toString().padStart(2, '0')}AB${Math.floor(Math.random() * 9999).toString().padStart(4, '0')}`,
      violation_type: violationTypes[Math.floor(Math.random() * violationTypes.length)],
      duration_minutes: Math.floor(Math.random() * 120) + 5,
      fine_amount: Math.floor(Math.random() * 2000) + 200,
      status: 'pending',
      cis_score: Math.round(cisScore * 100) / 100,
      cis_category: cisCategory,
    };
  }

  // Simulate connection after 500ms
  timeout = setTimeout(() => {
    callbacks.onConnect?.();

    // Send a new violation every 5–15 seconds
    interval = setInterval(() => {
      const violation = generateMockViolation();
      callbacks.onViolation?.(violation);
      callbacks.onMessage?.({
        type: 'new_violation',
        data: violation,
        timestamp: new Date().toISOString(),
      });
    }, Math.random() * 10000 + 5000);
  }, 500);

  return () => {
    if (interval) clearInterval(interval);
    if (timeout) clearTimeout(timeout);
    callbacks.onDisconnect?.();
  };
}
