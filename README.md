# pi2ui-design

Agent-2-UI design research project.

This repository collects and abstracts design material from the existing pi-agent
application ecosystem. The initial source is the A2V pi-agent project docs under
`/home/agent/a2v-pi-prj/docs`.

## Docs

- [Research Notes](docs/pi-agent-ecosystem-research.md): extracted pi-agent ecosystem patterns and reusable concepts.
- [Agent-2-UI Design Brief](docs/agent-2-ui-design-brief.md): first design brief for turning agent state, tools, assets, and workflow events into UI primitives.
- [Frontend Framework Research](docs/frontend-framework-research.md): frontend framework research ordered by relevance: pi-agent ecosystem, React ecosystem, and A2UI/AG-UI design.
- [React A2UI Multimedia Component Design](docs/react-a2ui-multimedia-component-design.md): React-only component model for AI-generated multimedia workflows.
- [AI Generated Content Feature Components](docs/ai-generated-content-feature-components.md): composable React feature components for AI-generated content states and artifacts.
- [A2UI Resource URI Design](docs/a2ui-resource-uri-design.md): URI scheme for generated content, versions, metadata, provenance, validation, cost, and review.

## Current Scope

The current research focuses on:

- session and workflow state as the UI backbone
- agent tools as explicit UI-progress steps
- asset, copy, prompt, review, and job resources
- annotation-driven revision loops
- SSE or polling based progress delivery
- separation between conversational messages and durable business state
- frontend framework choices for agent workflow UIs
- AI-native React component primitives for queues, streaming, regeneration, versions, validation, and cost visibility
