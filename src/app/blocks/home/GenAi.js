const genAiProjects = [
    {
        title: "Document Intelligence",
        eyebrow: "RAG assistant | Hybrid retrieval | RAGAS evaluated",
        description: "Production-style RAG system that ingests PDFs, stores embeddings in ChromaDB, retrieves context with Vector + BM25 search, and answers through Groq Llama 3.3.",
        href: "/projects#rag-assistant",
        youtube: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        metrics: [
            { label: "Faithfulness", value: "0.89" },
            { label: "Answer Relevancy", value: "0.85" },
            { label: "Context Precision", value: "0.88" },
        ],
        techs: ["PyMuPDF", "FastEmbed", "ChromaDB", "BM25", "Groq Llama 3.3", "FastAPI", "Streamlit", "RAGAS"],
    },
    {
        title: "Voice AI Agent",
        eyebrow: "Voice assistant | Tool execution | Human-in-the-loop",
        description: "Voice controlled local AI agent that accepts mic or uploaded audio, transcribes with Groq Whisper, classifies intent in 3 tiers, executes sandboxed tools, and displays results in Gradio.",
        href: "/projects#ai-voice-assistant",
        youtube: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        metrics: [
            { label: "STT latency", value: "Sub-2s" },
            { label: "Intent classifier", value: "3-tier" },
            { label: "Session memory", value: "10 turns" },
        ],
        techs: ["Groq Whisper", "Groq Llama 3.3", "Gradio", "DuckDuckGo", "Python", "Regex", "Session Memory", "Sandboxed file ops"],
    },
    {
        title: "WEBGhosting MCP",
        eyebrow: "Browser MCP | Stealth Playwright | Voice-controlled web agent",
        description: "Go-based MCP server that wraps Playwright so AI agents can browse the live web, perceive DOM context, run extraction tasks, manage tabs, and operate through a Sarvam voice wrapper.",
        href: "/projects#webghosting-mcp",
        youtube: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        metrics: [
            { label: "MCP tools", value: "34" },
            { label: "Stealth scripts", value: "22" },
            { label: "Execution model", value: "3-tier" },
        ],
        techs: ["Go", "Playwright", "MCP", "Sarvam Voice", "LLM Orchestrator", "Stealth Engine", "Multi-tab Browser", "JSON extraction"],
    },
];

export default () => /*html*/ `
    <section class="notes gen-ai">
        <div class="notes__header">
            <h2 class="h2">dl // gen ai</h2>
            <div class="gen-ai__subtitle">featured ai/ml projects</div>
        </div>
        <div class="gen-ai__list">
            ${genAiProjects
                .map(
                    (project) => /*html*/ `
                        <div class="project gen-ai-card">
                            <ul class="project__techs">
                                ${project.techs
                                    .map((tech) => `<li class="project__tech">${tech}</li>`)
                                    .join("")}
                            </ul>
                            
                            <div class="project__content">
                                <div class="gen-ai-card__eyebrow">${project.eyebrow}</div>
                                <div class="project__name">${project.title}</div>
                                <div class="project__description">${project.description}</div>
                                <div class="gen-ai-card__metrics">
                                    ${project.metrics
                                        .map(
                                            (metric) => /*html*/ `
                                                <span class="gen-ai-card__metric">
                                                    <strong>${metric.value}</strong>
                                                    ${metric.label}
                                                </span>
                                            `
                                        )
                                        .join("")}
                                </div>
                                <div class="project__links">
                                    <a href="${project.href}" class="button">Details =></a>
                                    <a href="${project.youtube}" target="_blank" rel="noopener noreferrer" class="button">Youtube =></a>
                                </div>
                            </div>
                        </div>
                    `
                )
                .join("")}
        </div>
    </section>
`;
