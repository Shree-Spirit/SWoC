import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { readSaved, writeSaved } from "./utils/storage.js";

const AppContext = createContext(null);
export function AppProvider({ children }) {
  const [saved, setSaved] = useState(readSaved);
  const [activeResult, setActiveResult] = useState(null);
  useEffect(() => { try { writeSaved(saved); } catch { /* browser storage may be unavailable */ } }, [saved]);
  const value = useMemo(() => ({ saved, setSaved, activeResult, setActiveResult }), [saved, activeResult]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
export function useAppState() {
  const state = useContext(AppContext);
  if (!state) throw new Error("useAppState must be used inside AppProvider");
  return state;
}
