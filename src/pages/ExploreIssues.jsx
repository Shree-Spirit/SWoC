import IssueExplorer from "../IssueExplorer.jsx";
import { useAppState } from "../AppContext.jsx";
import { useNavigate } from "react-router-dom";

export default function ExploreIssues() {
  const { saved, setSaved, setJourney } = useAppState();
  const navigate = useNavigate();
  const saveIssue = (issue) => {
    const repository = issue.repository_url.split("/repos/")[1] || "";
    const item = { id: `gh-${issue.id}`, kind: "github-issue", title: issue.title, source: repository, url: issue.html_url, body: issue.body || "", labels: issue.labels.map((label) => label.name), state: issue.state, createdAt: issue.created_at, savedAt: new Date().toISOString() };
    setSaved((current) => current.some((savedItem) => savedItem.id === item.id) ? current : [item, ...current]);
  };
  const startJourney = (issue) => {
    setJourney({ stage: 2, selectedIssue: issue, issueId: issue.id, analysis: null, plan: [], planChecks: [], prepChecks: {}, preparationComplete: false, savedToLibrary: false });
    navigate("/#journey");
  };
  return <div className="page-stack"><IssueExplorer onSaveIssue={saveIssue} onStartJourney={startJourney} journeySelectMode savedIssueIds={saved.map((item) => item.id)} /></div>;
}
