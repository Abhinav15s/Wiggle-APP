import { useEffect, useRef, useState } from "react";
import {
  QUICK_CALL_KEY,
  readQuickCalls,
  writeQuickCall,
  isCallOpen,
  transferableCalls,
} from "../../utils/signals/quickCallRules";
import {
  fetchQuickCallTotals,
  fetchAccountQuickCalls,
  saveAccountQuickCalls,
  deleteAccountQuickCall,
} from "../../utils/signals/quickCallService";

export default function useQuickCalls({ user, signals, preview }) {
  const [local, setLocal] = useState([]);
  const [account, setAccount] = useState({ userId: null, calls: [] });
  const [totals, setTotals] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState("");
  const [ready, setReady] = useState(false);
  const [retry, setRetry] = useState(0);
  const localRef = useRef([]);
  const identity = useRef(user?.id);
  identity.current = user?.id;
  const userId = user?.id;
  const catalogueIds = signals.map((s) => s.id).join("|");
  function persist(next) {
    // Always retain the in-memory pick even if this browser refuses storage.
    localRef.current = next;
    setLocal(next);
    try {
      localStorage.setItem(QUICK_CALL_KEY, JSON.stringify(next));
      return true;
    } catch {
      setNotice("This browser cannot keep your pick after you leave.");
      return false;
    }
  }
  useEffect(() => {
    try {
      localRef.current = readQuickCalls(localStorage);
    } catch {
      setNotice("This browser cannot keep your pick after you leave.");
    }
    setLocal(localRef.current);
    setReady(true);
    const update = (e) => {
      if (e.key === QUICK_CALL_KEY) {
        try {
          localRef.current = readQuickCalls(localStorage);
          setLocal(localRef.current);
        } catch {}
      }
    };
    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, []);
  useEffect(() => {
    let alive = true;
    if (!ready) return;
    setTotals(null);
    async function load() {
      if (userId) {
        try {
          const pending = transferableCalls(localRef.current, signals, userId);
          // Insert-only migration: an existing account pick always wins over a guest pick.
          if (pending.length) await saveAccountQuickCalls(pending, userId, true);
          const saved = await fetchAccountQuickCalls(userId);
          if (!alive) return;
          setAccount({ userId, calls: saved });
          const confirmed = pending.filter((c) => saved.some((s) => s.signalId === c.signalId));
          if (confirmed.length) persist(localRef.current.filter((c) => !confirmed.includes(c)));
          setNotice("");
        } catch {
          if (alive)
            setNotice("Your browser picks are safe. Profile saving is unavailable; try again.");
        }
      }
      try {
        const counts = await fetchQuickCallTotals();
        if (alive) setTotals(counts);
      } catch {
        if (alive) setTotals(null);
      }
    }
    void load();
    return () => {
      alive = false;
    };
  }, [userId, preview, catalogueIds, ready, retry]);
  const visibleLocal = local.filter((c) => c.ownerId === null || c.ownerId === userId);
  const saved = account.userId === userId ? account.calls : [];
  const calls = [
    ...saved.filter((c) => !visibleLocal.some((l) => l.signalId === c.signalId)),
    ...visibleLocal,
  ];
  async function pick(signal, direction) {
    if (!ready || busyId || !isCallOpen(signal, preview)) return;
    const current = calls.find((c) => c.signalId === signal.id);
    if (current && current.direction === direction) {
      // Tapping your current pick again undoes it.
      setNotice("");
      persist(
        localRef.current.filter(
          (c) =>
            !(c.signalId === signal.id && (c.ownerId === null || c.ownerId === (userId || null))),
        ),
      );
      if (!userId || preview) return;
      setBusyId(signal.id);
      try {
        await deleteAccountQuickCall(signal.id, userId);
        const savedCalls = await fetchAccountQuickCalls(userId);
        if (identity.current !== userId) return;
        setAccount({ userId, calls: savedCalls });
        try {
          const counts = await fetchQuickCallTotals();
          if (identity.current === userId) setTotals(counts);
        } catch {
          setTotals(null);
        }
      } catch {
        if (identity.current === userId)
          setNotice("Your pick could not be removed from your profile; try again.");
      } finally {
        setBusyId(null);
      }
      return;
    }
    const call = {
      signalId: signal.id,
      title: signal.title,
      direction,
      preview,
      ownerId: userId || null,
      savedAt: new Date().toISOString(),
    };
    setNotice("");
    persist(
      writeQuickCall(
        localRef.current.filter(
          (c) => !(userId && c.ownerId === null && c.signalId === call.signalId),
        ),
        call,
      ),
    );
    if (!userId || preview) return;
    setBusyId(signal.id);
    try {
      await saveAccountQuickCalls([call], userId);
      const savedCalls = await fetchAccountQuickCalls(userId);
      if (identity.current !== userId) return;
      setAccount({ userId, calls: savedCalls });
      if (savedCalls.some((c) => c.signalId === call.signalId && c.direction === call.direction))
        persist(
          localRef.current.filter(
            (c) => !(c.signalId === call.signalId && (c.ownerId === userId || c.ownerId === null)),
          ),
        );
      try {
        const counts = await fetchQuickCallTotals();
        if (identity.current === userId) setTotals(counts);
      } catch {
        setTotals(null);
      }
    } catch {
      if (identity.current === userId)
        setNotice("Saved in this browser. Your profile could not be updated; try again.");
    } finally {
      setBusyId(null);
    }
  }
  return { calls, totals, busyId, ready, notice, pick, retrySave: () => setRetry((n) => n + 1) };
}
