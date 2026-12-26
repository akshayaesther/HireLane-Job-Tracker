export const SORT_OPTIONS = [
  { value: 'updated', label: 'Recently updated' },
  { value: 'applied-desc', label: 'Applied date: newest first' },
  { value: 'applied-asc', label: 'Applied date: oldest first' },
];

/** Keeps applications whose company or role contains the search text, and that match the filters. */
export function filterApplications(applications, { search, stage, source }) {
  const text = search.trim().toLowerCase();
  return applications.filter((app) => {
    if (stage && app.stage !== stage) return false;
    if (source && app.source !== source) return false;
    if (text && !app.company.toLowerCase().includes(text) && !app.role.toLowerCase().includes(text)) return false;
    return true;
  });
}

/** Returns a sorted copy. Applications with no applied date always go to the bottom of applied-date sorts. */
export function sortApplications(applications, sort) {
  const copy = [...applications];
  if (sort === 'updated') {
    return copy.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }
  const direction = sort === 'applied-asc' ? 1 : -1;
  return copy.sort((a, b) => {
    if (!a.appliedDate && !b.appliedDate) return new Date(b.updatedAt) - new Date(a.updatedAt);
    if (!a.appliedDate) return 1;
    if (!b.appliedDate) return -1;
    return direction * (new Date(a.appliedDate) - new Date(b.appliedDate));
  });
}

/** When the application last changed stage (the newest history entry), as a number for sorting. */
function lastStageChange(application) {
  const last = application.stageHistory?.[application.stageHistory.length - 1];
  return new Date(last ? last.changedAt : application.updatedAt).getTime();
}

/** Groups applications by stage. Inside each column the most recent stage change comes first. */
export function groupByStage(applications, stages) {
  const columns = Object.fromEntries(stages.map((stage) => [stage, []]));
  for (const application of applications) columns[application.stage]?.push(application);
  for (const stage of stages) columns[stage].sort((a, b) => lastStageChange(b) - lastStageChange(a));
  return columns;
}
