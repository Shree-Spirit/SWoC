import IssueExplorer from "../IssueExplorer.jsx";
import { useAppState } from "../AppContext.jsx";

export default function ExploreIssues() {
  const { saved, setSaved } = useAppState();
  const saveIssue = (issue) => {
    const repository = issue.repository_url.split("/repos/")[1] || "";
    const item = { id: `gh-${issue.id}`, kind: "github-issue", title: issue.title, source: repository, url: issue.html_url, body: issue.body || "", labels: issue.labels.map((label) => label.name), state: issue.state, createdAt: issue.created_at, savedAt: new Date().toISOString() };
    setSaved((current) => current.some((savedItem) => savedItem.id === item.id) ? current : [item, ...current]);
  };
  return <div className="page-stack"><IssueExplorer onSaveIssue={saveIssue} savedIssueIds={saved.map((item) => item.id)} /></div>;
}
