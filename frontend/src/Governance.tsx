import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import {
  Activity,
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Download,
  FolderKanban,
  History,
  Landmark,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  UserCheck,
  UserRoundCog,
  UsersRound,
} from "lucide-react";
import { useStore } from "./App";
import { governanceApi, managedRoles, stageTotals } from "./governance";
import type {
  AccessChange,
  AccessDirectory,
  AccessProfile,
  CollegeProject,
  DeanOverview,
  FollowUp,
  FollowUpAction,
} from "./governance";
import { isConnected, roleInfo, stages } from "./model";
import type { Stage } from "./model";

export const governanceModules = {
  admin: [
    { key: "access", name: "Access directory", icon: UserRoundCog },
    { key: "activity", name: "Account activity", icon: History },
  ],
  dean: [
    { key: "pipeline", name: "Project pipeline", icon: FolderKanban },
    { key: "follow-ups", name: "Academic follow-ups", icon: ClipboardList },
  ],
};
const adminBase = "/workspace/admin";
const deanBase = "/workspace/dean";
const dateTime = (value: string) =>
  new Intl.DateTimeFormat("en-ET", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Addis_Ababa",
  }).format(new Date(value));

function useManagementData<T>(load: () => Promise<T>) {
  const [remote, setRemote] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(isConnected);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!isConnected) return;
    let ignore = false;
    load()
      .then((result) => {
        if (!ignore) setRemote(result);
      })
      .catch((err: Error) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [load, attempt]);
  return {
    remote,
    setRemote,
    error,
    loading,
    retry: () => {
      setError("");
      setLoading(true);
      setAttempt((old) => old + 1);
    },
  };
}

function Heading({
  eyebrow,
  title,
  detail,
  action,
}: {
  eyebrow: string;
  title: string;
  detail: string;
  action?: ReactNode;
}) {
  return (
    <header className="dashboard-intro governance-intro">
      <div>
        <div className="eyebrow">
          <span className="accent-line" /> {eyebrow}
        </div>
        <h1>{title}</h1>
        <p>{detail}</p>
      </div>
      {action}
    </header>
  );
}
function Empty({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="empty">
      <span className="tile-icon">
        <ClipboardList size={23} />
      </span>
      <h3>{title}</h3>
      <p>{detail}</p>
    </div>
  );
}
function DataProblem({
  loading,
  error,
  retry,
}: {
  loading: boolean;
  error: string;
  retry: () => void;
}) {
  if (loading)
    return (
      <div className="panel empty" role="status">
        Loading workspace records…
      </div>
    );
  return (
    <div className="form-error governance-note" role="alert">
      <span>{error || "Records are unavailable."}</span>
      <button type="button" className="button button-outline" onClick={retry}>
        Retry
      </button>
    </div>
  );
}
function Stat({ label, value, icon }: { label: string; value: number; icon: ReactNode }) {
  return (
    <div className="panel stat">
      <span className="tile-icon">{icon}</span>
      <div>
        <strong>{value}</strong>
        <small>{label}</small>
      </div>
    </div>
  );
}
function ActionNote({ error, notice }: { error: string; notice: string }) {
  return error ? (
    <p className="form-error governance-note" role="alert">
      {error}
    </p>
  ) : notice ? (
    <p className="inline-note governance-note" role="status">
      <CheckCircle2 size={16} /> {notice}
    </p>
  ) : null;
}
function Status({ stage }: { stage: Stage }) {
  return (
    <span className={`status status-${stage}`}>
      <span />
      {stages[stage]}
    </span>
  );
}

export function AdminDashboard({ page }: { page?: string }) {
  const store = useStore();
  const data = useManagementData(governanceApi.access);
  const directory = isConnected ? data.remote : store.accessDirectory;
  async function save(action: AccessChange) {
    if (isConnected) data.setRemote(await governanceApi.changeAccess(action));
    else store.updateAccess(action);
  }
  if (page && !["access", "activity"].includes(page)) return <Navigate to={adminBase} replace />;
  if (!directory || data.loading || data.error) return <DataProblem {...data} />;
  return <AdminPage key={page || "overview"} page={page} directory={directory} save={save} />;
}

function AdminPage({
  page,
  directory,
  save,
}: {
  page?: string;
  directory: AccessDirectory;
  save: (action: AccessChange) => Promise<void>;
}) {
  const [editing, setEditing] = useState<AccessProfile | "new" | null>(null);
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const filtered = directory.profiles.filter(
    (profile) =>
      (role === "all" || role === profile.role) &&
      (status === "all" || status === profile.status) &&
      `${profile.name} ${profile.email}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  function open(profile: AccessProfile | "new" | null) {
    setEditing(profile);
    setError("");
    setNotice("");
  }
  async function run(action: AccessChange, success: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await save(action);
      setEditing(null);
      setNotice(success);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const target = editing !== "new" && editing ? editing : null;
    void run(
      {
        type: target ? "edit" : "create",
        email: target?.email || String(form.get("email")),
        name: String(form.get("name")),
        role: form.get("role") as AccessProfile["role"],
      },
      target ? "Access profile updated." : "Access profile added.",
    );
  }
  const counts = {
    active: directory.profiles.filter((p) => p.status === "active").length,
    suspended: directory.profiles.filter((p) => p.status === "suspended").length,
  };
  return (
    <>
      <Heading
        eyebrow="PLATFORM ADMINISTRATION"
        title={
          page === "access"
            ? "Access directory"
            : page === "activity"
              ? "Account activity"
              : "Administration overview"
        }
        detail={
          page === "activity"
            ? "Review changes to access profiles and see who recorded them."
            : "Manage access profiles and review account changes. Academic work stays in the academic dashboards."
        }
        action={
          page === "activity" ? undefined : page === "access" ? (
            <button
              className="button button-primary"
              onClick={() => open("new")}
              disabled={busy || editing === "new"}
            >
              <Plus size={17} /> Add access profile
            </button>
          ) : (
            <Link className="button button-primary" to={`${adminBase}/access`}>
              Manage access <ArrowRight size={17} />
            </Link>
          )
        }
      />
      {!page && (
        <div className="stats-grid">
          <Stat
            label="Access profiles"
            value={directory.profiles.length}
            icon={<UsersRound size={20} />}
          />
          <Stat label="Active profiles" value={counts.active} icon={<UserCheck size={20} />} />
          <Stat
            label="Suspended profiles"
            value={counts.suspended}
            icon={<ShieldCheck size={20} />}
          />
        </div>
      )}
      <ActionNote error={error} notice={notice} />
      {page === "access" ? (
        <>
          {editing && (
            <section
              className="panel action-panel governance-note"
              aria-labelledby="access-form-title"
            >
              <h2 id="access-form-title">
                {editing === "new" ? "Add access profile" : "Edit access profile"}
              </h2>
              <p>
                {isConnected
                  ? "An access profile assigns a role. Account verification and sign-in are handled by the authentication service."
                  : "Use test information only. This profile does not create credentials or send an invitation."}
              </p>
              <form
                className="form-stack"
                onSubmit={submit}
                key={editing === "new" ? "new" : editing.email}
              >
                <div className="form-grid">
                  <label>
                    Full name
                    <input
                      name="name"
                      autoFocus
                      required
                      maxLength={120}
                      defaultValue={editing === "new" ? "" : editing.name}
                    />
                  </label>
                  <label>
                    Email address
                    <input
                      name="email"
                      type="email"
                      required
                      maxLength={254}
                      readOnly={editing !== "new"}
                      defaultValue={editing === "new" ? "" : editing.email}
                      placeholder="name@example.test"
                    />
                  </label>
                </div>
                <label>
                  Assigned role
                  <select name="role" defaultValue={editing === "new" ? "student" : editing.role}>
                    {managedRoles.map((item) => (
                      <option value={item} key={item}>
                        {roleInfo[item].label}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="form-actions">
                  <button
                    className="button button-outline"
                    type="button"
                    disabled={busy}
                    onClick={() => open(null)}
                  >
                    Cancel
                  </button>
                  <button className="button button-primary" disabled={busy}>
                    {busy ? "Saving…" : "Save access profile"}
                  </button>
                </div>
              </form>
            </section>
          )}
          <section className="panel project-list">
            <div className="list-head governance-list-head">
              <div>
                <h2>Profiles</h2>
                <p>
                  {filtered.length} of {directory.profiles.length} profiles
                </p>
              </div>
              <div className="list-tools governance-tools">
                <label className="search-input">
                  <Search size={17} />
                  <input
                    aria-label="Search access profiles"
                    placeholder="Name or email"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </label>
                <select
                  aria-label="Filter profiles by role"
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                >
                  <option value="all">All roles</option>
                  {managedRoles.map((item) => (
                    <option value={item} key={item}>
                      {roleInfo[item].label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter profiles by status"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
            </div>
            {filtered.length ? (
              <ul className="governance-list">
                {filtered.map((profile) => (
                  <li key={profile.email}>
                    <div>
                      <strong>{profile.name}</strong>
                      <small>
                        {profile.email} · {roleInfo[profile.role].label}
                      </small>
                    </div>
                    <span
                      className={`status ${profile.status === "suspended" ? "status-revision" : ""}`}
                    >
                      <span />
                      {profile.status === "active" ? "Active" : "Suspended"}
                    </span>
                    <div className="form-actions">
                      <button
                        type="button"
                        disabled={busy}
                        className="button button-outline"
                        onClick={() => open(profile)}
                      >
                        <Pencil size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        className="button button-outline"
                        onClick={() => {
                          const next = profile.status === "active" ? "suspended" : "active";
                          if (
                            next === "suspended" &&
                            !window.confirm(`Suspend access for ${profile.email}?`)
                          )
                            return;
                          void run(
                            { type: "status", email: profile.email, status: next },
                            next === "suspended" ? "Access suspended." : "Access restored.",
                          );
                        }}
                      >
                        {profile.status === "active" ? "Suspend" : "Restore"}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty
                title={
                  directory.profiles.length ? "No matching profiles" : "No access profiles yet"
                }
                detail={
                  directory.profiles.length
                    ? "Change the search or filters."
                    : "Add an access profile to assign a role and track its activity."
                }
              />
            )}
          </section>
        </>
      ) : (
        <section className="panel project-list">
          <div className="list-head">
            <div>
              <h2>{page ? "Access log" : "Recent access activity"}</h2>
              <p>{directory.activity.length} recorded changes</p>
            </div>
            {!page && (
              <Link className="text-link" to={`${adminBase}/activity`}>
                View log <ArrowRight size={16} />
              </Link>
            )}
          </div>
          {directory.activity.length ? (
            <ul className="governance-list">
              {(page ? directory.activity : directory.activity.slice(0, 5)).map((event) => (
                <li key={event.id}>
                  <span className="tile-icon">
                    <Activity size={19} />
                  </span>
                  <div>
                    <strong>{event.label}</strong>
                    <small>
                      {event.email} · by {event.actor}
                    </small>
                  </div>
                  <time dateTime={event.date}>{dateTime(event.date)} EAT</time>
                </li>
              ))}
            </ul>
          ) : (
            <Empty
              title="No access changes recorded"
              detail="New profiles, updates, suspensions and restorations will appear here."
            />
          )}
        </section>
      )}
    </>
  );
}
const exportStages = (projects: CollegeProject[]) => {
  const rows = stageTotals(projects).map(({ stage, total }) => `${stages[stage]},${total}`);
  const url = URL.createObjectURL(
    new Blob([`Stage,Projects\r\n${rows.join("\r\n")}`], { type: "text/csv;charset=utf-8" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "mwu-computing-stage-totals.csv";
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
};
export function DeanDashboard({ page }: { page?: string }) {
  const store = useStore();
  const data = useManagementData(governanceApi.deanOverview);
  const overview = isConnected ? data.remote : store.deanOverview;
  async function save(action: FollowUpAction) {
    if (isConnected) data.setRemote(await governanceApi.changeFollowUps(action));
    else store.updateFollowUps(action);
  }
  if (page && !["pipeline", "follow-ups"].includes(page)) return <Navigate to={deanBase} replace />;
  if (!overview || data.loading || data.error) return <DataProblem {...data} />;
  return <DeanPage key={page || "overview"} page={page} overview={overview} save={save} />;
}
function DeanPage({
  page,
  overview,
  save,
}: {
  page?: string;
  overview: DeanOverview;
  save: (action: FollowUpAction) => Promise<void>;
}) {
  const { projects, followUps } = overview;
  const [params] = useSearchParams();
  const [projectId, setProjectId] = useState(params.get("project") || "");
  const [note, setNote] = useState("");
  const [priority, setPriority] = useState<FollowUp["priority"]>("routine");
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState("all");
  const [status, setStatus] = useState("all");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const filtered = projects.filter(
    (project) =>
      (stage === "all" || stage === project.status) &&
      project.title.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const schedule = projects
    .filter((project) => project.status === "scheduled" && project.defense)
    .sort((a, b) => a.defense!.date.localeCompare(b.defense!.date));
  const open = followUps.filter((item) => item.status === "open");
  async function run(action: FollowUpAction, success: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await save(action);
      if (action.type === "add") {
        setNote("");
        setPriority("routine");
      }
      setNotice(success);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Heading
        eyebrow="COLLEGE OF COMPUTING"
        title={
          page === "pipeline"
            ? "College project pipeline"
            : page === "follow-ups"
              ? "Academic follow-ups"
              : "Dean’s overview"
        }
        detail={
          page === "follow-ups"
            ? "Keep an internal record of academic follow-ups for submitted Computing projects. Notes do not change a project’s stage or grade."
            : "Monitor submitted Computing projects, review-team coverage, and scheduled defenses without opening student records or grades."
        }
        action={
          page === "follow-ups" ? undefined : (
            <button
              type="button"
              className="button button-primary"
              disabled={!(page === "pipeline" ? filtered : projects).length}
              onClick={() => exportStages(page === "pipeline" ? filtered : projects)}
            >
              <Download size={17} /> Export stage totals
            </button>
          )
        }
      />
      {!page && (
        <>
          <div className="stats-grid">
            <Stat
              label="Submitted projects"
              value={projects.length}
              icon={<FolderKanban size={20} />}
            />
            <Stat
              label="Defenses scheduled"
              value={schedule.length}
              icon={<CalendarDays size={20} />}
            />
            <Stat label="Open follow-ups" value={open.length} icon={<ClipboardList size={20} />} />
          </div>
          <div className="governance-grid">
            <section className="panel action-panel">
              <div className="governance-heading">
                <span className="tile-icon">
                  <BarChart3 size={21} />
                </span>
                <h2>Project stages</h2>
              </div>
              {projects.length ? (
                <dl className="evidence-chart governance-chart">
                  {stageTotals(projects).map(({ stage, total }) => (
                    <div key={stage}>
                      <dt>{stages[stage]}</dt>
                      <dd>
                        <span className="evidence-track" aria-hidden="true">
                          <span style={{ width: `${(total / projects.length) * 100}%` }} />
                        </span>
                        <strong>{total}</strong>
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <Empty
                  title="No submitted projects"
                  detail="The pipeline fills as students submit Computing proposals."
                />
              )}
              <Link className="text-link" to={`${deanBase}/pipeline`}>
                Open project pipeline <ArrowRight size={16} />
              </Link>
            </section>
            <section className="panel action-panel">
              <div className="governance-heading">
                <span className="tile-icon">
                  <CalendarDays size={21} />
                </span>
                <h2>Defense schedule</h2>
              </div>
              {schedule.length ? (
                <ul className="governance-schedule">
                  {schedule.slice(0, 5).map((project) => (
                    <li key={project.id}>
                      <strong>{project.title}</strong>
                      <small>
                        {dateTime(project.defense!.date)} EAT · {project.defense!.room}
                      </small>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty
                  title="No defenses scheduled"
                  detail="Defenses appear here once scheduled by the coordinator."
                />
              )}
              <Link className="text-link" to={`${deanBase}/follow-ups`}>
                Manage academic follow-ups <ArrowRight size={16} />
              </Link>
            </section>
          </div>
        </>
      )}
      {page === "pipeline" && (
        <section className="panel project-list">
          <div className="list-head governance-list-head">
            <div>
              <h2>Submitted projects</h2>
              <p>
                {filtered.length} of {projects.length} projects
              </p>
            </div>
            <div className="list-tools governance-tools">
              <label className="search-input">
                <Search size={17} />
                <input
                  aria-label="Search Computing projects"
                  placeholder="Project title"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              <select
                aria-label="Filter Computing projects by stage"
                value={stage}
                onChange={(event) => setStage(event.target.value)}
              >
                <option value="all">All stages</option>
                {stageTotals(projects).map(({ stage }) => (
                  <option value={stage} key={stage}>
                    {stages[stage]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {filtered.length ? (
            <ul className="governance-list">
              {filtered.map((project) => (
                <li key={project.id}>
                  <div>
                    <strong>{project.title}</strong>
                    <small>
                      {project.assigned ? "Review team assigned" : "Review team incomplete"}
                      {project.defense &&
                        ` · ${dateTime(project.defense.date)} EAT · ${project.defense.room}`}
                    </small>
                  </div>
                  <Status stage={project.status} />
                  <Link
                    className="button button-outline"
                    to={`${deanBase}/follow-ups?project=${encodeURIComponent(project.id)}`}
                  >
                    Add follow-up
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty
              title={projects.length ? "No matching projects" : "No submitted projects"}
              detail={
                projects.length
                  ? "Change the search or stage filter."
                  : "Computing projects will appear after a proposal is submitted."
              }
            />
          )}
        </section>
      )}
      {page === "follow-ups" && (
        <>
          <ActionNote error={error} notice={notice} />
          <section className="panel action-panel governance-note">
            <div className="governance-heading">
              <span className="tile-icon">
                <Landmark size={20} />
              </span>
              <h2>Record a follow-up</h2>
            </div>
            {projects.length ? (
              <form
                className="form-stack"
                onSubmit={(event) => {
                  event.preventDefault();
                  void run({ type: "add", projectId, note, priority }, "Follow-up recorded.");
                }}
              >
                <div className="form-grid">
                  <label>
                    Computing project
                    <select
                      required
                      value={projectId}
                      onChange={(event) => setProjectId(event.target.value)}
                    >
                      <option value="">Choose a submitted project</option>
                      {projects.map((project) => (
                        <option value={project.id} key={project.id}>
                          {project.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Priority
                    <select
                      value={priority}
                      onChange={(event) => setPriority(event.target.value as FollowUp["priority"])}
                    >
                      <option value="routine">Routine</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </label>
                </div>
                <label>
                  Follow-up note
                  <textarea
                    required
                    maxLength={1200}
                    rows={3}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Record the issue and the next action. Avoid personal information."
                  />
                </label>
                <button className="button button-primary" disabled={busy}>
                  <Plus size={17} /> {busy ? "Saving…" : "Save follow-up"}
                </button>
              </form>
            ) : (
              <p>Submit a Computing project before adding a follow-up.</p>
            )}
          </section>
          <section className="panel project-list">
            <div className="list-head governance-list-head">
              <div>
                <h2>Follow-up history</h2>
                <p>
                  {open.length} open · {followUps.length} total
                </p>
              </div>
              <div className="list-tools">
                <select
                  aria-label="Filter follow-ups by status"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  <option value="all">All statuses</option>
                  <option value="open">Open</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
            </div>
            {followUps.some((item) => status === "all" || item.status === status) ? (
              <ul className="governance-list">
                {followUps
                  .filter((item) => status === "all" || item.status === status)
                  .map((item) => (
                    <li key={item.id}>
                      <div>
                        <strong>
                          {projects.find((project) => project.id === item.projectId)?.title ||
                            "Computing project"}
                        </strong>
                        <small>
                          {dateTime(item.createdAt)} EAT ·{" "}
                          {item.priority === "urgent" ? "Urgent" : "Routine"} priority
                        </small>
                        <p className="preline">{item.note}</p>
                      </div>
                      <span className={`status ${item.status === "open" ? "status-revision" : ""}`}>
                        <span />
                        {item.status === "open" ? "Open" : "Resolved"}
                      </span>
                      <button
                        className="button button-outline"
                        disabled={busy}
                        onClick={() =>
                          void run(
                            {
                              type: "status",
                              id: item.id,
                              status: item.status === "open" ? "resolved" : "open",
                            },
                            item.status === "open" ? "Follow-up resolved." : "Follow-up reopened.",
                          )
                        }
                      >
                        {item.status === "open" ? "Mark resolved" : "Reopen"}
                      </button>
                    </li>
                  ))}
              </ul>
            ) : (
              <Empty
                title="No follow-ups to show"
                detail={
                  followUps.length
                    ? "Try a different status filter."
                    : "Records will appear here as you add follow-ups."
                }
              />
            )}
          </section>
        </>
      )}
    </>
  );
}
