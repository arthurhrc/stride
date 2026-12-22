import { z } from "zod";

const text = (max: number) => z.string().trim().min(1).max(max);
const id = z.string().min(1);
const color = z.string().regex(/^#[0-9a-f]{6}$/i);

/** Aceita data (2026-01-31) ou data e hora ISO; vazio limpa o campo. */
const date = z
  .union([z.iso.date(), z.iso.datetime({ offset: true }), z.literal(""), z.null()])
  .transform((value) => (value ? new Date(value) : null));

const priority = z.enum(["urgent", "high", "normal", "low"]);
const methodology = z.enum(["kanban", "scrum", "okr", "canvas", "retro"]);

const task = z.object({
  title: text(255),
  description: z.string().max(5000).nullable(),
  priority,
  dueDate: date,
  statusId: id,
  assigneeId: id.nullable(),
  sprintId: id.nullable(),
  storyPoints: z.number().int().min(0).max(100).nullable(),
  listId: id,
});
export const createTask = task.partial().required({ title: true, listId: true, statusId: true });
export const updateTask = task.partial();
export const moveTask = z.object({ statusId: id, beforeId: id.nullable() });
export const createComment = z.object({ content: text(2000) });

export const createList = z.object({ spaceId: id, name: text(80) });

export const createSpace = z.object({
  name: text(80),
  icon: z.string().min(1).max(16).default("📁"),
  color: color.default("#6366f1"),
  methodologyType: methodology.default("kanban"),
  workspaceSlug: id,
});

const sprint = z.object({
  name: text(80),
  goal: z.string().trim().max(500).nullable(),
  startDate: date,
  endDate: date,
});
export const createSprint = sprint.partial().required({ name: true }).extend({ spaceId: id });
export const updateSprint = sprint
  .extend({ status: z.enum(["planning", "active", "completed"]) })
  .partial();

const objective = z.object({
  title: text(255),
  description: z.string().max(5000).nullable(),
  ownerId: id.nullable(),
  dueDate: date,
});
export const createObjective = objective.partial().required({ title: true }).extend({ spaceId: id });
export const updateObjective = objective
  .extend({ status: z.enum(["on_track", "at_risk", "off_track", "done"]) })
  .partial();

const keyResult = z.object({
  title: text(255),
  target: z.number().positive(),
  unit: z.string().trim().max(12),
});
export const createKeyResult = keyResult.partial().required({ title: true }).extend({ objectiveId: id });
export const updateKeyResult = keyResult.extend({ current: z.number().min(0) }).partial();

export const createCanvasCard = z.object({
  spaceId: id,
  content: text(1000),
  color: color.default("#fef9c3"),
  block: z.enum([
    "key_partners",
    "key_activities",
    "key_resources",
    "value_prop",
    "customer_relations",
    "channels",
    "customer_segments",
    "cost_structure",
    "revenue",
  ]),
});
export const updateCanvasCard = z.object({ content: text(1000), color }).partial();

export const createRetroCard = z.object({
  spaceId: id,
  content: text(1000),
  column: z.enum(["start", "stop", "continue"]),
});
export const updateRetroCard = z.object({ content: text(1000), vote: z.literal(true) }).partial();

export const login = z.object({ email: z.string().trim().max(254), password: z.string().min(1).max(100) });
export const register = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  password: z.string().min(6).max(100),
  workspaceName: z.string().trim().min(2).max(80),
});

export const updateSpace = createSpace.omit({ workspaceSlug: true }).extend({
  icon: z.string().min(1).max(16),
  color,
  methodologyType: methodology,
}).partial();

const status = z.object({
  name: text(40),
  color,
  type: z.enum(["not_started", "active", "done"]),
});
export const createStatus = status.extend({ spaceId: id });
export const updateStatus = status.extend({ beforeId: id }).partial();

export const updateList = z.object({ name: text(80) });
export const createWorkspace = z.object({ name: z.string().trim().min(2).max(80) });
export const addMember = z.object({ email: z.string().trim().toLowerCase().pipe(z.email()) });
