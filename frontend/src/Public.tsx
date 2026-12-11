import { useState } from "react";
import type { FormEvent } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  ClipboardCheck,
  Eye,
  EyeOff,
  FolderKanban,
  GraduationCap,
  Landmark,
  Layers3,
  MapPin,
  Menu,
  Network,
  ShieldCheck,
  Sparkles,
  UsersRound,
  X,
} from "lucide-react";
import { useStore } from "./App";
import { api, isConnected, roleInfo, roles } from "./model";
import type { AuthFields, Role } from "./model";

export const roleIcons = {
  student: GraduationCap,
  supervisor: UsersRound,
  coordinator: Network,
  evaluator: ClipboardCheck,
  admin: ShieldCheck,
  dean: Landmark,
};
export const official = "https://www.mwu.edu.et/";
export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link
      className={`brand ${light ? "brand-light" : ""}`}
      to="/"
      aria-label="MWU Project Hub home"
    >
      <img width="44" height="44" src="/mwu-seal.webp" alt="" />
      <span>
        <strong>MWU Project Hub</strong>
        <small>Madda Walabu University</small>
      </span>
    </Link>
  );
}

export function PublicLayout() {
  const [menu, setMenu] = useState(false);
  const { user } = useStore();
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="site-header">
        <div className="shell header-inner">
          <Brand light />
          <button
            type="button"
            className="icon-button menu-toggle"
            aria-label={menu ? "Close menu" : "Open menu"}
            aria-expanded={menu}
            aria-controls="site-navigation"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
          <nav
            id="site-navigation"
            className={`site-nav ${menu ? "nav-open" : ""}`}
            aria-label="Main navigation"
            onClick={() => setMenu(false)}
          >
            <NavLink end to="/">
              Home
            </NavLink>
            <NavLink to="/about">About</NavLink>
            <NavLink to="/research">Research Resources</NavLink>
            <NavLink to="/assistant">AI Assistant</NavLink>
            <Link
              className="button button-primary nav-mobile-access"
              to={user ? `/workspace/${user.role}` : "/login"}
            >
              {user ? "Workspace" : "Sign in"} <ArrowRight size={16} />
            </Link>
          </nav>
          <Link
            className="button button-primary header-access"
            to={user ? `/workspace/${user.role}` : "/login"}
          >
            {user ? "My workspace" : "Sign in"} <ArrowRight size={16} />
          </Link>
        </div>
      </header>
      <main id="main-content">
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="shell">
          <div className="footer-main">
            <div>
              <Brand light />
              <p>
                A final-year project management and research support prototype designed for the MWU
                academic community.
              </p>
            </div>
            <div>
              <strong>Platform</strong>
              <Link to="/about">About the project</Link>
              <Link to="/research">Research resources</Link>
              <Link to="/assistant">AI research assistant</Link>
              <a href="/defense-guide.md" download>
                Defense and MERN guide <ArrowUpRight size={13} />
              </a>
            </div>
            <div>
              <strong>Access</strong>
              <Link to="/login">Sign in</Link>
              <Link to="/signup">Student registration</Link>
              <a href={official} target="_blank" rel="noreferrer">
                University website <ArrowUpRight size={13} />
              </a>
            </div>
          </div>
          <div className="footer-bottom">
            <span>MWU Project Hub · Computer Science final-year project</span>
            <span>Prototype · Not an official university service</span>
          </div>
        </div>
      </footer>
    </>
  );
}

const features = [
  {
    icon: FolderKanban,
    label: "Project Management",
    text: "Submit proposals, track milestones, and keep every review and revision in one place.",
    link: "/login",
    action: "Explore the workspace",
  },
  {
    icon: Sparkles,
    label: "AI Research Assistant",
    text: "Turn a broad idea into a focused question, plan your literature review, and prepare for defense.",
    link: "/assistant",
    action: "Open the assistant",
  },
  {
    icon: BookOpen,
    label: "Research Resources",
    text: "Search scholarly publications and discover Ethiopian journals, data, and university research sources.",
    link: "/research",
    action: "Browse resources",
  },
];
const phases = ["Propose", "Review", "Develop", "Defend"];
export function Home() {
  const { user } = useStore();
  return (
    <>
      <section className="hero">
        <div className="shell hero-grid">
          <div className="hero-copy">
            <div className="eyebrow hero-pill">
              <Sparkles size={15} /> AI-ENABLED ACADEMIC WORKSPACE
            </div>
            <h1>
              Final-Year Projects,
              <br className="hero-break" /> <em>Made Simpler.</em>
            </h1>
            <p>
              Manage your final-year project from proposal to defense, with research guidance and a
              shared workspace for the Madda Walabu University community.
            </p>
            <div className="hero-actions">
              <Link
                className="button button-primary button-large"
                to={user ? `/workspace/${user.role}` : "/login"}
              >
                Access the Portal <ArrowRight size={19} />
              </Link>
              <Link className="button button-outline button-large" to="/#platform">
                Explore Features <ArrowDown size={17} />
              </Link>
            </div>
          </div>
          <figure className="campus-photo">
            <img
              src="/mwu-campus.webp"
              width="1560"
              height="878"
              fetchPriority="high"
              alt="Aerial view of Madda Walabu University’s main campus building and grounds"
            />
            <div className="photo-label">
              <span /> MWU MAIN CAMPUS
            </div>
            <figcaption>
              <div className="photo-caption-icon">
                <MapPin size={20} />
              </div>
              <div>
                <strong>Madda Walabu University</strong>
                <small>Bale Robe, Oromia, Ethiopia</small>
              </div>
              <a
                href="https://www.mwu.edu.et/campus"
                target="_blank"
                rel="noreferrer"
                aria-label="View the official MWU campus page"
              >
                <ArrowUpRight size={20} />
              </a>
            </figcaption>
          </figure>
        </div>
      </section>
      <div className="journey">
        <div className="shell journey-inner">
          <div className="journey-title">
            <Layers3 size={19} /> THE PROJECT JOURNEY
          </div>
          {phases.map((phase, i) => (
            <div className="journey-step" key={phase}>
              <span>0{i + 1}</span>
              <strong>{phase}</strong>
              {i < phases.length - 1 && <ArrowRight size={16} />}
            </div>
          ))}
        </div>
      </div>
      <section id="platform" className="section shell platform-section">
        <div className="section-heading centered">
          <div className="eyebrow">
            <span className="accent-line" /> THE PLATFORM <span className="accent-line" />
          </div>
          <h2>
            Everything you need to <em>move forward.</em>
          </h2>
          <p>Practical tools for every stage of your final-year project.</p>
        </div>
        <div className="feature-grid">
          {features.map((feature, i) => (
            <article className="feature-card" key={feature.label}>
              <div className="feature-top">
                <span className="tile-icon">
                  <feature.icon size={24} />
                </span>
                <span className="feature-index">0{i + 1}</span>
              </div>
              <h3>{feature.label}</h3>
              <p>{feature.text}</p>
              <Link className="text-link" to={feature.link}>
                {feature.action} <ArrowUpRight size={16} />
              </Link>
            </article>
          ))}
        </div>
      </section>
      <section className="roles-section">
        <div className="shell section">
          <div className="section-heading">
            <div className="eyebrow">
              <span className="accent-line" /> ROLE-BASED WORKSPACES
            </div>
            <h2>The right tools for each role.</h2>
            <p>Students and staff see the tasks and decisions they’re responsible for.</p>
          </div>
          <div className="roles-grid">
            {roles.map((role) => {
              const Icon = roleIcons[role];
              return (
                <Link className="role-card" key={role} to={`/login?role=${role}`}>
                  <span className="tile-icon">
                    <Icon size={22} />
                  </span>
                  <h3>{roleInfo[role].label}</h3>
                  <p>{roleInfo[role].description}</p>
                  <ArrowUpRight className="role-arrow" size={18} />
                </Link>
              );
            })}
          </div>
        </div>
      </section>
      <section className="shell section cta-section">
        <div className="cta-panel">
          <div>
            <div className="eyebrow">
              <span className="accent-line" /> READY TO BEGIN?
            </div>
            <h2>Start with your next step.</h2>
            <p>Open a workspace or find evidence to shape your project.</p>
          </div>
          <Link className="button button-primary button-large" to="/login">
            Access the Portal <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </>
  );
}

export function About() {
  return (
    <>
      <section className="page-banner">
        <div className="shell">
          <div className="eyebrow">
            <Landmark size={17} /> ABOUT THE PROJECT
          </div>
          <h1>Built for the final-year journey.</h1>
          <p>
            A Computer Science project proposing a single place for project management and
            responsible research support at Madda Walabu University.
          </p>
        </div>
      </section>
      <section className="section shell about-grid">
        <div>
          <div className="eyebrow">
            <span className="accent-line" /> INSTITUTIONAL CONTEXT
          </div>
          <h2>Madda Walabu University</h2>
          <p>
            Madda Walabu University is a public university in Ethiopia. Its main academic and
            administrative campus is in Bale Robe, Oromia. The university also describes academic
            and health-sciences activity in Shashemene and Goba.
          </p>
          <p>
            MWU reports that its foundation stone was laid in February 2005 and that the university
            officially began in December 2007.
          </p>
          <a
            className="text-link"
            href="https://www.mwu.edu.et/about"
            target="_blank"
            rel="noreferrer"
          >
            Read the university’s introduction <ArrowUpRight size={16} />
          </a>
        </div>
        <figure className="about-photo">
          <img
            width="1150"
            height="647"
            src="/mwu-gate.webp"
            alt="An entrance featured on Madda Walabu University’s official homepage"
          />
          <figcaption>Campus entrance · Photo: Madda Walabu University</figcaption>
        </figure>
      </section>
      <section className="roles-section">
        <div className="shell section feature-grid">
          {[
            {
              icon: Building2,
              label: "Project scope",
              text: "The proposed workflow connects proposals, feedback, final reports, defense scheduling and assessment. It is not a claim about current MWU procedure.",
            },
            {
              icon: BookOpen,
              label: "Evidence first",
              text: "The research library points to real institutional and scholarly sources. No student, grade, or project records are preloaded.",
            },
            {
              icon: ShieldCheck,
              label: "Responsible assistance",
              text: "Research guidance supports planning, not ghostwriting or grading. Source verification and academic decisions remain with people.",
            },
          ].map(({ icon: Icon, label, text }) => (
            <article className="feature-card" key={label}>
              <span className="tile-icon">
                <Icon size={23} />
              </span>
              <h3>{label}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="shell section">
        <div className="cta-panel">
          <div>
            <div className="eyebrow">
              <span className="accent-line" /> PROJECT DOCUMENTATION
            </div>
            <h2>Build and defend the full system.</h2>
            <p>
              Review the requirements, institutional evidence, API contract, and evaluation plan.
            </p>
          </div>
          <a className="button button-primary" href="/defense-guide.md" download>
            Download defense guide <ArrowUpRight size={16} />
          </a>
        </div>
      </section>
    </>
  );
}

export function Auth({ register = false }: { register?: boolean }) {
  const navigate = useNavigate();
  const store = useStore();
  const query = new URLSearchParams(window.location.search).get("role") as Role | null;
  const [role, setRole] = useState<Role>(query && roles.includes(query) ? query : "student");
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  function openPreview(selected: Role, email?: string) {
    setError("");
    try {
      const user = store.preview(selected, email);
      navigate(`/workspace/${user.role}`);
    } catch (err) {
      setError((err as Error).message);
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    const data = new FormData(event.currentTarget);
    const fields: AuthFields = {
      email: String(data.get("email")).trim().toLowerCase(),
      password: String(data.get("password")),
    };
    if (register) {
      fields.name = String(data.get("name")).trim();
      fields.studentId = String(data.get("studentId")).trim();
    }
    try {
      if (!isConnected) {
        if (register)
          setMessage(
            "Registration checked. No account was created in preview. Sign in or open a student preview to continue.",
          );
        else openPreview(role, fields.email);
      } else if (register) {
        const result = await api.signUp(fields);
        setMessage(result.message);
      } else {
        const user = await store.signIn(fields);
        navigate(`/workspace/${user.role}`);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-layout">
      <aside className="auth-photo">
        <img src="/mwu-campus.webp" alt="Madda Walabu University campus" />
        <div className="auth-photo-content">
          <span className="eyebrow">
            <GraduationCap size={18} /> MWU PROJECT HUB
          </span>
          <h2>From proposal to defense.</h2>
          <p>A workspace for final-year projects and research at Madda Walabu University.</p>
          <small>
            <MapPin size={15} /> Bale Robe, Oromia, Ethiopia
          </small>
        </div>
      </aside>
      <main className="auth-main">
        <div className="auth-top">
          <Brand />
          <Link className="text-link" to="/">
            <ArrowLeft size={16} /> Back to home
          </Link>
        </div>
        <div className="auth-body">
          <div className="eyebrow">
            <span className="accent-line" />{" "}
            {register ? "STUDENT REGISTRATION" : "WORKSPACE ACCESS"}
          </div>
          <h1>{register ? "Create your account" : "Sign in to Project Hub"}</h1>
          <p>
            {register
              ? "Student registration only. Staff accounts are provisioned by the department."
              : "Access the tools and projects assigned to your role."}
          </p>
          {!isConnected && (
            <div className="inline-note">
              <ShieldCheck size={18} />
              <span>
                <strong>Frontend preview.</strong> No account is authenticated or created. Use test
                details only, or open a role below.
              </span>
            </div>
          )}
          {store.loadError && isConnected && (
            <p className="form-error" role="alert">
              {store.loadError}
            </p>
          )}
          <form className="form-stack" onSubmit={submit}>
            {register && (
              <div className="form-grid">
                <label>
                  Full name
                  <input
                    name="name"
                    autoComplete="name"
                    required
                    maxLength={120}
                    placeholder="Full name"
                  />
                </label>
                <label>
                  Student ID
                  <input name="studentId" required maxLength={40} placeholder="Your student ID" />
                </label>
              </div>
            )}
            {!register && !isConnected && (
              <label>
                Preview role
                <select value={role} onChange={(event) => setRole(event.target.value as Role)}>
                  {roles.map((item) => (
                    <option value={item} key={item}>
                      {roleInfo[item].label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Email address
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder={isConnected ? "Your institutional email" : "name@example.test"}
              />
            </label>
            <label>
              Password
              <span className="password-field">
                <input
                  name="password"
                  type={shown ? "text" : "password"}
                  autoComplete={register ? "new-password" : "current-password"}
                  required
                  minLength={register ? 8 : undefined}
                  placeholder={isConnected ? "Enter your password" : "Use a test password"}
                />
                <button
                  className="icon-button"
                  type="button"
                  aria-label={shown ? "Hide password" : "Show password"}
                  onClick={() => setShown(!shown)}
                >
                  {shown ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            {message && (
              <p className="inline-note" role="status">
                {message}
              </p>
            )}
            <button className="button button-primary button-large" disabled={busy}>
              {busy
                ? "Please wait…"
                : register
                  ? "Register"
                  : isConnected
                    ? "Sign in"
                    : "Continue in preview"}{" "}
              <ArrowRight size={18} />
            </button>
          </form>
          <p className="auth-switch">
            {register ? "Already have an account?" : "New student?"}{" "}
            <Link to={register ? "/login" : "/signup"} key={String(register)}>
              {register ? "Sign in" : "Create an account"}
            </Link>
          </p>
          {!isConnected && (
            <div className="preview-roles">
              <small>OPEN A ROLE PREVIEW</small>
              <div>
                {(register ? (["student"] as const) : roles).map((item) => {
                  const Icon = roleIcons[item];
                  return (
                    <button
                      className="button button-outline"
                      type="button"
                      key={item}
                      onClick={() => openPreview(item)}
                    >
                      <Icon size={16} /> {roleInfo[item].label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export function NotFound() {
  return (
    <section className="shell section">
      <div className="empty">
        <MapPin size={27} />
        <h1>Page not found</h1>
        <p>The page you are looking for may have moved.</p>
        <Link className="button button-primary" to="/">
          Back to home <ArrowRight size={16} />
        </Link>
      </div>
    </section>
  );
}
