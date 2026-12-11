import { computingCollegeId, previewUser, request, roles, stages } from "./model.ts";
import type { Project, Role, Stage, User } from "./model.ts";

type ManagedRole = Exclude<Role, "admin">;
export const managedRoles = roles.filter((role): role is ManagedRole => role !== "admin");
export type AccessProfile = {
  email: string;
  name: string;
  role: ManagedRole;
  status: "active" | "suspended";
};
export type AccessChange =
  | { type: "create"; name: string; email: string; role: ManagedRole }
  | { type: "edit"; name: string; email: string; role: ManagedRole }
  | { type: "status"; email: string; status: AccessProfile["status"] };
export type AccessEvent = { id: string; date: string; actor: string; email: string; label: string };
export type AccessDirectory = { profiles: AccessProfile[]; activity: AccessEvent[] };

export function changeAccess(
  directory: AccessDirectory,
  action: AccessChange,
  actor: User,
): AccessDirectory {
  if (actor.role !== "admin") throw new Error("Only an administrator can manage access.");
  const email = action.email.trim().toLowerCase();
  if (!email || email === actor.email || email === previewUser("admin").email)
    throw new Error("This administrator profile cannot be managed here.");
  const existing = directory.profiles.find((profile) => profile.email === email);
  if (action.type === "create" && existing)
    throw new Error("An access profile already uses this email.");
  if (action.type !== "create" && !existing) throw new Error("Access profile not found.");
  let profile: AccessProfile;
  let label: string;
  if (action.type === "status" && existing) {
    if (existing.status === action.status) throw new Error("Access is already in that state.");
    profile = { ...existing, status: action.status };
    label = action.status === "suspended" ? "Access suspended" : "Access restored";
  } else if (action.type !== "status") {
    const name = action.name.trim();
    if (!name || !managedRoles.includes(action.role))
      throw new Error("Enter a valid name and role.");
    profile = { email, name, role: action.role, status: existing?.status || "active" };
    label = action.type === "create" ? "Access profile added" : "Access profile updated";
  } else {
    throw new Error("Access profile not found.");
  }
  return {
    profiles: existing
      ? directory.profiles.map((entry) => (entry.email === email ? profile : entry))
      : [profile, ...directory.profiles],
    activity: [
      { id: crypto.randomUUID(), date: new Date().toISOString(), actor: actor.email, email, label },
      ...directory.activity,
    ],
  };
}

export function resolvePreviewUser(role: Role, email: string, directory: AccessDirectory): User {
  const profile = directory.profiles.find((entry) => entry.email === email);
  if (profile?.status === "suspended") throw new Error("This preview profile is suspended.");
  if (profile && role !== profile.role)
    throw new Error("Choose the role assigned to this preview profile.");
  return { ...previewUser(role), email, ...(profile ? { name: profile.name } : {}) };
}

// The Dean projection excludes drafts, student identities, files, feedback and grades.
export type CollegeProject = Pick<Project, "id" | "title" | "status" | "defense"> & {
  assigned: boolean;
};
export function collegeProjects(projects: Project[], user: User): CollegeProject[] {
  if (user.role !== "dean" || user.collegeId !== computingCollegeId) return [];
  return projects
    .filter((project) => project.collegeId === user.collegeId && project.status !== "draft")
    .map(({ id, title, status, defense, supervisor, evaluator }) => ({
      id,
      title,
      status,
      defense,
      assigned: Boolean(supervisor && evaluator),
    }));
}
export function stageTotals(projects: CollegeProject[]) {
  return (Object.keys(stages) as Stage[])
    .filter((stage) => stage !== "draft")
    .map((stage) => ({
      stage,
      total: projects.filter((project) => project.status === stage).length,
    }));
}
export type FollowUp = {
  id: string;
  projectId: string;
  note: string;
  priority: "routine" | "urgent";
  status: "open" | "resolved";
  createdAt: string;
};
export type FollowUpAction =
  | { type: "add"; projectId: string; note: string; priority: FollowUp["priority"] }
  | { type: "status"; id: string; status: FollowUp["status"] };
export type DeanOverview = { projects: CollegeProject[]; followUps: FollowUp[] };
export function changeFollowUps(
  items: FollowUp[],
  projects: CollegeProject[],
  action: FollowUpAction,
  user: User,
): FollowUp[] {
  if (user.role !== "dean" || user.collegeId !== computingCollegeId)
    throw new Error("This role cannot manage college follow-ups.");
  if (action.type === "add") {
    if (!projects.some(({ id }) => id === action.projectId))
      throw new Error("Choose a submitted project in your college.");
    const note = action.note.trim();
    if (!note || note.length > 1200) throw new Error("Enter a note of up to 1,200 characters.");
    return [
      {
        id: crypto.randomUUID(),
        projectId: action.projectId,
        note,
        priority: action.priority,
        status: "open",
        createdAt: new Date().toISOString(),
      },
      ...items,
    ];
  }
  const item = items.find(({ id }) => id === action.id);
  if (!item || !projects.some(({ id }) => id === item.projectId))
    throw new Error("Follow-up not found in this college.");
  return items.map((entry) =>
    entry.id === action.id ? { ...entry, status: action.status } : entry,
  );
}

export const governanceApi = {
  access: () => request<AccessDirectory>("/admin/access"),
  changeAccess: (action: AccessChange) => request<AccessDirectory>("/admin/access", "POST", action),
  deanOverview: () => request<DeanOverview>("/dean/overview"),
  changeFollowUps: (action: FollowUpAction) =>
    request<DeanOverview>("/dean/follow-ups", "POST", action),
};
