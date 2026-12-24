import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { BookOpen, ChevronLeft, Compass, Github, Home, Info, LayoutDashboard, Menu, Settings, Sparkles, X } from "lucide-react";

const items = [
  ["/dashboard", "Dashboard", LayoutDashboard], ["/explore", "Explore Issues", Compass],
  ["/analyzer", "Issue Analyzer", Sparkles], ["/saved", "Saved Issues", BookOpen],
  ["/about", "About", Info], ["/settings", "Settings", Settings],
];

function Sidebar({ collapsed, close }) {
  return <aside className={`workspace-sidebar ${collapsed ? "collapsed" : ""}`}><NavLink className="workspace-brand" to="/dashboard" onClick={close}><span className="brand-icon"><Github size={19} /></span>{!collapsed && <span>contribu<span className="brand-accent">guide</span></span>}</NavLink><div className="sidebar-caption">WORKSPACE</div><nav>{items.map(([path, label, Icon]) => <NavLink key={path} to={path} title={collapsed ? label : undefined} onClick={close} className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}><Icon size={18} />{!collapsed && <span>{label}</span>}</NavLink>)}</nav><NavLink className="sidebar-home" to="/" onClick={close}><Home size={16} />{!collapsed && "Public home"}</NavLink></aside>;
}

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  return <div className={`workspace ${collapsed ? "sidebar-collapsed" : ""}`}><div className={`mobile-overlay ${mobileOpen ? "visible" : ""}`} onClick={() => setMobileOpen(false)} /><div className={`sidebar-wrap ${mobileOpen ? "mobile-open" : ""}`}><Sidebar collapsed={collapsed && !mobileOpen} close={() => setMobileOpen(false)} /></div><div className="workspace-main"><header className="workspace-header"><div className="workspace-header-left"><button className="mobile-nav-toggle" aria-label="Toggle menu" onClick={() => setMobileOpen(!mobileOpen)}>{mobileOpen ? <X size={19} /> : <Menu size={19} />}</button><button className="collapse-toggle" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setCollapsed(!collapsed)}><ChevronLeft size={17} /></button><span className="workspace-header-title">Contributor workspace</span></div><NavLink className="header-explore-link" to="/explore"><Compass size={15} /> Explore issues</NavLink></header><main className="workspace-content"><Outlet /></main></div></div>;
}
