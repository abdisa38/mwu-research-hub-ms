# AI-Enabled Web Platform for Final-Year Project Management and Research Support at Madda Walabu University

**Computer Science final-year project** · Requirements, MERN implementation plan, evaluation and defense checklist

## 1. Problem and research objective

**Proposed problem:** Final-year projects involve sequential handoffs between students, supervisors, coordinators and evaluators. If versions, review notes, approvals and schedules are kept in separate channels, it can become difficult to identify which document or decision is current. This is a **hypothesis to investigate at MWU**, not a documented finding about how MWU currently works.

**Main objective:** Design and evaluate a role-based project workflow that records each authorized handoff, together with an evidence-oriented research assistant that helps students plan without taking academic decisions away from people.

**Research questions:** (1) Can the platform make project status easier to identify than the documented existing workflow? (2) How accurately can each role complete its tasks, including when internet speeds are limited? (3) Does retrieval-grounded research assistance produce more verifiable suggestions than an unguided model or a static checklist, and where does each option fail?

**Scope boundary:** Do not combine student information management, automated grading, plagiarism detection, or institutional repository publishing into the first release. Each raises different privacy, governance and validation questions. The first release should complete one project lifecycle reliably.

## 2. Source-checked Ethiopian context

| Public source | What the source supports | What it does not establish |
|---|---|---|
| [MWU About](https://www.mwu.edu.et/about) | MWU describes itself as an Ethiopian public university; the foundation stone was laid in February 2005 and the university reports officially beginning in December 2007. | Current Computer Science processes, student counts, or approval of this project. |
| [MWU Campuses](https://www.mwu.edu.et/campus) | The main academic and administrative campus is in Bale Robe, Oromia; MWU also describes activity in Shashemene and Goba. | Which campus is participating in this project or how defenses are organized. |
| [MWU Research](https://www.mwu.edu.et/research) and [Ethiopian Journals Online](https://ejol.aau.edu.et/) | Sources for public institutional research information and Ethiopian scholarly publications. | Permission to ingest unpublished reports or redistribute articles. |
| [ITU via World Bank, processed by Our World in Data](https://ourworldindata.org/grapher/share-of-individuals-using-the-internet?tab=chart&country=~ETH) · [CSV](https://ourworldindata.org/grapher/share-of-individuals-using-the-internet.csv?country=~ETH) | Ethiopia’s population share using the internet: **16.7% (2021), 18.0% (2022), 20.3% (2023), 21.9% (2024)**, rounded to one decimal. The change was approximately 5.2 percentage points from 2021 to 2024. | MWU campus bandwidth, internet quality, student device ownership, or a student-level access rate. Use the national indicator to justify low-bandwidth testing, not to infer campus conditions. |
| [Intelligence Information Retrieval System Modeling for Afaan Oromo](https://doi.org/10.1109/COMPE53109.2021.9752270) | A 2021 published example of research on Afaan Oromo information retrieval, checked against Crossref metadata. | That this application covers Afaan Oromo or that any given retrieval model works well in an MWU setting. |
| [Humanitarian Data Exchange: Ethiopia](https://data.humdata.org/group/eth) | A discovery source for public Ethiopia-related datasets; check coverage, version, and reuse terms per record. | Permission to use private student data or an authoritative campus data source. |

Campus banner and crest source: official [MWU homepage](https://www.mwu.edu.et/), [banner asset](https://www.mwu.edu.et/assets/img/hero/hero-home.webp) and [header artwork](https://www.mwu.edu.et/assets/img/mwu-header-logo.png). The About image comes from [MWU’s entrance photograph](https://www.mwu.edu.et/assets/img/academic/sandt.webp). Media credit remains with MWU; confirm permission before publishing or redistributing. Branding in the prototype does not imply official endorsement.

**Collect real local evidence only with approval:** Ask the department to confirm roles, deadlines, project ownership, assignment rules, rubric, resubmissions, and whether a panel or one evaluator gives the final score. Request blank approved forms and permission to examine a de-identified sample of completed projects. Interview students and each staff role; ask them to walk through a completed proposal, one revision and a defense scheduling decision. Record dates, consent and source provenance. Take a small, consented measurement of upload success and time-to-complete on devices and connections actually used by participants. Record samples and limitations; do not claim institution-wide results from a convenience sample. Never preload student IDs, grades, contact lists or private documents without explicit institutional authorization.

## 3. Prioritized requirements and what to demonstrate

| Role | Must-have work | Acceptance check |
|---|---|---|
| Student | Draft or submit a proposal, see the current stage, act on revision notes, upload a final report, see the schedule and recorded feedback. | A student can download their own submission but cannot open or alter another student’s project. |
| Supervisor | Access assigned work, request changes, approve the proposal, review the final report and decide readiness. | A reviewer cannot change an unassigned project or skip the proper stage. Feedback is retained after resubmission. |
| Coordinator | Assign eligible staff, schedule or reschedule defenses in EAT, monitor the department, export permitted rows and archive evaluated projects. | Reject ineligible assignments, overlapping venue/staff bookings and attempts to archive unevaluated work. Venue/staff conflict detection is a backend milestone. |
| Evaluator | Open assigned defense material, score a rubric and leave justification. | Reject over-limit rubric scores, unauthorized evaluations and duplicates. Confirm the rules for releasing grades with MWU. |
| Admin | Create or edit role access profiles, suspend or restore access, and review account activity. | Admin can manage access without opening projects, grades or private attachments. Passwords and verification remain separate. |
| College of Computing Dean | Monitor submitted project stages and scheduled defenses, export aggregate stage counts, and record internal follow-ups. | Exclude drafts and other colleges. Do not disclose student identities, documents, review notes or grades in this view. Academic follow-ups do not change the project stage. |
| Research support | Search real publications, open original sources, and use structured support for questions, methods, literature and defense preparation. | Do not invent citations; if the model cannot substantiate a claim it must say so. Live model evaluation is a future milestone. |

**Workflow:** `draft → submitted → (revision → submitted)* → approved → final-submitted → (report-revision → final-submitted)* → defense-ready → scheduled → evaluated → archived`. Draft and revision states remain editable by the student. Scheduling and published assessments must be audited. The implemented 100-point rubric and single-evaluator flow are proposed, not official MWU policies.

**Next priorities:** Upload progress and retry, release/appeal handling, permissioned notifications, approved localization (e.g., English and Afaan Oromo), and configurable academic cycles and rubrics. Add group membership, multiple assessors and a grade release process only if the department confirms the need. Avoid saving reports in offline browser caches; consider resuming uploads or saving low-sensitivity drafts after a privacy review.

## 4. MERN architecture and implementation order

**React/Vite → Express on Node.js → MongoDB**, with private file storage next to MongoDB and a server-side AI gateway. Use JSON for application data and multipart for documents. Deploy React and Express on the same HTTPS origin where possible, with `/api/v1` routed to Express and non-API app routes falling back to `index.html`. Never give browser code MongoDB credentials or an AI provider key.

1. **Requirements sign-off.** Map the observed workflow and proposed version. Get institutional approval for a pilot, deployment, data handling, media and grading rules.
2. **Authentication/authorization.** Implement verified student onboarding and staff provisioning. Use modern password hashing or university SSO, secure HTTP-only cookies, rate limits and CSRF controls for writes. Resolve role, department and resource ownership on the server for each request; adjustable role previews must not exist in production. Restrict CORS to approved origins and do not make private routes public to simplify integration.
3. **Workflow API and records.** Use schema validation in Express and database indexes. Represent transitions as server commands and update status with an expected previous state/version to prevent conflicting decisions. Record actor, UTC timestamp, previous and new states, and reason. Validate rubric totals and uniqueness server-side.
4. **Document storage.** Keep student work private. Limit file size, validate type and signature, scan uploads, and keep version history. Stream authorized downloads or return a short-lived signed URL after checking project membership. Policy should define retention, deletion and who can release grades.
5. **Scheduling and reporting.** Save UTC timestamps and display in `Africa/Addis_Ababa`; version updates, check conflicts server-side, limit exports by department/role, and protect exports from spreadsheet formula evaluation. Use pagination for large cohorts.
6. **AI module.** Retrieve relevant sources from an allowlist (e.g., published Crossref metadata and institution-approved guides). Pass only minimal text, do not forward private proposals by default, and treat retrieved text as untrusted evidence rather than instructions. Have the server return answer text and verified source links. Enforce quotas, timeouts, bounded input, output checks and explicit uncertainty. Log operational metadata rather than raw personal prompts. Never assign grades, guarantee citation accuracy, or submit work automatically.
7. **Pilot and deployment.** Exercise the state machine and authorization with test identities first. Load actual project data only after approval. Verify backups and recovery, low-bandwidth behavior, accessibility and source accuracy before rollout.

**MongoDB starting model:** `users` (verified email, role, department, optional student ID); `projects` (student ID, department, academic cycle, status, staff IDs, version); `submissions` (project ID, type, version, private object key, checksum, createdBy); `projectEvents` (project ID, transition, feedback, actor, UTC time); `defenses` (project, venue, UTC start/end, assigned evaluator); `evaluations` (project, evaluator, rubric version, scores, feedback, release state). Keep email unique; index department/cycle/status, each role’s project assignments, and event history; enforce evaluation uniqueness per project/evaluator/rubric attempt. Database object IDs belong in a production model; the adapter currently uses emails on response records for identity matching.

## 5. Frontend integration contract

The React frontend already calls these endpoints from `src/model.ts`. Run `pnpm install` and `pnpm build` from the frontend repo. To connect Express, set **`VITE_API_BASE_URL`** to the API base including the prefix, e.g. `/api/v1`, before building or deploying. It is public configuration, not a secret. Unset it to return to a temporary frontend-only preview. The contract assumes JSON success/error bodies unless a route is marked otherwise. Return errors with `{ "message": "Readable explanation" }` and the appropriate status (`400`, `401`, `403`, `404`, `409`, `413`, or `429`).

| Request (relative to base) | Input → response |
|---|---|
| `POST /auth/login` | `{email,password}` → session cookie plus `{name,email,role}` |
| `GET /auth/session` | Current cookie → `{name,email,role}` or `401` |
| `POST /auth/register` | `{name,studentId,email,password}` → `{message}`. Student registration only; do not trust a supplied staff role. |
| `POST /auth/logout` | Clear cookie → `204` |
| `GET /projects` | Authenticated, scoped list → `Project[]` from `src/model.ts` |
| `POST /projects` | Student draft/create or submit command → updated `Project` |
| `POST /projects/:id/actions` | Role-authorized `Action` union → updated `Project`. With a file, multipart fields are `action` (JSON string) and `file`; without a file, send JSON. |
| `GET /projects/:id/files/:fileId` | Authorize and stream the attachment or redirect to a short-lived signed download. Return `name` and `id` in project attachment metadata. |
| `POST /research/assist` | Authenticated `{tool,prompt}` → `{text,sources?:[{title,url}]}` |
| `GET /admin/access` | Admin-only directory → `{profiles,activity}` (`AccessDirectory` in `src/governance.ts`). Exclude administrator profiles and all credentials. |
| `POST /admin/access` | Admin-only profile command (`AccessChange`: create, edit or status) → updated `AccessDirectory`. Validate roles and eligible principals, revoke sessions when needed, and audit each change. An access profile is not a password creation or email-invitation endpoint. |
| `GET /dean/overview` | Resolve the signed-in dean’s college on the server → `DeanOverview` (`projects`, `followUps`) in `src/governance.ts`. Return only the projected fields and scoped notes, not full project records. |
| `POST /dean/follow-ups` | Scoped `FollowUpAction` (add or change status) → updated `DeanOverview`. Follow-ups are internal notes and do not automatically send notifications. |

Use `computing` as the College of Computing preview identifier. The Express API should derive `collegeId` from the authenticated user and associate projects with the college when creating them, rather than trusting any client-provided scope. Keep follow-up records and account access events separate from grading and project transitions.

`Project.student`, `Project.supervisor` and `Project.evaluator` are normalized email strings in this contract. Dates are ISO-8601 UTC, `status` is the literal key from `stages`, and document field names are `proposal` and `report`. The browser’s role checks improve navigation; **they are not a security boundary**. The public research page searches Crossref directly for public metadata and does not send account records. Deploy CSP, CORS and cookie policies accordingly. Do not publish private research, grades or stored personal information to public folders.

## 6. Evaluation design and defense sequence

**Compare workflows:** Use the current department process as the baseline once documented. Ask consenting participants to complete comparable tasks (find current status, review proposal, reschedule a defense, record a score). Counterbalance order where possible to reduce learning effects. Report task success (completed / attempted), median task time, role-related errors and participant feedback, with actual sample counts and limitations. For bandwidth checks, simulate constrained and stable networks with the same device and document load time, upload failures and recovery. For AI evaluation, ask independent raters to score a consented question set for usefulness, grounding (claims linked to evidence), citation verification, uncertainty and responsible handling of missing information. Report disagreements and failure examples. Do not report fictional efficiency gains, model accuracy or survey responses.

**Live frontend demonstration:** From **Sign in**, open **Student** preview. Create a proposal using your own non-sensitive test document; submit it. Switch to **Coordinator** and assign the prefilled preview staff. Switch to **Supervisor** and request revision, switch back to resubmit, then approve. Return to Student and submit the final report. As Supervisor, select **Mark ready for defense**; as Coordinator, schedule an EAT defense. Switch to **Evaluator**, fill the rubric, then archive the project and export the visible report as Coordinator. The preview lets you simulate the evaluation without waiting for the scheduled date. Switch back to Student to show the record and feedback. All preview data disappears on reload, and no files are sent to a server. Demonstrate live Crossref search (e.g. `Afaan Oromo information retrieval`) and show the connection between the answer and original evidence. Explicitly distinguish the unconnected assistant’s guided checklist from a live language model.

**Governance demonstration:** After a project is submitted, preview **College of Computing Dean** to see its stage, export aggregate stage counts, and add, resolve or reopen an academic follow-up. Then preview **Admin**, add a profile using an `example.test` address, change its role or access status, and verify the event in **Account activity**. These are proposed responsibilities to validate with MWU, not official policy.

**Suggested slides:** Scope and evidence → verified institutional context and open requirements → role workflow/use cases → MERN system and data model → security and academic integrity → prototype demo → actual evaluation results or test plan if not yet conducted → limits and rollout milestones. Explain why you selected a state machine, why the server must enforce it, and how your system responds when a document, role, model response, or source is invalid.
