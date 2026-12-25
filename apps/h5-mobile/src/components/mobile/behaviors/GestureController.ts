export type GestureOrigin = 'handle' | 'body';

export interface GestureState {
  active: boolean;
  startOrigin: GestureOrigin;
  startX: number;
  startY: number;
  startScrollTop: number;
  currentScrollTop: number;
  deltaX: number;
  deltaY: number;
  startTime: number;
  lastY: number;
  lastTime: number;
  velocityY: number;
  lockedToScroll: boolean;
  dragging: boolean;
  isComposing: boolean;
}

export interface GestureDecision {
  dragging: boolean;
  offsetY: number;
  shouldDismiss: boolean;
}

export interface GestureOptions {
  dismissThreshold?: number;
  velocityThreshold?: number;
  dragEngagementPx?: number;
}

const DEFAULT_OPTIONS: Required<GestureOptions> = {
  dismissThreshold: 80,
  velocityThreshold: 0.45,
  dragEngagementPx: 8
};

export function createInitialGestureState(): GestureState {
  return {
    active: false,
    startOrigin: 'body',
    startX: 0,
    startY: 0,
    startScrollTop: 0,
    currentScrollTop: 0,
    deltaX: 0,
    deltaY: 0,
    startTime: 0,
    lastY: 0,
    lastTime: 0,
    velocityY: 0,
    lockedToScroll: false,
    dragging: false,
    isComposing: false
  };
}

export function startGesture(
  origin: GestureOrigin,
  clientX: number,
  clientY: number,
  scrollTop: number,
  isComposing: boolean,
  now: number = Date.now()
): GestureState {
  if (isComposing) {
    return createInitialGestureState();
  }
  const lockedToScroll = origin === 'body' && scrollTop > 0;
  return {
    active: true,
    startOrigin: origin,
    startX: clientX,
    startY: clientY,
    startScrollTop: scrollTop,
    currentScrollTop: scrollTop,
    deltaX: 0,
    deltaY: 0,
    startTime: now,
    lastY: clientY,
    lastTime: now,
    velocityY: 0,
    lockedToScroll,
    dragging: origin === 'handle',
    isComposing: false
  };
}

export function moveGesture(
  state: GestureState,
  clientX: number,
  clientY: number,
  currentScrollTop: number,
  isComposing: boolean,
  options: GestureOptions = {},
  now: number = Date.now()
): { nextState: GestureState; decision: GestureDecision } {
  const cfg = { ...DEFAULT_OPTIONS, ...options };
  if (!state.active || isComposing || state.isComposing) {
    return {
      nextState: { ...createInitialGestureState(), isComposing },
      decision: { dragging: false, offsetY: 0, shouldDismiss: false }
    };
  }

  const deltaX = clientX - state.startX;
  const deltaY = clientY - state.startY;
  const dt = Math.max(1, now - state.lastTime);
  const velocityY = (clientY - state.lastY) / dt;

  if (state.lockedToScroll || (state.startOrigin === 'body' && state.startScrollTop > 0)) {
    return {
      nextState: {
        ...state,
        currentScrollTop,
        deltaX,
        deltaY,
        lastY: clientY,
        lastTime: now,
        velocityY,
        lockedToScroll: true,
        dragging: false
      },
      decision: { dragging: false, offsetY: 0, shouldDismiss: false }
    };
  }

  let dragging = state.dragging;
  if (!dragging && state.startOrigin === 'handle') {
    dragging = true;
  } else if (
    !dragging &&
    state.startOrigin === 'body' &&
    state.startScrollTop <= 0 &&
    deltaY > cfg.dragEngagementPx &&
    Math.abs(deltaY) > Math.abs(deltaX)
  ) {
    dragging = true;
  }

  const offsetY = dragging ? Math.max(0, deltaY) : 0;

  return {
    nextState: {
      ...state,
      currentScrollTop,
      deltaX,
      deltaY,
      lastY: clientY,
      lastTime: now,
      velocityY,
      dragging
    },
    decision: {
      dragging,
      offsetY,
      shouldDismiss: false
    }
  };
}

export function endGesture(
  state: GestureState,
  options: GestureOptions = {}
): GestureDecision {
  const cfg = { ...DEFAULT_OPTIONS, ...options };
  if (!state.active || state.isComposing || state.lockedToScroll || !state.dragging) {
    return { dragging: false, offsetY: 0, shouldDismiss: false };
  }
  const offsetY = Math.max(0, state.deltaY);
  const shouldDismiss =
    offsetY >= cfg.dismissThreshold ||
    (offsetY > 24 && state.velocityY >= cfg.velocityThreshold);
  return {
    dragging: false,
    offsetY: shouldDismiss ? offsetY : 0,
    shouldDismiss
  };
}
