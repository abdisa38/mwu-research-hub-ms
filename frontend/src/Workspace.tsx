import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  Link,
  NavLink,
  Navigate,
  Outlet,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router";
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Download,
  FileText,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Network,
  Plus,
  Search,
  Sparkles,
  Upload,
  UsersRound,
  X,
} from "lucide-react";
import { useStore } from "./App";
import { Brand, roleIcons } from "./Public";
import { AdminDashboard, DeanDashboard, governanceModules } from "./Governance.tsx";
import { api, isConnected, previewUser, roleInfo, roles, rubric, stages } from "./model";
import type { Action, Attachment, Project, ProjectRole, Role, Stage } from "./model";

const modules = {
  student: [
    { key: "projects", name: "My projects", icon: FolderKanban },
    { key: "submissions", name: "Submissions & feedback", icon: FileText },
  ],
  supervisor: [
    { key: "reviews", name: "Review queue", icon: ClipboardCheck },
    { key: "advisees", name: "Assigned projects", icon: UsersRound },
  ],
  coordinator: [
    { key: "assignments", name: "Assignments", icon: Network },
    { key: "defenses", name: "Defense schedule", icon: CalendarDays },
    { key: "reports", name: "Project reports", icon: Archive },
  ],
  evaluator: [
    { key: "evaluations", name: "Evaluation queue", icon: ClipboardCheck },
    { key: "results", name: "Recorded evaluations", icon: CheckCircle2 },
  ],
  ...governanceModules,
};
const introduction = {
  student: {
    title: "Your final-year project",
    text: "Build your proposal, keep track of reviews, and get ready for your defense.",
    section: "Your projects",
  },
  supervisor: {
    title: "Supervision workspace",
    text: "Review incoming work, provide actionable feedback, and prepare your advisees for defense.",
    section: "Needs your review",
  },
  coordinator: {
    title: "Department coordination",
    text: "Assign staff, schedule defenses, and monitor your project pipeline.",
    section: "Submitted projects",
  },
  evaluator: {
    title: "Defense evaluation",
    text: "Review assigned reports and record rubric-based assessments after each defense.",
    section: "Upcoming assessments",
  },
};
const steps: { label: string; stages: Stage[] }[] = [
  { label: "Proposal", stages: ["draft", "submitted", "revision"] },
  { label: "Development", stages: ["approved", "final-submitted", "report-revision"] },
  { label: "Defense", stages: ["defense-ready", "scheduled"] },
  { label: "Completion", stages: ["evaluated", "archived"] },
];
const links = {
  student: "projects",
  supervisor: "reviews",
  coordinator: "assignments",
  evaluator: "evaluations",
};
function belongs(p: Project, page: string) {
  switch (page) {
    case "submissions":
      return p.status !== "draft";
    case "reviews":
      return ["submitted", "final-submitted"].includes(p.status);
    case "assignments":
      return !["scheduled", "evaluated", "archived"].includes(p.status);
    case "defenses":
      return ["defense-ready", "scheduled"].includes(p.status);
    case "evaluations":
      return p.status === "scheduled";
    case "results":
      return Boolean(p.evaluation);
    default:
      return true;
  }
}
const timeZone = "Africa/Addis_Ababa";
const dateTime = (date: string) =>
  new Intl.DateTimeFormat("en-ET", { dateStyle: "medium", timeStyle: "short", timeZone }).format(
    new Date(date),
  );
const toEthiopiaTime = (date: string) => new Date(`${date}+03:00`).toISOString();
const fromEthiopiaTime = (date: string) =>
  new Date(new Date(date).getTime() + 10800000).toISOString().slice(0, 16);
const todayInEthiopia = () => fromEthiopiaTime(new Date().toISOString());
const allowedFiles = ["pdf", "docx"];
function getFile(fields: FormData, required = false) {
  const file = fields.get("file");
  if (!(file instanceof File) || !file.size) {
    if (required) throw new Error("Choose a PDF or DOCX document.");
    return undefined;
  }
  if (
    !allowedFiles.includes(file.name.split(".").at(-1)?.toLowerCase() || "") ||
    file.size > 10 * 1024 * 1024
  )
    throw new Error("Choose a PDF or DOCX document under 10 MB.");
  return file;
}
function downloadBlob(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
function exportProjects(projects: Project[]) {
  const csv = (value: unknown) => {
    const text = String(value ?? "");
    const literal = /^\s*[=+@-]|^[\t\r\n]/.test(text) ? `'${text}` : text;
    return `"${literal.replaceAll('"', '""')}"`;
  };
  const rows = [
    ["Title", "Stage", "Supervisor", "Evaluator", "Defense time (UTC ISO)", "Venue", "Score / 100"],
    ...projects.map((p) => [
      p.title,
      stages[p.status],
      p.supervisor,
      p.evaluator,
      p.defense?.date,
      p.defense?.room,
      p.evaluation ? score(p) : "",
    ]),
  ];
  downloadBlob(
    new Blob(["\ufeff", rows.map((row) => row.map(csv).join(",")).join("\r\n")], {
      type: "text/csv;charset=utf-8",
    }),
    "mwu-project-report.csv",
  );
}
const score = (p: Project) => p.evaluation?.scores.reduce((total, n) => total + n, 0) ?? 0;

export function WorkspaceLayout() {
  const store = useStore();
  const { role } = useParams();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const [signoutError, setSignoutError] = useState("");
  const [previewError, setPreviewError] = useState("");
  const [busy, setBusy] = useState(false);
  if (store.loading && !store.user)
    return (
      <main className="shell section">
        <p role="status">Checking your workspace session…</p>
      </main>
    );
  if (!store.user)
    return (
      <Navigate
        to={`/login${role && roles.includes(role as Role) ? `?role=${role}` : ""}`}
        replace
      />
    );
  const { user } = store;
  if (role !== user.role) return <Navigate to={`/workspace/${user.role}`} replace />;
  const base = `/workspace/${role}`;
  const Icon = roleIcons[user.role];
  async function signOut() {
    setBusy(true);
    setSignoutError("");
    try {
      await store.signOut();
      navigate("/login");
    } catch (error) {
      setSignoutError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={`workspace workspace-${role}`}>
      <a className="skip-link" href="#workspace-content">
        Skip to workspace content
      </a>
      <aside id="workspace-sidebar" className={`workspace-sidebar ${menu ? "workspace-open" : ""}`}>
        <Brand />
        <div className="workspace-role">
          <span className="tile-icon">
            <Icon size={19} />
          </span>
          <span>
            <strong>{roleInfo[user.role].label}</strong>
            <small>Project workspace</small>
          </span>
        </div>
        <nav
          className="workspace-nav"
          aria-label="Workspace navigation"
          onClick={() => setMenu(false)}
        >
          <span>WORKSPACE</span>
          <NavLink to={base} end>
            <LayoutDashboard size={19} /> Overview
          </NavLink>
          {modules[user.role].map(({ key, name, icon: NavIcon }) => (
            <NavLink to={`${base}/${key}`} key={key}>
              <NavIcon size={19} /> {name}
            </NavLink>
          ))}
          <span>RESEARCH</span>
          <Link to="/research">
            <BookOpen size={19} /> Research resources{" "}
            <ArrowUpRight className="nav-external" size={14} />
          </Link>
          <Link to="/assistant">
            <Sparkles size={19} /> AI assistant <ArrowUpRight className="nav-external" size={14} />
          </Link>
        </nav>
        <div className="sidebar-foot">
          <Link to="/">
            <ArrowLeft size={17} /> Back to homepage
          </Link>
          <button className="button button-outline" disabled={busy} onClick={signOut}>
            <LogOut size={16} /> {busy ? "Signing out…" : "Sign out"}
          </button>
          {signoutError && (
            <small className="form-error" role="alert">
              {signoutError}
            </small>
          )}
        </div>
      </aside>
      <div className="workspace-main">
        <header className="workspace-header">
          <button
            className="icon-button workspace-menu"
            aria-label={menu ? "Close workspace menu" : "Open workspace menu"}
            aria-expanded={menu}
            aria-controls="workspace-sidebar"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
          <span className="breadcrumbs">
            Workspace <ChevronRight size={15} /> <strong>{roleInfo[user.role].label}</strong>
          </span>
          <div className="workspace-user">
            <span>{user.name}</span>
            <span className="avatar" aria-hidden="true">
              {user.name
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0])
                .join("")}
            </span>
          </div>
        </header>
        <main id="workspace-content" className="workspace-content">
          {!isConnected && (
            <div className="preview-bar">
              <span>
                <strong>Frontend preview</strong> · Records are temporary. No university data is
                loaded.
              </span>
              <label>
                Preview as{" "}
                <select
                  aria-label="Switch role preview"
                  value={user.role}
                  onChange={(event) => {
                    setPreviewError("");
                    try {
                      const next = store.preview(event.target.value as Role);
                      navigate(`/workspace/${next.role}`);
                      setMenu(false);
                    } catch (error) {
                      setPreviewError((error as Error).message);
                    }
                  }}
                >
                  {roles.map((r) => (
                    <option value={r} key={r}>
                      {roleInfo[r].label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          {previewError && (
            <p className="form-error detail-feedback" role="alert">
              {previewError}
            </p>
          )}
          {store.loadError && (
            <div className="inline-note" role="alert">
              <span>{store.loadError}</span>
              <button className="button button-outline" onClick={() => void store.refresh()}>
                Retry
              </button>
            </div>
          )}
          {store.loading ? (
            <div className="panel empty" role="status">
              <Clock3 size={25} /> Loading projects…
            </div>
          ) : (
            <Outlet />
          )}
        </main>
      </div>
    </div>
  );
}
function Badge({ status }: { status: Stage }) {
  return (
    <span className={`status status-${status}`}>
      <span />
      {stages[status]}
    </span>
  );
}

export function Dashboard() {
  const { role, page } = useParams();
  if (role === "admin") return <AdminDashboard page={page} />;
  if (role === "dean") return <DeanDashboard page={page} />;
  return <DashboardPage key={`${role}/${page || ""}`} role={role as ProjectRole} page={page} />;
}
function DashboardPage({ role: r, page }: { role: ProjectRole; page?: string }) {
  const [searchParams, updateParams] = useSearchParams();
  const { projects } = useStore();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const base = `/workspace/${r}`;
  const intro = introduction[r];
  const sub = modules[r].find((m) => m.key === page);
  if (page && !sub) return <Navigate to={base} replace />;
  const selected = searchParams.get("project");
  const project = projects.find((item) => item.id === selected);
  const open = (id?: string) => updateParams(id ? { project: id } : {});
  const primary = projects.filter((p) => belongs(p, page || links[r]));
  const visible = primary.filter(
    (p) =>
      (status === "all" || status === p.status) &&
      `${p.title} ${p.studentName}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const stats =
    r === "student"
      ? [
          { label: "My projects", count: projects.length, icon: FolderKanban },
          {
            label: "Awaiting review",
            count: projects.filter((p) => ["submitted", "final-submitted"].includes(p.status))
              .length,
            icon: Clock3,
          },
          {
            label: "Defenses scheduled",
            count: projects.filter((p) => p.status === "scheduled").length,
            icon: CalendarDays,
          },
        ]
      : r === "supervisor"
        ? [
            { label: "Assigned projects", count: projects.length, icon: UsersRound },
            { label: "Waiting for review", count: primary.length, icon: ClipboardCheck },
            {
              label: "Revision requested",
              count: projects.filter((p) => ["revision", "report-revision"].includes(p.status))
                .length,
              icon: FileText,
            },
          ]
        : r === "coordinator"
          ? [
              { label: "Submitted projects", count: projects.length, icon: FolderKanban },
              {
                label: "Needs assignment",
                count: projects.filter((p) => !p.supervisor || !p.evaluator).length,
                icon: Network,
              },
              {
                label: "Defenses scheduled",
                count: projects.filter((p) => p.status === "scheduled").length,
                icon: CalendarDays,
              },
            ]
          : [
              { label: "Assigned projects", count: projects.length, icon: FolderKanban },
              { label: "Awaiting evaluation", count: primary.length, icon: ClipboardCheck },
              {
                label: "Evaluations recorded",
                count: projects.filter((p) => p.evaluation).length,
                icon: CheckCircle2,
              },
            ];
  return (
    <>
      {selected ? (
        <>
          <button className="text-link back-button" onClick={() => open()}>
            <ArrowLeft size={17} /> Back to {sub?.name.toLowerCase() || "overview"}
          </button>
          {selected === "new" && r === "student" ? (
            <ProjectDetail key="new" role={r} onCreated={open} />
          ) : project ? (
            <ProjectDetail key={project.id} role={r} project={project} onCreated={open} />
          ) : (
            <div className="panel empty">
              <FolderKanban size={24} />
              <h2>Project unavailable</h2>
              <p>This project is not available in your current workspace.</p>
            </div>
          )}
        </>
      ) : (
        <>
          <header className={`dashboard-intro ${sub ? "dashboard-subpage" : ""}`}>
            <div>
              <div className="eyebrow">
                <span className="accent-line" /> {roleInfo[r].label.toUpperCase()} WORKSPACE
              </div>
              <h1>{sub ? sub.name : intro.title}</h1>
              <p>{sub ? describer(sub.key) : intro.text}</p>
            </div>
            {r === "student" && page !== "submissions" && (
              <button className="button button-primary" onClick={() => open("new")}>
                <Plus size={18} /> New project
              </button>
            )}
            {page === "reports" && (
              <button
                className="button button-primary"
                onClick={() => exportProjects(visible)}
                disabled={!visible.length}
              >
                <Download size={17} /> Export CSV
              </button>
            )}
          </header>
          {!sub && (
            <div className="stats-grid">
              {stats.map(({ label, count, icon: Icon }) => (
                <div className="panel stat" key={label}>
                  <span className="tile-icon">
                    <Icon size={21} />
                  </span>
                  <div>
                    <strong>{count}</strong>
                    <small>{label}</small>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="panel project-list">
            <div className="list-head">
              <div>
                <h2>{sub ? "Projects" : intro.section}</h2>
                <p>
                  {primary.length} {primary.length === 1 ? "project" : "projects"}
                </p>
              </div>
              <div className="list-tools">
                <label className="search-input">
                  <Search size={17} />
                  <input
                    aria-label="Search projects"
                    placeholder="Search projects"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </label>
                <select
                  aria-label="Filter by project stage"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  <option value="all">All stages</option>
                  {Object.entries(stages).map(([key, name]) => (
                    <option key={key} value={key}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {visible.length ? (
              <div className="projects">
                {visible.map((p) => (
                  <button key={p.id} className="project-row" onClick={() => open(p.id)}>
                    <span className="tile-icon">
                      <FileText size={19} />
                    </span>
                    <span>
                      <strong>{p.title}</strong>
                      <small>
                        {p.defense
                          ? `${dateTime(p.defense.date)} EAT · ${p.defense.room}`
                          : r === "student"
                            ? p.supervisor
                              ? "Supervisor assigned"
                              : "Awaiting supervisor assignment"
                            : p.studentName}
                      </small>
                    </span>
                    <Badge status={p.status} />
                    <ChevronRight size={18} className="row-arrow" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="empty">
                <span className="tile-icon">
                  <FolderKanban size={24} />
                </span>
                <h3>{primary.length ? "No matching projects" : "Nothing here yet"}</h3>
                <p>
                  {primary.length
                    ? "Try a different search or clear the filters."
                    : emptyCopy(r, page)}
                </p>
                {primary.length > 0 && (
                  <button
                    className="button button-outline"
                    onClick={() => {
                      setQuery("");
                      setStatus("all");
                    }}
                  >
                    Clear filters
                  </button>
                )}
                {!primary.length && r === "student" && page !== "submissions" && (
                  <button className="button button-outline" onClick={() => open("new")}>
                    <Plus size={16} /> Create a project
                  </button>
                )}
              </div>
            )}
          </div>
          {!sub && (
            <div className="workspace-links">
              <Link
                to={r === "student" ? "/assistant" : `${base}/${modules[r].at(-1)?.key}`}
                className="panel workspace-link"
              >
                <span className="tile-icon">
                  {r === "student" ? <Sparkles size={22} /> : <ArrowRight size={22} />}
                </span>
                <span>
                  <strong>
                    {r === "student" ? "Research assistant" : modules[r].at(-1)?.name}
                  </strong>
                  <small>
                    {r === "student"
                      ? "Get support with your topic or research plan"
                      : "Open this workspace module"}
                  </small>
                </span>
                <ArrowUpRight size={18} />
              </Link>
              <Link to="/research" className="panel workspace-link">
                <span className="tile-icon">
                  <BookOpen size={22} />
                </span>
                <span>
                  <strong>Research resources</strong>
                  <small>Discover scholarly sources and datasets</small>
                </span>
                <ArrowUpRight size={18} />
              </Link>
            </div>
          )}
        </>
      )}
    </>
  );
}
function describer(page: string) {
  const data: Record<string, string> = {
    projects: "Draft and track your final-year work.",
    submissions: "Find submitted work and read review notes.",
    reviews: "Review submitted proposals and final reports.",
    advisees: "Track all projects assigned to you.",
    assignments: "Match submitted projects with a supervisor and evaluator.",
    defenses: "Schedule approved defenses and check venues and times.",
    reports: "Filter projects and download the visible records as CSV.",
    evaluations: "Open a scheduled defense to score it using the rubric.",
    results: "View completed assessments and feedback.",
  };
  return data[page];
}
function emptyCopy(role: Role, page?: string) {
  if (role === "student")
    return page === "submissions"
      ? "Submitted proposals and their feedback will appear here."
      : "Start a proposal to add your first project.";
  if (role === "supervisor")
    return "Projects will appear after the coordinator assigns you as supervisor.";
  if (role === "evaluator")
    return page === "results"
      ? "Recorded evaluations will appear here."
      : "Your assigned, scheduled defenses will appear here.";
  return page === "defenses"
    ? "Projects appear here when their supervisors mark them ready for defense."
    : "Student projects appear after the proposal is submitted.";
}

function ProjectDetail({
  role,
  project: p,
  onCreated,
}: {
  role: Role;
  project?: Project;
  onCreated: (id: string) => void;
}) {
  const store = useStore();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [draftMode, setDraftMode] = useState(!p || ["draft", "revision"].includes(p.status));
  const [scores, setScores] = useState<string[]>(rubric.map(() => ""));
  async function run(makeAction: () => Action, success: string) {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const updated = await store.change(p?.id, makeAction());
      if (!p) onCreated(updated.id);
      else setNotice(success);
      if (updated.status === "submitted") setDraftMode(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const onForm =
    (action: (fields: FormData) => Action, success: string) =>
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      void run(() => action(fields), success);
    };
  const text = (f: FormData, key: string) => String(f.get(key) || "").trim();
  const progress = p ? steps.findIndex((step) => step.stages.includes(p.status)) : 0;
  function attachment(item: Attachment | undefined) {
    return item && p ? (
      <div className="attachment">
        <FileText size={18} />
        <span>{item.name}</span>
        {item.file ? (
          <button
            className="button button-outline"
            onClick={() => {
              if (item.file) downloadBlob(item.file, item.name);
            }}
          >
            <Download size={15} /> Download
          </button>
        ) : item.id ? (
          <a
            className="button button-outline"
            href={api.file(p.id, item.id)}
            target="_blank"
            rel="noreferrer"
          >
            <Download size={15} /> Download
          </a>
        ) : null}
      </div>
    ) : null;
  }
  return (
    <>
      <header className="dashboard-intro dashboard-subpage">
        <div>
          <div className="eyebrow">
            <span className="accent-line" /> PROJECT DETAILS
          </div>
          <h1>{p?.title || "Create a project proposal"}</h1>
          <p>
            {p ? `Student: ${p.studentName}` : "Save your idea as a draft or submit it for review."}
          </p>
        </div>
        {p && <Badge status={p.status} />}
      </header>
      {p && (
        <div className="panel project-steps" aria-label="Project progress">
          {steps.map((step, i) => (
            <div
              className={i <= progress ? "reached" : ""}
              key={step.label}
              aria-current={i === progress ? "step" : undefined}
            >
              <span>{i < progress ? <CheckCircle2 size={16} /> : `0${i + 1}`}</span>
              {step.label}
            </div>
          ))}
        </div>
      )}
      {error && (
        <p className="form-error detail-feedback" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="inline-note detail-feedback" role="status">
          <CheckCircle2 size={17} /> {notice}
        </p>
      )}
      <div className={`detail-grid ${!p ? "detail-new" : ""}`}>
        <div className="detail-main">
          {role === "student" && draftMode && (!p || ["draft", "revision"].includes(p.status)) ? (
            <ActionPanel title={p ? "Edit your proposal" : "Project proposal"}>
              <form
                className="form-stack"
                onSubmit={(event) => {
                  event.preventDefault();
                  const fields = new FormData(event.currentTarget);
                  const send =
                    (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ===
                    "submit";
                  void run(
                    () => {
                      const title = text(fields, "title");
                      const summary = text(fields, "summary");
                      const file = getFile(fields);
                      if (title.length < 5 || summary.length < 20)
                        throw new Error(
                          "Use at least five characters for the title and twenty for the summary.",
                        );
                      if (send && !file && !p?.proposal)
                        throw new Error("Attach your proposal before submitting it for review.");
                      return { type: "draft", title, summary, file, submit: send };
                    },
                    send ? "Proposal submitted for review." : "Draft saved.",
                  );
                }}
              >
                <label>
                  Project title
                  <input
                    name="title"
                    required
                    minLength={5}
                    maxLength={150}
                    defaultValue={p?.title}
                    placeholder="A clear, specific project title"
                  />
                </label>
                <label>
                  Project summary
                  <textarea
                    name="summary"
                    required
                    minLength={20}
                    maxLength={4000}
                    rows={5}
                    defaultValue={p?.summary}
                    placeholder="Describe the problem, approach, and expected outcome"
                  />
                </label>
                <label>
                  Proposal document <FileInput />
                </label>
                <div className="form-actions">
                  <button className="button button-outline" value="draft" disabled={busy}>
                    Save draft
                  </button>
                  <button className="button button-primary" value="submit" disabled={busy}>
                    Submit proposal <ArrowRight size={17} />
                  </button>
                </div>
              </form>
            </ActionPanel>
          ) : (
            p && (
              <ActionPanel title="Project summary">
                <p className="preline">{p.summary}</p>
              </ActionPanel>
            )
          )}
          {p && (p.proposal || p.report) && (
            <ActionPanel title="Documents">
              {attachment(p.proposal)}
              {attachment(p.report)}
            </ActionPanel>
          )}
          {p && role === "student" && ["approved", "report-revision"].includes(p.status) && (
            <ActionPanel
              title={p.status === "approved" ? "Submit final report" : "Resubmit final report"}
            >
              <p>Attach your completed report to send it to your supervisor.</p>
              <form
                className="form-stack"
                onSubmit={onForm(
                  (f) => ({ type: "report", file: getFile(f, true)! }),
                  "Final report submitted.",
                )}
              >
                <label>
                  Report document <FileInput required />
                </label>
                <button disabled={busy} className="button button-primary">
                  <Upload size={17} /> Submit final report
                </button>
              </form>
            </ActionPanel>
          )}
          {p && role === "supervisor" && ["submitted", "final-submitted"].includes(p.status) && (
            <ActionPanel
              title={p.status === "submitted" ? "Review proposal" : "Review final report"}
            >
              <form
                className="form-stack"
                onSubmit={onForm((f) => {
                  const note = text(f, "note");
                  if (!note) throw new Error("Add review feedback before recording a decision.");
                  const positive = f.get("decision") === "accept";
                  return {
                    type: "review",
                    decision:
                      p.status === "final-submitted"
                        ? positive
                          ? "defense-ready"
                          : "report-revision"
                        : positive
                          ? "approved"
                          : "revision",
                    note,
                  };
                }, "Review recorded.")}
              >
                <label>
                  Review decision
                  <select name="decision">
                    <option value="revision">Request revision</option>
                    <option value="accept">
                      {p.status === "submitted" ? "Approve proposal" : "Mark ready for defense"}
                    </option>
                  </select>
                </label>
                <label>
                  Feedback
                  <textarea
                    name="note"
                    rows={4}
                    required
                    maxLength={2000}
                    placeholder="Enter specific feedback for the student"
                  />
                </label>
                <button className="button button-primary" disabled={busy}>
                  <ClipboardCheck size={17} /> Record review
                </button>
              </form>
            </ActionPanel>
          )}
          {p && role === "coordinator" && belongs(p, "assignments") && (
            <ActionPanel title="Assign the review team">
              <p>
                {isConnected
                  ? "Enter the email addresses of authorized staff accounts."
                  : "Use the role-preview emails below to test the handoff."}
              </p>
              <form
                className="form-stack"
                onSubmit={onForm(
                  (f) => ({
                    type: "assign",
                    supervisor: text(f, "supervisor").toLowerCase(),
                    evaluator: text(f, "evaluator").toLowerCase(),
                  }),
                  "Review team assigned.",
                )}
              >
                <div className="form-grid">
                  <label>
                    Supervisor email
                    <input
                      name="supervisor"
                      type="email"
                      defaultValue={
                        p.supervisor || (isConnected ? "" : previewUser("supervisor").email)
                      }
                      required
                    />
                  </label>
                  <label>
                    Evaluator email
                    <input
                      name="evaluator"
                      type="email"
                      defaultValue={
                        p.evaluator || (isConnected ? "" : previewUser("evaluator").email)
                      }
                      required
                    />
                  </label>
                </div>
                <button className="button button-primary" disabled={busy}>
                  <UsersRound size={17} /> Save assignments
                </button>
              </form>
            </ActionPanel>
          )}
          {p && role === "coordinator" && belongs(p, "defenses") && (
            <ActionPanel title={p.defense ? "Reschedule defense" : "Schedule defense"}>
              <p>Enter the time in East Africa Time (EAT, UTC+3).</p>
              <form
                className="form-stack"
                onSubmit={onForm((f) => {
                  const date = toEthiopiaTime(text(f, "date"));
                  const room = text(f, "room");
                  if (!room || Date.parse(date) <= Date.now())
                    throw new Error("Choose a future defense time and enter a venue.");
                  return { type: "schedule", date, room };
                }, "Defense schedule saved.")}
              >
                <div className="form-grid">
                  <label>
                    Date and time (EAT)
                    <input
                      name="date"
                      type="datetime-local"
                      min={todayInEthiopia()}
                      required
                      defaultValue={p.defense && fromEthiopiaTime(p.defense.date)}
                    />
                  </label>
                  <label>
                    Venue
                    <input
                      name="room"
                      maxLength={120}
                      required
                      defaultValue={p.defense?.room}
                      placeholder="Building and room"
                    />
                  </label>
                </div>
                <button className="button button-primary" disabled={busy}>
                  <CalendarDays size={17} /> Save defense schedule
                </button>
              </form>
            </ActionPanel>
          )}
          {p && role === "evaluator" && p.status === "scheduled" && (
            <ActionPanel title="Defense rubric">
              <p>
                Enter marks after assessing the project. This proposed rubric totals 100 points; it
                is not an official MWU grading policy.
              </p>
              <form
                className="form-stack"
                onSubmit={onForm((f) => {
                  const feedback = text(f, "feedback");
                  if (!feedback) throw new Error("Add assessment feedback.");
                  return { type: "evaluate", scores: scores.map(Number), feedback };
                }, "Evaluation recorded.")}
              >
                <div className="rubric">
                  {rubric.map((item, i) => (
                    <label key={item.label}>
                      {item.label}
                      <span>
                        <input
                          type="number"
                          required
                          min={0}
                          max={item.max}
                          value={scores[i]}
                          onChange={(event) =>
                            setScores((old) =>
                              old.map((n, j) => (i === j ? event.target.value : n)),
                            )
                          }
                          aria-label={item.label}
                        />{" "}
                        / {item.max}
                      </span>
                    </label>
                  ))}
                </div>
                <p className="rubric-total">
                  Total: {scores.reduce((sum, n) => sum + (Number(n) || 0), 0)} / 100
                </p>
                <label>
                  Assessment feedback
                  <textarea name="feedback" rows={4} maxLength={2000} required />
                </label>
                <button className="button button-primary" disabled={busy}>
                  <ClipboardCheck size={17} /> Record evaluation
                </button>
              </form>
            </ActionPanel>
          )}
          {p?.evaluation && (
            <ActionPanel title="Recorded evaluation">
              <div className="grade">
                <strong>
                  {score(p)}
                  <small> / 100</small>
                </strong>
                <p className="preline">{p.evaluation.feedback}</p>
              </div>
              <dl className="detail-list">
                {rubric.map((item, index) => (
                  <div key={item.label}>
                    <dt>{item.label}</dt>
                    <dd>
                      {p.evaluation?.scores[index]} / {item.max}
                    </dd>
                  </div>
                ))}
              </dl>
              {role === "coordinator" && p.status === "evaluated" && (
                <button
                  className="button button-outline"
                  disabled={busy}
                  onClick={() => {
                    if (
                      window.confirm(
                        "Archive this evaluated project? Its recorded result will remain available.",
                      )
                    )
                      void run(() => ({ type: "archive" }), "Project archived.");
                  }}
                >
                  <Archive size={17} /> Archive project
                </button>
              )}
            </ActionPanel>
          )}
        </div>
        {p && (
          <aside className="detail-side">
            <ActionPanel title="Project information">
              <dl className="detail-list">
                <div>
                  <dt>Supervisor</dt>
                  <dd>{p.supervisor || "Not assigned"}</dd>
                </div>
                <div>
                  <dt>Evaluator</dt>
                  <dd>{p.evaluator || "Not assigned"}</dd>
                </div>
                <div>
                  <dt>Defense</dt>
                  <dd>{p.defense ? `${dateTime(p.defense.date)} EAT` : "Not scheduled"}</dd>
                </div>
                {p.defense && (
                  <div>
                    <dt>Venue</dt>
                    <dd>{p.defense.room}</dd>
                  </div>
                )}
              </dl>
            </ActionPanel>
            <ActionPanel title="Project activity">
              <ol className="activity-list">
                {[...p.history].reverse().map((entry, i) => (
                  <li key={`${entry.date}-${i}`}>
                    <span />
                    <div>
                      <strong>{entry.label}</strong>
                      <small>{dateTime(entry.date)} EAT</small>
                      {entry.note && <p className="preline">{entry.note}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </ActionPanel>
          </aside>
        )}
      </div>
    </>
  );
}
function ActionPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel action-panel">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
function FileInput({ required }: { required?: boolean }) {
  return (
    <>
      <input type="file" name="file" accept=".pdf,.docx" required={required} />
      <small className="hint">PDF or DOCX · max. 10 MB</small>
    </>
  );
}
