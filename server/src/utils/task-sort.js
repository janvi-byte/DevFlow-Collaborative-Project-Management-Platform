
const priorityRank = {
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3
};

export function sortTasksByPriority(tasks) {
  return [...tasks].sort((a, b) => {
    const rankA = priorityRank[a.priority] ?? Infinity;
    const rankB = priorityRank[b.priority] ?? Infinity;

    const priorityDifference = rankA - rankB;

    if (priorityDifference !== 0) {
      return priorityDifference;
    }

    const dateDifference =
      new Date(a.createdAt) - new Date(b.createdAt);

    if (dateDifference !== 0) {
      return dateDifference;
    }

    return a.id.localeCompare(b.id);
  });
}
