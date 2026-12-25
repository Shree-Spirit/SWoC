import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { readJourney, readSaved, writeJourney, writeSaved } from "./utils/storage.js";

const AppContext = createContext(null);
export function AppProvider({ children }) {
  const [saved, setSaved] = useState(readSaved);
  const [activeResult, setActiveResult] = useState(null);
  const [journey, setJourney] = useState(readJourney);
  useEffect(() => { try { writeSaved(saved); } catch { /* browser storage may be unavailable */ } }, [saved]);
  useEffect(() => { try { writeJourney(journey); } catch { /* browser storage may be unavailable */ } }, [journey]);
  const value = useMemo(() => ({ saved, setSaved, activeResult, setActiveResult, journey, setJourney }), [saved, activeResult, journey]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
export function useAppState() {
  const state = useContext(AppContext);
  if (!state) throw new Error("useAppState must be used inside AppProvider");
  return state;
}
