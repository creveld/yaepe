import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';

import Hcef from '../modules/Hcef';

interface ActiveCardContextValue {
  /** SID of the card currently served over HCE-F, or `null` when idle. */
  activeSid: string | null;
  /**
   * Activates the card, or deactivates it when it already is the active one.
   * The name is used for the "card was read" notification.
   */
  toggleActive: (sid: string, cardName: string) => Promise<void>;
  /**
   * Stops the service when `sid` is the active card; no-op otherwise.
   * Resolves to whether emulation is now stopped (`true`), so callers such as
   * card deletion can fail loudly instead of leaving a live service behind.
   */
  deactivate: (sid?: string) => Promise<boolean>;
}

const ActiveCardContext = createContext<ActiveCardContextValue | undefined>(
  undefined,
);

/**
 * Tracks which card is being emulated over HCE-F. The state lives here rather
 * than in a single screen because both the home screen (activation) and the
 * edit screen (deletion) can change it.
 */
export const ActiveCardProvider = ({ children }: { children: ReactNode }) => {
  const { t } = useTranslation();
  const [activeSid, setActiveSid] = useState<string | null>(null);

  // Latest active SID for synchronous reads inside queued operations, and a
  // promise chain that serialises native calls so rapid taps cannot interleave
  // an enable with a disable and leave JS state out of sync with the service.
  const activeSidRef = useRef<string | null>(null);
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());

  const applyActiveSid = useCallback((sid: string | null) => {
    activeSidRef.current = sid;
    setActiveSid(sid);
  }, []);

  const enqueue = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const run = queueRef.current.then(task);
    // Keep the chain alive even when a task fails.
    queueRef.current = run.catch(() => undefined);
    return run;
  }, []);

  const toggleActive = useCallback(
    (sid: string, cardName: string) =>
      enqueue(async () => {
        if (activeSidRef.current === sid) {
          await Hcef.disableService();
          applyActiveSid(null);
        } else {
          await Hcef.enableService(sid, {
            title: t('notification.tagged_title'),
            message: t('notification.tagged_body', { cardName }),
          });
          applyActiveSid(sid);
        }
      }),
    [applyActiveSid, enqueue, t],
  );

  const deactivate = useCallback(
    (sid?: string) =>
      enqueue(async () => {
        if (
          activeSidRef.current === null ||
          (sid !== undefined && sid !== activeSidRef.current)
        ) {
          return true;
        }

        try {
          await Hcef.disableService();
        } catch {
          // The service could not be stopped (e.g. it is already gone). Keep
          // the state as-is and report the failure so callers can decide.
          return false;
        }

        applyActiveSid(null);
        return true;
      }),
    [applyActiveSid, enqueue],
  );

  const value = useMemo(
    () => ({ activeSid, toggleActive, deactivate }),
    [activeSid, toggleActive, deactivate],
  );

  return (
    <ActiveCardContext.Provider value={value}>
      {children}
    </ActiveCardContext.Provider>
  );
};

export const useActiveCard = () => {
  const context = useContext(ActiveCardContext);

  if (!context) {
    throw new Error('useActiveCard must be used within an ActiveCardProvider.');
  }

  return context;
};
