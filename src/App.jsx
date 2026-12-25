import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { AppProvider } from "./AppContext.jsx";
import { AuthProvider } from "./auth/AuthContext.jsx";
import RequireAuth from "./auth/RequireAuth.jsx";
import MainLayout from "./layouts/MainLayout.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import ExploreIssues from "./pages/ExploreIssues.jsx";
import IssueAnalyzer from "./pages/IssueAnalyzer.jsx";
import SavedIssues from "./pages/SavedIssues.jsx";
import About from "./pages/About.jsx";
import Settings from "./pages/Settings.jsx";
import IssueWorkspace from "./pages/IssueWorkspace.jsx";

function NotFound() {
  return <div className="not-found"><span className="page-eyebrow">404</span><h1>This page isn’t here.</h1><p>Choose a workspace page or return to the ContribuGuide home page.</p><Link className="primary-btn" to="/">Go home</Link></div>;
}

export default function App() {
  return <AppProvider><AuthProvider><BrowserRouter><Routes><Route path="/" element={<Home />} /><Route path="/login" element={<Login />} /><Route path="/about" element={<div className="public-about-page"><Link className="auth-back-link" to="/"><span>←</span> Back to ContribuGuide</Link><About /></div>} /><Route element={<RequireAuth><MainLayout /></RequireAuth>}><Route path="/dashboard" element={<Dashboard />} /><Route path="/explore" element={<ExploreIssues />} /><Route path="/issue/:owner/:repo/:issueNumber" element={<IssueWorkspace />} /><Route path="/analyzer" element={<IssueAnalyzer />} /><Route path="/saved" element={<SavedIssues />} /><Route path="/settings" element={<Settings />} /></Route><Route path="*" element={<NotFound />} /></Routes></BrowserRouter></AuthProvider></AppProvider>;
}
