# Visual Design Specification — Enterprise Notebook Q&A Portal

> **Estado: implementado.** Este documento es la intención de diseño original del portal OpenLM. El
> producto entregado lo sigue — consulta el [README](README.md) para el recorrido de la UI en vivo,
> capturas, instalación y referencia de la API. Donde el build se haya desviado o extendido esta
> especificación (ingesta multiformato, salto a página en las citas, perfiles en el servidor), el
> README es la fuente de verdad.

## Product Vision

This platform is an enterprise document intelligence portal inspired by the notebook-based experience of NotebookLM.

The system allows companies to create **notebooks** for specific business areas, upload internal files, and ask questions grounded only in those files. Each notebook acts as a controlled knowledge workspace.

The visual design must communicate:

- trust
- clarity
- organization
- modern AI interaction
- enterprise-grade professionalism
- calm productivity
- document-centered intelligence

The interface should feel intelligent and polished, but not overloaded with unnecessary effects.

---

## Core Experience

The user should feel that they are entering a digital workspace where documents become interactive knowledge sources.

The product is not a casual chatbot. It is a structured business tool for asking grounded questions about company files.

Main user flow:

```text
Login
  ↓
Notebook dashboard
  ↓
Create or select notebook
  ↓
Upload files
  ↓
Files are processed and indexed
  ↓
Ask questions
  ↓
Receive grounded AI answers with sources
```

---

## Visual Personality

The design should feel:

```text
Professional
Modern
Clean
Calm
Reliable
Slightly futuristic
Enterprise-friendly
Document-centered
```

It should not feel:

```text
Childish
Overly colorful
Too playful
Distracting
Like a generic chatbot
Like a social media app
```

---

## Design Principles

### 1. Documents First

The UI should constantly remind the user that answers come from files.

The interface should emphasize:

- uploaded documents
- notebook context
- source references
- file processing status
- document-grounded answers

The AI chat is important, but the documents are the foundation.

---

### 2. Calm Intelligence

AI-related animations should feel subtle and deliberate.

Avoid excessive glowing effects, bouncing components, or random movement.

Good motion examples:

- smooth fade-ins
- soft background gradients
- subtle floating particles
- typing animation for answers
- file upload progress animation
- notebook theme transition

Bad motion examples:

- aggressive shaking
- constant bouncing
- flashing lights
- too many animated elements at once
- long animations that slow the workflow

---

### 3. Enterprise Trust

Since this product is for companies, the visual design must feel secure and serious.

Use design cues such as:

- clean cards
- controlled spacing
- muted colors
- clear hierarchy
- source citations
- status indicators
- audit-friendly answer layout
- consistent components

---

### 4. Notebook Identity

Each notebook should feel like its own workspace.

A notebook can have:

- a name
- a description
- a color theme
- an icon
- a background visual style
- document count
- last activity date
- processing status

When a user enters a notebook, the background and accent colors can subtly adapt to that notebook.

---

## Recommended Visual Style

### General Layout Style

Use a modern dashboard layout:

```text
Sidebar navigation
Main content area
Contextual right panel when needed
Rounded cards
Soft shadows
Large readable headings
Compact metadata
```

Recommended layout zones:

```text
┌───────────────────────────────────────────────┐
│ Top Bar                                       │
├───────────────┬───────────────────────────────┤
│ Sidebar       │ Main Workspace                │
│               │                               │
│ Notebooks     │ Selected Notebook / Chat      │
│ Files         │                               │
│ Settings      │                               │
└───────────────┴───────────────────────────────┘
```

---

## Color System

The application should use a neutral base with dynamic notebook accents.

### Base Colors

Recommended base palette:

```text
Background:        #F7F8FA
Surface:           #FFFFFF
Surface Muted:     #F1F3F6
Text Primary:      #111827
Text Secondary:    #6B7280
Border:            #E5E7EB
Success:           #16A34A
Warning:           #F59E0B
Error:             #DC2626
Info:              #2563EB
```

### Dark Mode Palette

```text
Background:        #0B1120
Surface:           #111827
Surface Muted:     #1F2937
Text Primary:      #F9FAFB
Text Secondary:    #9CA3AF
Border:            #374151
Success:           #22C55E
Warning:           #FBBF24
Error:             #F87171
Info:              #60A5FA
```

### Notebook Accent Colors

Each notebook may use an accent color.

Examples:

```text
Legal notebook:        Indigo / Slate
Finance notebook:      Emerald / Blue
HR notebook:           Purple / Rose
Engineering notebook:  Cyan / Steel
Operations notebook:   Amber / Graphite
Marketing notebook:    Pink / Violet
```

The accent color should affect:

- notebook card border
- selected sidebar item
- background gradient
- buttons
- small badges
- loading indicators
- AI answer accent line

Do not recolor the entire UI aggressively. The accent should guide the user, not overwhelm them.

---

## Typography

Use a clean, modern sans-serif font.

Recommended fonts:

```text
Inter
Geist
Manrope
SF Pro
System UI
```

Typography hierarchy:

```text
Page title:        28–36px, bold
Section title:     20–24px, semibold
Card title:        16–18px, semibold
Body text:         14–16px, regular
Metadata:          12–13px, medium
Code/source text:  13–14px, monospace
```

AI answers should prioritize readability over decoration.

---

## Motion and Animation Guidelines

Animations should make the product feel alive, but they must not slow down work.

Recommended animation duration:

```text
Microinteractions: 150–250ms
Page transitions: 250–450ms
Background transitions: 600–1000ms
File processing animations: continuous but subtle
AI typing animation: adaptive based on response length
```

Recommended easing:

```text
ease-out
ease-in-out
cubic-bezier(0.22, 1, 0.36, 1)
```

Avoid linear animations except for loading progress indicators.

---

## Accessibility Rules for Motion

The app must respect reduced motion settings.

If the user has reduced motion enabled:

- disable floating background particles
- disable large transitions
- replace typing animation with instant text reveal
- replace animated gradients with static backgrounds
- keep simple opacity changes only

CSS concept:

```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
  }
}
```

---

# Main Screens

---

## 1. Login Screen

The login screen is the first impression. It should feel secure, elegant, and intelligent.

### Visual Goal

The login should communicate:

```text
This is a secure enterprise knowledge portal.
```

### Layout

Recommended layout:

```text
Left side:
- Brand name
- Short product description
- Animated background or abstract document intelligence visual

Right side:
- Login card
- Email field
- Password field
- Sign in button
- Optional company SSO button
```

Desktop layout:

```text
┌───────────────────────────┬───────────────────────────┐
│ Animated brand section    │ Login card                │
│                           │                           │
│ Abstract notebook visual  │ Email                     │
│ Floating documents        │ Password                  │
│ Soft gradient background  │ Sign in                   │
└───────────────────────────┴───────────────────────────┘
```

Mobile layout:

```text
┌───────────────────────────┐
│ Logo                      │
│ Login card                │
│ Animated background below │
└───────────────────────────┘
```

### Login Background Animation

Use a subtle animated background with:

- blurred gradient blobs
- floating document outlines
- thin moving lines suggesting data connections
- soft notebook-shaped cards drifting slowly
- low-opacity particles

The background should move slowly and feel calm.

Animation ideas:

```text
Floating document cards
Soft glowing grid
Gradient mesh movement
Slow orbiting dots
Lines connecting file icons to an AI node
```

Do not use intense neon effects.

### Login Card Animation

When the page loads:

1. Brand area fades in.
2. Login card slides up slightly.
3. Inputs appear with a small stagger.
4. Button appears last.

Suggested timing:

```text
Brand fade:        300ms
Card slide/fade:   450ms
Input stagger:     80ms between fields
Button fade:       200ms
```

### Login Button States

Default:

```text
Sign in
```

Loading:

```text
Signing in...
```

With animation:

- small spinner
- button disabled
- slight glow pulse using the brand accent color

Error:

```text
Invalid credentials. Please try again.
```

Error animation:

- small horizontal shake
- red border around invalid fields
- no aggressive flashing

---

## 2. Notebook Dashboard

The dashboard shows all notebooks created by the company or user.

### Visual Goal

The dashboard should feel like a library of intelligent business notebooks.

### Main Components

- Header with welcome message
- Search bar
- Create notebook button
- Notebook cards grid
- Recent activity section
- Optional filters by department, owner, or date

### Notebook Card Design

Each notebook card should include:

```text
Notebook icon
Notebook name
Short description
Document count
Last updated date
Owner or department
Status badge
Accent color
```

Example card:

```text
┌─────────────────────────────────────┐
│ [Icon] Legal Compliance             │
│ Internal policies and regulations   │
│                                     │
│ 18 documents · Updated today        │
│ Status: Ready                       │
└─────────────────────────────────────┘
```

### Notebook Card Animation

On page load:

- cards fade in with stagger
- each card lifts slightly on hover
- accent border becomes more visible on hover
- document count can softly animate from 0 to final value

Hover effect:

```text
translateY(-4px)
soft shadow increase
accent border opacity increase
```

Do not rotate cards or use exaggerated scaling.

### Create Notebook Modal

The modal should include:

- notebook name
- description
- color theme
- icon selection
- department/category

Animation:

- modal fades in
- background overlay blurs slightly
- form fields appear with subtle stagger

---

## 3. Notebook Workspace

This is the main area where users upload files and ask questions.

### Visual Goal

The workspace should feel like a focused research room for one business topic.

### Layout

Recommended layout:

```text
┌─────────────────────────────────────────────────────────┐
│ Notebook Header                                         │
├─────────────────────┬───────────────────────────────────┤
│ Files / Sources     │ Q&A Panel                         │
│                     │                                   │
│ Uploaded documents  │ AI answer area                    │
│ Processing status   │ Question input                    │
│ Source filters      │                                   │
└─────────────────────┴───────────────────────────────────┘
```

Alternative layout for large screens:

```text
Left panel:     Documents and notebook controls
Center panel:   AI conversation
Right panel:    Sources used / citations / metadata
```

### Notebook Header

Should display:

- notebook name
- description
- document count
- last updated
- active theme
- status indicator

Example:

```text
Legal Compliance
18 documents · Last updated 2 hours ago · Ready
```

---

## Dynamic Notebook Background

Each notebook can have a subtle dynamic background based on its selected theme.

### Purpose

The background helps the user feel they are inside a specific knowledge workspace.

It should not reduce readability.

### Background Types

Recommended background styles:

#### 1. Legal / Compliance

```text
Dark indigo gradient
Soft document grid
Thin line patterns
Low-opacity seal-like shapes
```

#### 2. Finance

```text
Emerald and navy gradient
Subtle chart lines
Soft spreadsheet grid pattern
Small animated data points
```

#### 3. HR

```text
Purple and slate gradient
Soft people-node network
Rounded abstract shapes
```

#### 4. Engineering

```text
Cyan and graphite gradient
Technical grid
Blueprint-inspired lines
Tiny animated nodes
```

#### 5. Operations

```text
Amber and dark gray gradient
Workflow lines
Subtle process blocks
```

### Background Animation

When switching notebooks:

1. Current background fades out.
2. New accent color blends in.
3. Pattern changes softly.
4. Notebook content remains stable.

Suggested transition:

```text
600–900ms
opacity + gradient-position transition
```

Important:

The background must always stay behind a readable surface layer.

Use overlays:

```css
background-overlay: rgba(255, 255, 255, 0.78);
backdrop-filter: blur(16px);
```

For dark mode:

```css
background-overlay: rgba(11, 17, 32, 0.74);
```

---

## 4. File Upload Experience

File upload is one of the most important interactions in the product.

It should feel clear, fast, and trustworthy.

### Upload Area Design

Use a large drag-and-drop card.

Default state:

```text
Drop PDF files here
or browse from your computer
```

Include:

- upload icon
- supported formats
- max file size
- security note
- optional batch upload support

Example:

```text
┌─────────────────────────────────────┐
│          Upload Documents           │
│                                     │
│   Drop PDF files here or browse     │
│                                     │
│   PDF only · Max 20 MB per file     │
└─────────────────────────────────────┘
```

### Drag Hover Animation

When the user drags files over the upload area:

- border becomes accent color
- background lightly changes
- upload icon moves upward slightly
- drop area scales very subtly

Recommended transform:

```text
scale(1.01)
```

Do not use large scaling.

### File Upload Animation

After file selection:

Each file appears as a row or card with:

```text
File icon
File name
File size
Upload progress
Extraction status
Indexing status
Final status
```

Example states:

```text
Uploading...
Extracting text...
Splitting into chunks...
Indexing...
Ready
Failed
```

### Processing Animation

Use a multi-stage progress indicator:

```text
Upload → Extract → Chunk → Index → Ready
```

Visual representation:

```text
[✓ Upload] ─ [✓ Extract] ─ [• Chunk] ─ [ ] Index ─ [ ] Ready
```

Animations:

- progress bar fills smoothly
- current stage pulses softly
- completed stages show checkmark
- failed stage shows red icon and explanation

### Upload Success Animation

When a file is ready:

- progress bar reaches 100%
- checkmark appears
- row background briefly flashes success color at low opacity
- document count updates

### Upload Failure State

Failure must be clear and useful.

Example:

```text
Could not extract readable text from this PDF. The file may be scanned or image-based.
```

Recommended actions:

```text
Try another file
Remove file
Enable OCR in a future version
```

Do not hide failed files silently.

---

## 5. AI Question Panel

The AI question panel is where users interact with the notebook.

### Visual Goal

The Q&A area should feel like a professional research assistant, not a casual chat app.

### Layout

Recommended structure:

```text
Answer area
Source citations
Follow-up suggestions
Question input
```

The question input should remain visible at the bottom of the Q&A panel.

### Question Input

Placeholder examples:

```text
Ask a question about this notebook...
Ask about the uploaded documents...
What does this policy say about remote work?
```

The placeholder must reinforce that the question should be document-related.

### Input Enhancements

Recommended features:

- character limit indicator
- disabled state if no documents exist
- warning if files are still processing
- keyboard shortcut: Enter to send, Shift+Enter for new line
- optional suggested questions based on document titles

---

## 6. AI Answer Animation

The AI response should feel thoughtful and grounded.

### Before Answer Starts

Show a thinking state:

```text
Searching notebook sources...
```

Then:

```text
Reading relevant document sections...
```

Then:

```text
Generating grounded answer...
```

This helps the user understand that the answer comes from files.

### Suggested Loading Sequence

```text
1. Searching sources
2. Finding relevant sections
3. Checking document evidence
4. Writing answer
```

Each step can appear as a small animated checklist.

Example:

```text
✓ Searching sources
✓ Finding relevant sections
• Writing answer
```

### Answer Text Animation

Use a streaming text effect or typewriter-style reveal.

Rules:

- reveal text smoothly
- do not make it too slow
- preserve paragraphs
- show citations only when available
- avoid blinking cursor if it becomes distracting

Recommended behavior:

```text
Short answer: stream normally
Long answer: stream by paragraph or sentence
Very long answer: show progressive sections
```

### Answer Card Design

Answer card should include:

```text
AI icon or notebook icon
Answer text
Source references
Confidence / evidence note if desired
Copy button
Regenerate button if allowed
```

Example:

```text
┌─────────────────────────────────────┐
│ Answer                              │
│                                     │
│ The document states that...         │
│                                     │
│ Sources:                            │
│ 1. policy.pdf, page 4               │
└─────────────────────────────────────┘
```

### Source Citation Animation

When the answer finishes:

- citations fade in
- source cards slide up slightly
- hovered source highlights matching answer section if implemented

Source cards should be compact but visible.

---

## 7. Blocked Answer State

When the system cannot answer because the documents do not contain enough evidence, the UI should not look like an error.

It should look like a controlled, expected system behavior.

### Message

```text
I could not find enough information in the uploaded documents to answer that question.
```

### Visual Design

Use:

- neutral warning style
- document search icon
- short explanation
- suggestion to ask about uploaded files

Example:

```text
No supporting information found

The uploaded documents do not contain enough relevant information to answer this question.
Try asking about a topic that appears in your notebook files.
```

### Animation

- soft fade-in
- small document icon appears
- no red error styling unless something actually failed

This is not a system failure. It is correct behavior.

---

## 8. Source Panel

A source panel helps the user trust the answer.

### Source Panel Content

Each source item should show:

```text
Document name
Page number
Chunk or section title
Short preview
Relevance indicator
```

Example:

```text
policy-remote-work.pdf
Page 4 · High relevance
"...employees may request remote work under..."
```

### Source Panel Animation

When an answer is generated:

- source panel updates after the answer starts
- sources fade in one by one
- the most relevant source appears first

### Source Hover Behavior

Hovering a source can:

- highlight the source card
- show a larger preview
- optionally highlight related answer text

---

## 9. Empty States

Empty states must guide the user clearly.

### No Notebooks

Message:

```text
Create your first notebook to start organizing company knowledge.
```

Action:

```text
Create notebook
```

Visual:

- simple notebook illustration
- soft background gradient
- no aggressive animation

### No Files in Notebook

Message:

```text
Upload PDF files to turn this notebook into a searchable knowledge source.
```

Action:

```text
Upload documents
```

### No Questions Yet

Message:

```text
Ask your first question about the uploaded files.
```

Optional suggested questions:

```text
Summarize the main points of these documents.
What are the most important requirements?
What deadlines are mentioned?
What risks are identified?
```

Only show suggested questions after documents are processed.

---

## 10. Suggested Questions

Suggested questions make the portal feel intelligent.

They should be generated from:

- document titles
- project description
- notebook name
- detected headings
- frequently mentioned terms

Examples:

```text
Summarize the uploaded documents.
What are the key obligations mentioned?
Which dates or deadlines appear in the files?
What risks are described?
What actions are recommended?
```

### Suggested Question Animation

- appear as small pills
- fade in after files are processed
- hover with slight lift
- click fills the question input

---

## 11. Document List Design

The document list should look organized and useful.

Each document row should show:

```text
File icon
File name
Page count
Upload date
Processing status
Actions
```

Actions:

```text
View details
Remove
Retry processing
```

Status badges:

```text
Processing
Ready
Failed
No readable text
```

### Document Row Animation

- new files slide in from top
- processing rows show subtle shimmer
- ready rows show checkmark
- failed rows show warning icon

---

## 12. Notebook Creation Experience

Creating a notebook should feel simple but meaningful.

### Create Notebook Fields

```text
Notebook name
Description
Department
Theme color
Notebook icon
```

### Theme Preview

As the user selects a color or icon, show a live preview of the notebook card.

Animation:

- color transition
- icon fade/scale
- background preview updates softly

---

## 13. Enterprise Features Visual Design

Since the portal is intended for companies, the UI should be ready for enterprise features.

Potential sections:

```text
Company workspace
Teams
Departments
Roles
Activity logs
Notebook permissions
Document access control
```

### Permissions UI

Use clear labels:

```text
Owner
Editor
Viewer
Restricted
```

Permissions should be shown with compact badges.

### Activity Log

Activity log items:

```text
User uploaded document
User asked question
Notebook was created
Document was removed
AI answer was generated
```

Visual style:

- timeline layout
- small icons
- timestamps
- calm gray background

---

## 14. Navigation Design

Recommended sidebar items:

```text
Dashboard
Notebooks
Recent Questions
Files
Teams
Settings
```

Sidebar behavior:

- collapsible
- icon + label
- selected item uses notebook or brand accent
- smooth width transition

Collapsed sidebar:

```text
Icons only
Tooltips on hover
```

Mobile navigation:

```text
Bottom navigation or slide-out drawer
```

---

## 15. Microinteractions

Microinteractions make the portal feel polished.

Recommended microinteractions:

```text
Button hover lift
Input focus glow
Card hover shadow
Notebook theme transition
File upload progress movement
Answer typing reveal
Citation fade-in
Copy button feedback
Source preview expansion
Toast notifications
```

### Copy Button Feedback

When copying an answer:

```text
Copied
```

Animation:

- icon changes to checkmark
- label changes for 1.5 seconds
- no large toast needed unless preferred

### Toast Notifications

Use toasts for:

```text
Notebook created
File uploaded
File processing failed
Answer copied
Document removed
```

Toast style:

- top-right or bottom-right
- small
- auto-dismiss
- icon + short message

---

## 16. Loading States

Loading states should be specific, not generic.

Bad:

```text
Loading...
```

Better:

```text
Loading notebooks...
Uploading document...
Extracting PDF text...
Searching document sources...
Generating answer...
```

Use skeleton loaders for:

- notebook cards
- document rows
- source panel
- answer card

Use spinners only for small inline actions.

---

## 17. Responsive Design

The application must work well on desktop, tablet, and mobile.

### Desktop

Recommended:

```text
Sidebar + main workspace + optional source panel
```

### Tablet

Recommended:

```text
Collapsible sidebar
Main workspace
Source panel as drawer
```

### Mobile

Recommended:

```text
Top bar
Notebook selector
Chat area
Files as separate tab
Sources as bottom sheet
```

On mobile, avoid showing too many panels at once.

---

## 18. Dark Mode

Dark mode should feel premium and comfortable.

Use:

- deep navy or slate background
- slightly lighter cards
- soft borders
- accent gradients
- reduced glow intensity

Avoid pure black backgrounds unless intentionally used.

Dark mode should preserve readability for:

- answers
- source previews
- document names
- metadata
- form fields

---

## 19. Component Style Guide

### Buttons

Primary button:

```text
Solid accent color
Rounded corners
Medium weight label
Subtle shadow
```

Secondary button:

```text
White or transparent background
Border
Neutral text
```

Danger button:

```text
Red text or red border
Avoid full red background unless confirming destructive action
```

### Cards

Cards should use:

```text
border-radius: 16px to 24px
soft shadow
light border
comfortable padding
```

### Inputs

Inputs should use:

```text
rounded corners
clear focus state
placeholder text
error message below field
```

### Badges

Badges should be small and meaningful.

Examples:

```text
Ready
Processing
Failed
Private
Shared
High relevance
```

---

## 20. Visual Hierarchy

The user should always know:

1. Which notebook is selected.
2. Which files are available.
3. Whether files are ready.
4. What question they asked.
5. Whether the answer is supported.
6. Which sources were used.

Avoid placing too many elements with equal visual weight.

---

## 21. Recommended Animation Library

For React, a good option is:

```text
Framer Motion
```

Use it for:

- page transitions
- card entrance animations
- modal animations
- answer reveal
- source panel transitions
- upload progress states

Keep animations reusable through shared variants.

Example animation concepts:

```ts
const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0 }
};

const cardHover = {
  y: -4,
  transition: { duration: 0.2 }
};
```

---

## 22. Suggested Page Transition Pattern

When moving between dashboard and notebook:

```text
Dashboard cards fade out
Selected notebook card expands slightly
Notebook workspace fades in
Background accent transitions to notebook theme
```

The transition should be quick and elegant, not cinematic.

Recommended duration:

```text
400–700ms
```

---

## 23. AI Answer Layout Variants

### Normal Answer

Use for regular answers.

```text
Answer
Source citations
Copy action
```

### Summary Answer

Use when the user asks for summaries.

```text
Short summary
Key points
Sources
```

### Comparison Answer

Use when comparing documents.

```text
Comparison table
Important differences
Sources per row
```

### Blocked Answer

Use when no document evidence exists.

```text
No supporting information found
Explanation
Suggestion
```

---

## 24. Notebook Theme Examples

### Legal Notebook Theme

```text
Accent: Indigo
Background: dark blue / slate gradient
Icon: scale, shield, document
Pattern: document grid
```

### Finance Notebook Theme

```text
Accent: Emerald
Background: navy / green gradient
Icon: chart, wallet, spreadsheet
Pattern: subtle chart lines
```

### Human Resources Notebook Theme

```text
Accent: Purple
Background: purple / slate gradient
Icon: users, profile, folder
Pattern: people-node network
```

### Engineering Notebook Theme

```text
Accent: Cyan
Background: graphite / blue gradient
Icon: gear, blueprint, terminal
Pattern: technical grid
```

### Operations Notebook Theme

```text
Accent: Amber
Background: graphite / amber gradient
Icon: workflow, checklist, boxes
Pattern: process flow lines
```

---

## 25. Important UX Warnings

Do not make the product feel like a toy.

The portal is for enterprise document consultation, so visual effects must support clarity.

Avoid:

```text
Too many gradients
Too many animated particles
Overly playful icons
Large bouncing animations
Distracting background movement
Chat bubbles that look like social messaging apps
Unclear source references
Hidden processing states
```

Prioritize:

```text
Readable answers
Visible document sources
Clear upload progress
Strong empty states
Fast navigation
Professional notebook identity
```

---

## 26. Design Acceptance Criteria

The visual design is successful when:

1. The user immediately understands that the portal works with notebooks and files.
2. The interface looks professional enough for business use.
3. Uploading files feels clear and reliable.
4. AI answers feel grounded in documents, not generic.
5. Sources are easy to find and understand.
6. Blocked answers feel intentional, not broken.
7. Notebook backgrounds add identity without hurting readability.
8. Animations improve clarity instead of distracting the user.
9. The system works well in desktop and mobile layouts.
10. The UI remains usable with reduced motion enabled.

---

## Final Design Summary

The portal should feel like an intelligent company notebook system.

Each notebook is a focused business knowledge space.  
Each file becomes part of that notebook’s searchable memory.  
Each answer must visually reinforce that it comes from uploaded sources.

The best visual direction is:

```text
NotebookLM-inspired structure
Enterprise-grade dashboard
Document-first AI interaction
Subtle motion
Dynamic notebook themes
Clear sources
Professional trust
```

The design should be modern and engaging, but never at the cost of clarity.
