---
name: pr-diagram
description: >-
  Load when opening or updating a pull request for {{PROJECT_NAME}} — every PR description carries a small diagram of
  the change (the components it touches and how data or control flows between them), so the owner and reviewers
  can see the shape of a change without reading code. Covers what to draw, the three accepted ways to make it
  (Mermaid in the PR body, a hand-written SVG with inline styles, or an owner-approved CLI), alt text, and the
  privacy rules (never upload private architecture or the diff to a third-party service). Triggers: "open a PR",
  "PR description", "diagram the change", "draw the data flow". Do NOT load for the architecture authority document
  (docs/authority/architecture.md), the PR and merge workflow itself (change-control, orchestrator), or charts of
  measurements.
---

# PR diagram

A diagram in the PR body is the fastest way for a non-engineer owner, a reviewer or a future reader to see what a
change does. It is drawn from the diff by the agent that opens the PR, and it is small: one picture of the change,
not of the whole system.

## 1. What to draw

1. Read the diff (`git diff origin/{{DEFAULT_BRANCH}}...HEAD --stat`, then the files).
2. List the components the change touches (a service, a module, a table, a job, a page, an outside provider) and
   mark each as **new**, **changed** or **unchanged but involved**.
3. Pick one view:
   - **Architecture view** — boxes for components, arrows for "calls / reads / writes", grouped by layer. Use it
     for structural changes.
   - **Flow view** — the numbered steps of one request or job through the components. Use it when the order of
     checks or writes is the point of the change.
   Draw a second view only when the change has both a new structure and a sequence worth following.
4. Keep it to about 3–12 boxes. Label arrows with verbs ("validates", "writes", "enqueues"). Use the same names as
   the code and the plan.
5. Mark what the change adds or alters (a colour or a "NEW" / "CHANGED" label), and say in a legend what the marks
   mean. Do not rely on colour alone.

## 2. Ways to make it (pick one; the project may fix a default in CLAUDE.md)

**a) Mermaid in the PR body (simplest).** GitHub renders fenced `mermaid` blocks in PR descriptions.

````
```mermaid
flowchart LR
  UI[Settings page] -->|PATCH /settings| API[Settings route]
  API -->|validates with| V[Settings schema  NEW]
  API -->|writes| DB[(settings table  CHANGED)]
```
````

**b) A hand-written SVG.** Put every style **inline as attributes** (`fill`, `stroke`, `font-family`,
`font-size`) — not in a `<style>` block. GitHub's image viewer (what opens when a reader clicks to zoom) ignores
`<style>` blocks, so a styled-by-stylesheet SVG shows black shapes and no text there. Include a `<title>` and a
`<desc>` element for accessibility. Attach it to the PR (drag it into the description on GitHub, or the `gh`
option your version supports) and reference it with alt text.

**c) An approved diagram CLI.** Only a tool the owner has approved and that runs locally. Pin its exact version;
never run it with "latest". Apply the inline-style rule from (b) to whatever SVG it produces.

## 3. Alt text and the description

- Every image has alt text that states what the diagram shows in one sentence:
  `![Settings change: the page sends a PATCH; the route validates with a new schema and writes the settings table]`.
- Under the diagram, two to five lines of plain text say the same thing for readers who cannot see it, and what a
  reviewer should look at first.

## 4. Privacy and safety rules (hard)

- **Never upload private architecture to a third-party service**: no public "share" canvases, no online diagram
  editors that store the content, no paste sites. Component names and file paths of a private repository are
  private.
- **Never send the diff or the code to a third-party model or analysis service** to produce the diagram. You read
  the diff and write the diagram yourself.
- Never put secrets, keys, connection strings, internal hostnames or customer data in a diagram.
- Do not download and run a new tool to draw a diagram without the owner's approval; Mermaid needs nothing
  installed.
- Diagram source files and rendered images are scratch: keep them in the scratch directory or a gitignored folder.
  Never commit them unless the plan asks for a diagram in the docs.

## 5. Checklist

- [ ] One small diagram (two at most) that matches the diff, with new and changed parts marked and a legend.
- [ ] Renders on GitHub: Mermaid block, or SVG with inline styles that also reads correctly when clicked to zoom.
- [ ] Alt text and a short text description.
- [ ] Nothing uploaded to an outside service; no secrets; nothing committed.
- [ ] Updated if the change's shape changed before merge (the description is edited; no commit is needed).

## Common mistakes

- **A stylesheet SVG.** Looked right inline, then showed black boxes with no text when a reviewer clicked it.
  Inline every style.
- **A diagram of the whole system.** Nobody could find the change in it. Draw only what the diff touches.
- **A static picture of a sequence.** When order matters, number the steps.
- **A public share link "for convenience".** It published the private architecture to anyone with the link.
- **Names that differ from the code.** Reviewers could not map boxes to files. Use the code's names.
