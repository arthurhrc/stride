export const userSummary = { select: { id: true, name: true, avatarColor: true } } as const;

export const taskInclude = {
  status: true,
  assignee: userSummary,
  creator: userSummary,
  list: true,
  _count: { select: { comments: true } },
} as const;

export const objectiveInclude = {
  owner: userSummary,
  keyResults: { orderBy: { order: "asc" } },
} as const;
