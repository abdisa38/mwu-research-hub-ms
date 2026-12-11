import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  Copy,
  Database,
  FileText,
  Globe2,
  GraduationCap,
  LibraryBig,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useStore } from "./App";
import { api, isConnected } from "./model";

const resources = [
  {
    title: "MWU Research",
    type: "University",
    icon: GraduationCap,
    description: "Explore research information published by Madda Walabu University.",
    url: "https://www.mwu.edu.et/research",
  },
  {
    title: "Ethiopian Journals Online",
    type: "Journals",
    icon: LibraryBig,
    description: "Browse Ethiopian scholarly journals hosted by Addis Ababa University.",
    url: "https://ejol.aau.edu.et/",
  },
  {
    title: "World Bank Open Data: Ethiopia",
    type: "Datasets",
    icon: Database,
    description: "Access Ethiopia’s country indicators and review their definitions and coverage.",
    url: "https://data.worldbank.org/country/ethiopia",
  },
  {
    title: "Humanitarian Data Exchange: Ethiopia",
    type: "Datasets",
    icon: Database,
    description:
      "Find Ethiopia-specific geographic, population, and humanitarian datasets. Check each license before use.",
    url: "https://data.humdata.org/group/eth",
  },
  {
    title: "Google Scholar",
    type: "Search engines",
    icon: Search,
    description: "Find articles, interim versions, and citation chains across disciplines.",
    url: "https://scholar.google.com/",
  },
  {
    title: "ACL Anthology",
    type: "Journals",
    icon: BookOpen,
    description:
      "Find open publications on computational linguistics and natural language processing, including work on African languages.",
    url: "https://aclanthology.org/",
  },
];
const connectivity = [
  { year: 2021, value: 16.7 },
  { year: 2022, value: 18.0 },
  { year: 2023, value: 20.3 },
  { year: 2024, value: 21.9 },
];
const filters = ["All", "University", "Journals", "Datasets", "Search engines"];
const tools = [
  "Research question",
  "Literature review",
  "Methodology",
  "Defense preparation",
] as const;
type Tool = (typeof tools)[number];
type Answer = { text: string; sources?: { title: string; url: string }[] };
type Work = {
  DOI?: string;
  title?: string[];
  author?: { given?: string; family?: string }[];
  issued?: { "date-parts"?: number[][] };
  "container-title"?: string[];
};
const examples: Record<Tool, string> = {
  "Research question": "Evaluating search for Afaan Oromo academic documents",
  "Literature review": "Offline-first university project management systems",
  Methodology: "Measuring usability on low-bandwidth mobile connections",
  "Defense preparation": "A web platform for final-year project tracking and research support",
};
function localGuide(tool: Tool, prompt: string): Answer {
  const focus = `Research focus: ${prompt.trim()}`;
  const steps: Record<Tool, string[]> = {
    "Research question": [
      "Define one target user group and one measurable outcome. Name the setting and what is out of scope.",
      "Draft a question in the form: How does [approach] compare with [baseline] on [metric] for [users or dataset]?",
      "Check whether you can get the data and consent needed; narrow the question before collecting anything.",
    ],
    "Literature review": [
      "Extract two or three core concepts from your focus. Search each alongside a spelling variant, related term, and a geographic term such as “Ethiopia”.",
      "Record the query, search date, inclusion criteria and verified DOI or URL for each paper.",
      "Compare papers in a matrix: method, context, results and limitations. Use the gaps to justify your own question.",
    ],
    Methodology: [
      "Write one primary outcome and how you will measure it. Pick a reproducible baseline and report its limitations.",
      "Specify your sample, inclusion criteria, and data access permissions. Use a pilot before larger data collection.",
      "Document the protocol, compare baseline and proposed results on the same tasks, and record threats to validity.",
    ],
    "Defense preparation": [
      "Lead with the problem and evidence, then explain why your chosen design follows from your requirements.",
      "Demonstrate one complete workflow and explain how you verified its permissions, failures, and recovery paths.",
      "Present measured results separately from planned features. Rehearse questions about scope, data provenance and limitations.",
    ],
  };
  return {
    text: [focus, ...steps[tool].map((step, i) => `${i + 1}. ${step}`)].join("\n\n"),
    sources: resources.slice(0, 2).map(({ title, url }) => ({ title, url })),
  };
}
const doiUrl = (doi: string) => `https://doi.org/${encodeURIComponent(doi).replace(/%2F/gi, "/")}`;
function citation(work: Work) {
  const names = work.author
    ?.map((person) => [person.family, person.given].filter(Boolean).join(", "))
    .filter(Boolean)
    .join("; ");
  return `${names || "Author not listed"} (${work.issued?.["date-parts"]?.[0]?.[0] || "n.d."}). ${work.title?.[0] || "Untitled"}. ${work["container-title"]?.[0] ? `${work["container-title"][0]}. ` : ""}${work.DOI ? doiUrl(work.DOI) : ""}`;
}
function safeUrl(url: string) {
  try {
    const value = new URL(url);
    return value.protocol === "https:" || value.protocol === "http:" ? value.href : undefined;
  } catch {
    return undefined;
  }
}

export function Research({ assistant = false }: { assistant?: boolean }) {
  return (
    <>
      <section className="page-banner">
        <div className="shell">
          <div className="eyebrow">
            {assistant ? <Sparkles size={17} /> : <BookOpen size={17} />} MWU RESEARCH SUPPORT
          </div>
          <h1>{assistant ? "AI Research Assistant" : "Research Resources"}</h1>
          <p>
            {assistant
              ? "Turn your project idea into a research plan. Use the guidance to think through your work, then verify the evidence yourself."
              : "Find scholarly publications and start with reliable resources from Ethiopia and beyond."}
          </p>
        </div>
      </section>
      {assistant ? <Assistant /> : <Library />}
    </>
  );
}
export function ResearchAssistant() {
  return <Research assistant />;
}
function Library() {
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [searched, setSearched] = useState("");
  const [works, setWorks] = useState<Work[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function search(event: FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    controller.current?.abort();
    const next = new AbortController();
    controller.current = next;
    setBusy(true);
    setError("");
    setNotice("");
    setSearched(trimmed);
    setWorks([]);
    const timeout = window.setTimeout(() => next.abort("timeout"), 12000);
    try {
      const params = new URLSearchParams({
        query: trimmed,
        rows: "8",
        select: "DOI,title,author,issued,container-title",
      });
      const result = await fetch(`https://api.crossref.org/works?${params}`, {
        signal: next.signal,
      });
      if (!result.ok) throw new Error("Crossref is temporarily unavailable.");
      const data = await result.json();
      setWorks(data.message.items);
    } catch {
      if (!next.signal.aborted || next.signal.reason === "timeout")
        setError("Could not reach Crossref. Try again or use a curated source below.");
    } finally {
      window.clearTimeout(timeout);
      if (!next.signal.aborted || next.signal.reason === "timeout") setBusy(false);
    }
  }
  return (
    <section className="section shell research-content">
      <div className="panel search-panel">
        <div className="section-heading">
          <h2>Search scholarly publications</h2>
          <p>
            Search live Crossref metadata by title, keyword, author, or DOI. Results may link to
            paywalled articles.
          </p>
        </div>
        <form className="search-form" onSubmit={search}>
          <label className="search-input">
            <Search size={20} />
            <input
              aria-label="Publication search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Try: digital education in Ethiopia"
              maxLength={160}
              required
            />
          </label>
          <button className="button button-primary" disabled={busy}>
            {busy ? "Searching…" : "Search publications"} <ArrowRight size={17} />
          </button>
        </form>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="inline-note" role="status">
            {notice}
          </p>
        )}
        {!busy && searched && !error && (
          <p className="results-summary" role="status">
            {works.length ? `${works.length} results` : "No results"} for “{searched}”
          </p>
        )}
        {works.length > 0 && (
          <div className="works-list">
            {works.map((work, i) => (
              <article key={work.DOI || i}>
                <span className="tile-icon">
                  <FileText size={19} />
                </span>
                <div>
                  <h3>
                    {work.DOI ? (
                      <a
                        className="text-link"
                        href={doiUrl(work.DOI)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {work.title?.[0] || work.DOI} <ArrowUpRight size={15} />
                      </a>
                    ) : (
                      work.title?.[0] || "Untitled"
                    )}
                  </h3>
                  <p>{citation(work)}</p>
                </div>
                <button
                  className="button button-outline"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(citation(work));
                      setNotice(
                        "Citation copied. Check the required reference style before using it.",
                      );
                    } catch {
                      setNotice(
                        "Clipboard unavailable. Select the citation text to copy it manually.",
                      );
                    }
                  }}
                >
                  <Copy size={16} /> Copy citation
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
      <div className="section-heading library-heading">
        <div className="eyebrow">
          <span className="accent-line" /> CURATED DIRECTORY
        </div>
        <h2>Research directory</h2>
        <p>Use each provider’s terms and cite the original dataset, article, or institution.</p>
      </div>
      <div className="chips" aria-label="Resource categories">
        {filters.map((item) => (
          <button
            className={`chip ${filter === item ? "selected" : ""}`}
            aria-pressed={filter === item}
            key={item}
            onClick={() => setFilter(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="feature-grid resources-grid">
        {resources
          .filter((item) => filter === "All" || item.type === filter)
          .map(({ title, type, icon: Icon, description, url }) => (
            <article className="feature-card" key={title}>
              <div className="feature-top">
                <span className="tile-icon">
                  <Icon size={23} />
                </span>
                <small className="type-tag">{type}</small>
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
              <a className="text-link" href={url} target="_blank" rel="noreferrer">
                Visit source <ArrowUpRight size={16} />
              </a>
            </article>
          ))}
      </div>
      <section className="panel evidence">
        <div>
          <div className="eyebrow">
            <span className="accent-line" /> ETHIOPIA DATA SPOTLIGHT
          </div>
          <h2>Internet use in Ethiopia</h2>
          <p>
            In 2024, 21.9% of Ethiopia’s population used the internet in this national series. This
            isn’t a measurement of MWU students or campus connectivity, but it supports testing the
            portal on slower connections.
          </p>
          <a
            className="text-link"
            href="https://ourworldindata.org/grapher/share-of-individuals-using-the-internet?tab=chart&country=~ETH"
            target="_blank"
            rel="noreferrer"
          >
            ITU / World Bank data via Our World in Data <ArrowUpRight size={16} />
          </a>
        </div>
        <dl
          className="evidence-chart"
          aria-label="Share of Ethiopia's population using the internet"
        >
          {connectivity.map(({ year, value }) => (
            <div key={year}>
              <dt>{year}</dt>
              <dd>
                <span className="evidence-track" aria-hidden="true">
                  <span style={{ width: `${value}%` }} />
                </span>
                <strong>{value.toFixed(1)}%</strong>
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </section>
  );
}
function Assistant() {
  const { user } = useStore();
  const [tool, setTool] = useState<Tool>(tools[0]);
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState<Answer | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function ask(event: FormEvent) {
    event.preventDefault();
    const text = prompt.trim();
    if (text.length < 10) {
      setError("Describe your topic in at least 10 characters.");
      return;
    }
    setError("");
    setBusy(true);
    setResult(null);
    try {
      setResult(isConnected ? await api.assistant(tool, text) : localGuide(tool, text));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="section shell assistant-grid">
      <div className="panel assistant-panel">
        <div className="section-heading">
          <span className="tile-icon">
            <Sparkles size={24} />
          </span>
          <h2>Work through a research question</h2>
          <p>
            {isConnected
              ? "AI guidance can be inaccurate. Check guidance, references, and claims before use."
              : "Guided preview: responses are structured templates, not model-generated answers."}
          </p>
        </div>
        {isConnected && !user ? (
          <div className="inline-note">
            <ShieldCheck size={18} />
            <span>
              Sign in to send a prompt.{" "}
              <Link className="text-link" to="/login">
                Go to sign in <ArrowRight size={15} />
              </Link>
            </span>
          </div>
        ) : (
          <form className="form-stack" onSubmit={ask}>
            <label>
              What would you like help with?
              <span className="select-wrap">
                <select
                  value={tool}
                  disabled={busy}
                  onChange={(event) => {
                    setTool(event.target.value as Tool);
                    setResult(null);
                    setError("");
                  }}
                >
                  {tools.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
                <ChevronDown size={17} />
              </span>
            </label>
            <label>
              Your project topic
              <textarea
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                placeholder="Describe your topic and what you want to investigate…"
                required
                minLength={10}
                maxLength={1200}
                rows={5}
              />
            </label>
            <div className="form-actions">
              <button
                className="button button-outline"
                type="button"
                disabled={busy}
                onClick={() => setPrompt(examples[tool])}
              >
                Try an example
              </button>
              <button className="button button-primary" disabled={busy}>
                {busy ? "Preparing…" : "Get guidance"} <Send size={17} />
              </button>
            </div>
          </form>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {result && (
          <div className="assistant-answer" role="status">
            <h3>{isConnected ? "AI guidance" : "Guided checklist"}</h3>
            <p>{result.text}</p>
            {result.sources?.length ? (
              <div className="answer-sources">
                <strong>{isConnected ? "Sources to verify" : "Starting points"}</strong>
                {result.sources.map(({ title, url }) => {
                  const href = safeUrl(url);
                  return href ? (
                    <a
                      className="text-link"
                      key={href}
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {title} <ArrowUpRight size={15} />
                    </a>
                  ) : null;
                })}
              </div>
            ) : null}
          </div>
        )}
      </div>
      <aside className="panel assistant-sidebar">
        <span className="tile-icon">
          <ShieldCheck size={23} />
        </span>
        <h3>Keep your research your own</h3>
        <ul>
          <li>Do not share private records, personal data, or unpublished manuscripts.</li>
          <li>Verify citations at their source and follow departmental disclosure guidance.</li>
          <li>Use the output to plan or revise your work, not to replace it.</li>
        </ul>
        <Link className="text-link" to="/research">
          <Globe2 size={16} /> Browse research sources <ArrowRight size={16} />
        </Link>
      </aside>
    </section>
  );
}
