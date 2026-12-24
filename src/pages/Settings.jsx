import { useState } from "react";
import { Database, ShieldCheck, Trash2 } from "lucide-react";
import { useAppState } from "../AppContext.jsx";
import { emptyJourney, EXPLORED_STORE } from "../utils/storage.js";

export default function Settings() {
  const { setSaved, setActiveResult, setJourney } = useAppState();
  const [message, setMessage] = useState("");
  const clearData = () => {
    if (!window.confirm("Clear all saved issues, contribution plans, and explored issue history from this browser? This cannot be undone.")) return;
    setSaved([]); setActiveResult(null); setJourney(emptyJourney()); localStorage.removeItem(EXPLORED_STORE); setMessage("Your saved items and explored issue history were cleared.");
  };
  return <div className="page-stack"><div className="page-heading"><div><span className="page-eyebrow">PREFERENCES</span><h1>Settings.</h1><p>Manage the data ContribuGuide stores in this browser.</p></div></div><section className="settings-card"><div className="settings-card-heading"><span className="section-icon lavender"><Database size={18} /></span><div><h2>Browser data</h2><p>Saved plans and issues are stored locally. No account is required.</p></div></div><div className="settings-action-row"><div><strong>Clear saved data</strong><p>Remove saved issues, plans, and explored issue history.</p></div><button className="danger-btn" onClick={clearData}><Trash2 size={15} /> Clear data</button></div>{message && <p className="settings-message" role="status"><ShieldCheck size={15} />{message}</p>}</section></div>;
}
