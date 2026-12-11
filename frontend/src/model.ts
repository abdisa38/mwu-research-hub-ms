export const roleInfo = {
  student: { label: "Student", description: "Plan, submit, and track your final-year project." },
  supervisor: { label: "Supervisor", description: "Review proposals and guide assigned students." },
  coordinator: {
    label: "Coordinator",
    description: "Manage assignments, defenses, and reporting.",
  },
  evaluator: {
    label: "Evaluator",
    description: "Assess assigned defenses with a structured rubric.",
  },
  admin: {
    label: "Admin",
    description: "Manage platform access profiles and review account activity.",
  },
  dean: {
    label: "College of Computing Dean",
    description: "Monitor college project progress and record academic follow-ups.",
  },
} as const;
export type Role = keyof typeof roleInfo;
export type ProjectRole = Exclude<Role, "admin" | "dean">;
export const roles = Object.keys(roleInfo) as Role[];
export const computingCollegeId = "computing";
export const previewUser = (role: Role): User => ({
  name: `${roleInfo[role].label} preview`,
  email: `${role}@example.test`,
  role,
  ...(role === "dean" ? { collegeId: computingCollegeId } : {}),
});
export type User = { name: string; email: string; role: Role; collegeId?: string };
export type AuthFields = { email: string; password: string; name?: string; studentId?: string };
export const stages = {
  draft: "Draft",
  submitted: "Proposal submitted",
  revision: "Revision requested",
  approved: "Proposal approved",
  "final-submitted": "Final report submitted",
  "report-revision": "Final report revision requested",
  "defense-ready": "Ready for defense",
  scheduled: "Defense scheduled",
  evaluated: "Evaluated",
  archived: "Archived",
} as const;
export type Stage = keyof typeof stages;
export const rubric = [
  { label: "Problem and objectives", max: 20 },
  { label: "Literature and methodology", max: 20 },
  { label: "Implementation and validation", max: 30 },
  { label: "Documentation and reproducibility", max: 15 },
  { label: "Presentation and discussion", max: 15 },
];
export type Attachment = { name: string; file?: File; id?: string };
export type Project = {
  id: string;
  title: string;
  summary: string;
  student: string;
  studentName: string;
  status: Stage;
  collegeId?: string;
  supervisor?: string;
  evaluator?: string;
  proposal?: Attachment;
  report?: Attachment;
  defense?: { date: string; room: string };
  evaluation?: { scores: number[]; feedback: string };
  history: { label: string; date: string; note?: string }[];
};
export type Draft = { title: string; summary: string; file?: File; submit: boolean };
export type Action =
  | ({ type: "draft" } & Draft)
  | { type: "assign"; supervisor: string; evaluator: string }
  | {
      type: "review";
      decision: "revision" | "approved" | "report-revision" | "defense-ready";
      note: string;
    }
  | { type: "report"; file: File }
  | { type: "schedule"; date: string; room: string }
  | { type: "evaluate"; scores: number[]; feedback: string }
  | { type: "archive" };
export const canSee = (project: Project, user: User) =>
  user.role !== "admin" &&
  user.role !== "dean" &&
  (user.role === "coordinator" || project[user.role] === user.email);
const fileRef = (file?: File): Attachment | undefined =>
  file ? { name: file.name, file } : undefined;
const log = (project: Project, label: string, note?: string): Project => ({
  ...project,
  history: [...project.history, { label, date: new Date().toISOString(), note }],
});
export function changeProject(project: Project | undefined, action: Action, user: User): Project {
  if (!project && action.type === "draft" && user.role === "student") {
    project = {
      id: crypto.randomUUID(),
      title: "",
      summary: "",
      student: user.email,
      studentName: user.name,
      status: "draft",
      collegeId: computingCollegeId,
      history: [],
    };
  }
  if (!project || !canSee(project, user))
    throw new Error("This project is not available for your role.");
  const p = project;
  switch (action.type) {
    case "draft":
      if (user.role !== "student" || !["draft", "revision"].includes(p.status)) break;
      return log(
        {
          ...p,
          title: action.title,
          summary: action.summary,
          proposal: fileRef(action.file) || p.proposal,
          status: action.submit ? "submitted" : p.status,
        },
        action.submit ? "Proposal submitted" : "Proposal draft saved",
      );
    case "assign":
      if (
        user.role !== "coordinator" ||
        ["draft", "scheduled", "evaluated", "archived"].includes(p.status)
      )
        break;
      if (action.supervisor === action.evaluator)
        throw new Error("The supervisor and evaluator must be different people.");
      return log(
        { ...p, supervisor: action.supervisor, evaluator: action.evaluator },
        "Review team assigned",
      );
    case "review":
      if (
        user.role !== "supervisor" ||
        (["defense-ready", "report-revision"].includes(action.decision)
          ? p.status !== "final-submitted"
          : p.status !== "submitted")
      )
        break;
      return log({ ...p, status: action.decision }, stages[action.decision], action.note);
    case "report":
      if (user.role !== "student" || !["approved", "report-revision"].includes(p.status)) break;
      return log(
        { ...p, status: "final-submitted", report: fileRef(action.file) },
        "Final report submitted",
      );
    case "schedule":
      if (
        user.role !== "coordinator" ||
        !["defense-ready", "scheduled"].includes(p.status) ||
        !p.evaluator
      )
        break;
      return log(
        { ...p, status: "scheduled", defense: { date: action.date, room: action.room } },
        p.status === "scheduled" ? "Defense rescheduled" : "Defense scheduled",
      );
    case "evaluate":
      if (user.role !== "evaluator" || p.status !== "scheduled") break;
      if (
        action.scores.length !== rubric.length ||
        action.scores.some((n, i) => !Number.isInteger(n) || n < 0 || n > rubric[i].max)
      )
        throw new Error("Check the rubric scores before recording the evaluation.");
      return log(
        {
          ...p,
          status: "evaluated",
          evaluation: { scores: action.scores, feedback: action.feedback },
        },
        "Evaluation recorded",
      );
    case "archive":
      if (user.role !== "coordinator" || p.status !== "evaluated") break;
      return log({ ...p, status: "archived" }, "Project archived");
  }
  throw new Error("This action is not available at the current project stage.");
}

const base = import.meta.env?.VITE_API_BASE_URL?.trim().replace(/\/+$/, "");
export const isConnected = Boolean(base);
export async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const json = body !== undefined && !(body instanceof FormData);
  const res = await fetch(`${base}${path}`, {
    method,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(json ? { "Content-Type": "application/json" } : {}),
    },
    body: json ? JSON.stringify(body) : body instanceof FormData ? body : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw Object.assign(
      new Error(typeof err.message === "string" ? err.message : `Request failed (${res.status}).`),
      { status: res.status },
    );
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}
function actionBody(action: Action) {
  if (!(action.type === "draft" || action.type === "report") || !action.file) return action;
  const { file, ...payload } = action;
  const data = new FormData();
  data.set("action", JSON.stringify(payload));
  data.set("file", file);
  return data;
}
export const api = {
  session: () => request<User>("/auth/session"),
  signIn: (fields: AuthFields) => request<User>("/auth/login", "POST", fields),
  signUp: (fields: AuthFields) => request<{ message: string }>("/auth/register", "POST", fields),
  signOut: () => request<void>("/auth/logout", "POST"),
  projects: () => request<Project[]>("/projects"),
  change: (id: string | undefined, action: Action) =>
    request<Project>(
      id ? `/projects/${encodeURIComponent(id)}/actions` : "/projects",
      "POST",
      actionBody(action),
    ),
  assistant: (tool: string, prompt: string) =>
    request<{ text: string; sources?: { title: string; url: string }[] }>(
      "/research/assist",
      "POST",
      { tool, prompt },
    ),
  file: (project: string, id: string) =>
    `${base}/projects/${encodeURIComponent(project)}/files/${encodeURIComponent(id)}`,
};
