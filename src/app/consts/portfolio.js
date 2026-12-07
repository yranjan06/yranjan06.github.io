// Home page content. Source of truth: CLAUDE.md (Ranjan's portfolio context).
// Only claims and numbers from that file. Lines marked TODO VERIFY are unconfirmed.

export const now = {
    meta: "dec 2026",
    rows: [
        { tag: "building", text: "<b>Tiny vLLM</b>, a workload-aware inference engine on free Kaggle GPUs: paged KV cache, continuous batching, prefix caching, chunked prefill." },
        { tag: "open source", text: "Working on <a href=\"https://github.com/dendrux/dendrux/issues/46\">dendrux #46</a>: per-block prompt <code>cache_control</code>. Earlier: a <a href=\"https://github.com/dpkp/kafka-python/pull/2712\">merged fix in kafka-python</a>." },
        { tag: "teaching", text: "Small vLLM group sessions in English and Hinglish, with a Local AI Workshop running week by week alongside." },
        { tag: "writing", text: "Before GPU Engineering, phase 5." },
    ],
};

export const inference = {
    lead: "What actually happens between a prompt arriving and a token coming out.",
    items: [
        {
            title: "Tiny vLLM",
            status: "in progress",
            wide: true,
            summary: "A workload-aware LLM serving engine I am building from scratch. A tiny version of vLLM that runs tiny models on free Kaggle GPUs, so every part of the serving stack is small enough to read, break and rebuild.",
            points: [
                "KV cache, PagedAttention, block allocator, scheduler",
                "continuous batching, prefix caching, chunked prefill",
            ],
            stack: ["python", "pytorch", "kaggle"],
            links: [], // TODO VERIFY: repo link, benchmark numbers
        },
        {
            title: "Tiny GPU Inference Engine",
            status: "v2",
            summary: "GPT-2 inference built sprint by sprint on a Kaggle Tesla T4. Frameworks hide where the time goes, so each step is measured and framed with the roofline model.",
            points: [
                "naive matmul, weight loading, forward pass, KV cache prefill / decode, Triton attention, INT8 matmul, GPU sampler",
                "TTFT / TPOT, KV cache memory at 128 / 256 / 512 / 1024 context",
            ],
            hardware: "Tesla T4 · 40 SMs · ~15.6 GB VRAM",
            stack: ["python", "pytorch", "triton", "cuda"],
            links: [], // TODO VERIFY: which sprints are done, repo link
        },
        {
            title: "Before GPU Engineering",
            status: "live",
            summary: "A free, public curriculum on the road to GPU work, with 560+ stars and 70+ forks on GitHub. It picks up where my 33-chapter GPU Learning Series left off.",
            metric: { value: "57+", label: "live chapters, phase 5 in progress" }, // TODO VERIFY current count
            stack: ["writing", "gpu", "open"],
            links: [
                { label: "github", href: "https://github.com/BEFORE-GPU-ENGINEERING/BEFORE-GPU-ENGINEERING" },
                // TODO VERIFY: yranjan06.github.io/GPU-Learning-Series returns 404 (no public repo); add its new URL here
            ],
        },
    ],
};

export const projects = {
    lead: "AI systems I shipped end to end: voice agents, retrieval, tool servers, models.",
    items: [
        {
            title: "Artha",
            summary: "A voice-first personal finance agent. Custom ReAct loop with no LangChain, and barge-in detection with a generation counter. Rebuilt from scratch several times.",
            stack: ["fastapi", "websockets", "groq whisper", "llama 3.3 70b", "sarvam bulbul v3"],
            links: [{ label: "github", href: "https://github.com/yranjan06/Artha" }],
        },
        {
            // TODO VERIFY: left out of one past application on purpose. Keep it here?
            title: "WEBGhosting MCP",
            status: "open source",
            summary: "A browser agent server in Go that lets agents work with live websites. Rule-based matching first, LLM reasoning as the fallback. Works with Claude, Cursor and any OpenAI-compatible model.",
            metric: { value: "34", label: "tools" },
            stack: ["go", "mcp"],
            links: [{ label: "github", href: "https://github.com/yranjan06/WEBGhosting-MCP" }],
        },
        {
            title: "RAG Assistant",
            summary: "Hybrid retrieval (vector + BM25) fused with min-max normalization and weights. Compared 3 chunking strategies, including semantic chunking at the percentile breakpoint.",
            metric: { value: "0.72 -> 0.89", label: "RAGAS faithfulness" },
            stack: ["chromadb", "fastapi", "streamlit", "groq", "ragas", "docker"],
            links: [{ label: "github", href: "https://github.com/yranjan06/rag-assistant" }],
        },
        {
            title: "Audio Genre Classifier",
            status: "live demo",
            summary: "Five milestones: XGBoost, then CNN, CRNN and fine-tuned HuBERT, then an ensemble. Phased fine-tuning, test-time augmentation, stacked audio regularization.",
            metric: { value: "0.9460", label: "macro F1" },
            stack: ["pytorch", "huggingface", "wandb", "gradio"],
            links: [
                { label: "github", href: "https://github.com/yranjan06/audio-genre-dl-pipeline" },
                { label: "demo", href: "https://huggingface.co/spaces/imranjan/audio-genre-classifier" },
            ],
        },
        {
            title: "AI Voice Assistant",
            summary: "A 3-tier intent classifier: regex first, then keywords, then an LLM fallback. Tools for file operations, code generation and web search, plus session memory.",
            stack: ["python", "groq whisper"],
            links: [{ label: "github", href: "https://github.com/yranjan06/ai-voice-assistant" }],
        },
        {
            title: "VedaCure",
            status: "nonprofit",
            summary: "Voice-first Hindi AI for SarvaSetu, grounded in Satyarth Prakash with a JSONL vector corpus. Now pivoting into a live voice mentor that teaches kids mantra pronunciation with real-time correction.",
            stack: ["voice", "hindi", "vector search"],
            links: [], // TODO VERIFY: github.com/yranjan06/VedaCure returns 404 (private or renamed?)
        },
    ],
};

export const hackathons = [
    { title: "KshetraAI", event: "syngenta iitm hackathon 2026", text: "AI field force intelligence with LambdaRank, evaluated with NDCG@5.", stack: ["lambdarank", "ndcg@5"], link: "https://github.com/yranjan06/KshetraAI" },
    { title: "ClaimDrift", event: "multi-agent", text: "A multi-agent detector for scientific claim drift.", stack: ["next.js", "vertex ai", "elasticsearch"], link: "https://github.com/yranjan06/ClaimDrift" },
    { title: "Off-Duty", event: "google cloud hackathon · mongodb track", text: "An inventory-aware cafe ordering agent built around dynamic bundling.", stack: ["mongodb", "google cloud"] },
    { title: "FILLO v2", event: "claude code hackathon", text: "A multi-agent job application engine.", stack: ["crewai", "browser-use", "inngest", "litellm", "qdrant"], link: "https://github.com/yranjan06/FILLO" },
    { title: "PR Review Agent", event: "numeo ai hiring challenge", text: "Analyzer, Critic, Decision Engine and GitHub Writer agents with 3-tier routing.", stack: ["multi-agent", "langfuse"] },
    { title: "Finno / Memoria", event: "goreach finance take-home", text: "A stateful finance agent in under 300 lines of raw Python, no frameworks.", stack: ["python", "groq"], link: "https://github.com/yranjan06/finno" },
    { title: "DevRadar", event: "wikithon 2025 · hydradb track", text: "Built for the HydraDB track.", stack: ["hydradb"], link: "https://github.com/yranjan06/devradar" },
];

export const teaching = {
    lead: "If I can teach it in Hinglish on a whiteboard, I probably understand it.",
    rows: [
        { tag: "lectures", text: "<b>Small vLLM group sessions.</b> Building a small vLLM from scratch on Kaggle. Prerequisites cover the transformer workflow, KV cache, PagedAttention, prefix caching and continuous batching. English and Hinglish, on hand-drawn Miro slides." },
        { tag: "workshop", text: "<b>Local AI Workshop</b>, week by week alongside the vLLM series." },
        { tag: "class", text: "<b>llm-compressor architecture</b>, a special class based on my own article about it." },
        { tag: "hindi", text: "<b>\"Life of a Prompt\"</b>, vLLM internals explained by following one prompt through the system." },
        { tag: "video", text: "Animated explainers of my inference engine on <a href=\"https://www.youtube.com/@Port_8181\">YouTube @Port_8181</a>." },
        { tag: "notes", text: "Chapter-by-chapter sketch notes on LLM serving: paged attention, batching, the scheduler." },
        { tag: "writing", text: "<a href=\"https://medium.com/@ranjanydv.code\">Medium</a>, LinkedIn and X." },
    ],
};

export const experience = {
    org: "SarvaSetu Foundation",
    role: "Technology and Data Infrastructure Lead",
    was: "started as Data Curator / Digital Curator Management Intern",
    meta: "remote", // TODO VERIFY dates: Jan 2025 to present, or Jan 2024 to Mar 2025?
    text: "A nonprofit that connects ITI and polytechnic graduates from Bihar and Andhra Pradesh with jobs abroad, through free German, Italian and Japanese language training. I make all the technical decisions for a small non-technical team.",
    points: [
        "Rebuilt and deployed <b>sarvasetu.org</b>: Firebase Hosting, Google Apps Script backend, SEO, branch-protected repo.",
        "Built a student achievers showcase with score-based registration filtering (25+ to register for the next batch) and enrollment verification.",
        "Building a quiz platform and student portal for 6,000+ students with Vite, React, Firebase Auth and Firestore.", // TODO VERIFY: shipped or in progress?
        "Building VedaCure, a voice-first AI project for the foundation.",
    ],
    stack: ["firebase", "apps script", "vite", "react", "firestore"],
    earlier: [
        { tag: "azure cdc", text: "CosmosDB (CDC) to ADF to ADLS to Synapse, with SCD-1 upserts via MERGE. Latency went from hours to minutes." },
        { tag: "lakehouse", text: "Medallion bronze / silver / gold with PySpark and Delta Lake, metadata-driven ingestion across 50+ tables." },
    ],
};

export const skills = [
    { name: "inference / gpu", items: ["cuda basics", "triton", "kv cache", "paged attention", "continuous batching", "prefix caching", "chunked prefill", "int8 quantization", "ttft / tpot", "roofline analysis", "vllm internals", "kaggle t4"] },
    { name: "languages", items: ["python", "sql", "go", "c++ (learning)"] },
    { name: "ml / dl", items: ["pytorch", "hf transformers", "fine-tuning", "cnn / crnn", "hubert", "xgboost", "wandb"] },
    { name: "llm / agents", items: ["custom react loops", "multi-agent systems", "rag", "ragas evals", "tool calling", "mcp", "langfuse", "logfire"] },
    { name: "voice", items: ["groq whisper stt", "sarvam tts", "barge-in handling", "websockets"] },
    { name: "backend", items: ["fastapi", "async", "rest", "websockets", "docker"] },
    { name: "data", items: ["chromadb", "qdrant", "elasticsearch", "postgresql", "mongodb", "pyspark", "delta lake"] },
    { name: "cloud", items: ["gcp firebase", "vertex ai", "cloud run", "azure adf", "synapse", "adls", "cosmosdb", "aws lambda"] },
    { name: "frontend", items: ["next.js", "react", "vite", "streamlit", "gradio"] },
];
