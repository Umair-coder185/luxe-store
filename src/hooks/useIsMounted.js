import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

/**
 * Custom hook using React's official useSyncExternalStore to detect client hydration.
 * - Server snapshot: returns false
 * - Client snapshot: returns true
 * Guarantees identical server/client HTML during hydration pass, eliminating hydration mismatches
 * without cascading effect setState triggers.
 */
export function useIsMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

