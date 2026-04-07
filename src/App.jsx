import { useState, useRef } from "react";

const GROQ_MODEL = "llama-3.3-70b-versatile";
const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

const T = {
    bg: "#080c14",
    surface: "#0f1623",
    surfaceAlt: "#161f30",
    surfaceHover: "#1c2840",
    border: "#1a2540",
    borderBright: "#243554",
    accent: "#00d4aa",
    accentDim: "#009e7e",
    accentGlow: "rgba(0,212,170,0.12)",
    blue: "#5b9cf6",
    amber: "#f6a83b",
    red: "#f26b6b",
    green: "#4ade80",
    purple: "#b197fc",
    text: "#dce8f5",
    textSub: "#8da4c0",
    textMuted: "#4a6280",
    mono: "'JetBrains Mono', 'Fira Code', monospace",
    sans: "'DM Sans', system-ui, sans-serif",
};

const METHOD = {
    GET: { bg: "#0b2e1c", text: "#4ade80", border: "#14532d" },
    POST: { bg: "#0c2248", text: "#5b9cf6", border: "#1e3a8a" },
    PUT: { bg: "#2a1a06", text: "#f6a83b", border: "#92400e" },
    PATCH: { bg: "#281606", text: "#fb923c", border: "#9a3412" },
    DELETE: { bg: "#2a0e0e", text: "#f26b6b", border: "#991b1b" },
};

const EXAMPLES = [
    "A task management API with user auth, projects, tasks with priorities and due dates, and team collaboration",
    "An e-commerce API with products, categories, cart, orders, payments, and user reviews",
    "A social media API with posts, comments, likes, follows, and direct messaging",
    "A blog platform API with articles, tags, authors, comments, and full-text search",
];

const SYSTEM_PROMPT = `You are an expert API designer. Generate a complete, production-quality OpenAPI 3.0 specification based on the user's description.

Return ONLY a valid JSON object (no markdown, no backticks, no preamble) with this exact structure:
{
  "openapi": "3.0.0",
  "info": { "title": "...", "version": "1.0.0", "description": "..." },
  "servers": [{ "url": "https://api.example.com/v1", "description": "Production" }],
  "tags": [...],
  "paths": { ... },
  "components": { "schemas": { ... }, "securitySchemes": { ... } }
}

Requirements:
- Include 8-15 realistic endpoints covering CRUD operations
- Use proper HTTP methods (GET, POST, PUT, PATCH, DELETE)
- Include path params, query params, and request bodies where appropriate
- Define reusable schemas in components/schemas
- Add Bearer token authentication where relevant
- Include meaningful descriptions for all operations
- Add realistic response codes (200, 201, 400, 401, 404, 422, 500)
- Group endpoints with tags
- Use $ref for schema references

Return ONLY the JSON. Nothing else.`;

function MethodBadge({ method }) {
    const c = METHOD[method] || METHOD.GET;
    return (
        <span
            style={{
                fontFamily: T.mono,
                fontSize: 11,
                fontWeight: 700,
                background: c.bg,
                color: c.text,
                border: `1px solid ${c.border}`,
                padding: "2px 10px",
                borderRadius: 4,
                letterSpacing: "0.06em",
                minWidth: 60,
                textAlign: "center",
                display: "inline-block",
                flexShrink: 0,
            }}
        >
            {method}
        </span>
    );
}

function StatusBadge({ code }) {
    const color = code < 300 ? T.green : code < 400 ? T.blue : T.red;
    return (
        <span
            style={{
                fontFamily: T.mono,
                fontSize: 11,
                color,
                background: `${color}15`,
                border: `1px solid ${color}35`,
                padding: "2px 7px",
                borderRadius: 3,
                flexShrink: 0,
            }}
        >
            {code}
        </span>
    );
}

function CopyBtn({ text }) {
    const [done, setDone] = useState(false);
    return (
        <button
            onClick={() => {
                navigator.clipboard.writeText(text);
                setDone(true);
                setTimeout(() => setDone(false), 2000);
            }}
            style={{
                background: done ? T.accentGlow : "transparent",
                border: `1px solid ${done ? T.accent : T.border}`,
                color: done ? T.accent : T.textMuted,
                padding: "4px 12px",
                borderRadius: 5,
                cursor: "pointer",
                fontFamily: T.mono,
                fontSize: 11,
                transition: "all 0.18s",
                flexShrink: 0,
            }}
        >
            {done ? "✓ copied" : "copy"}
        </button>
    );
}

function SyntaxLine({ line }) {
    const keyMatch = line.match(/^(\s*)("(?:[^"\\]|\\.)*")(\s*:)(.*)/);
    if (keyMatch) {
        const [, indent, key, colon, rest] = keyMatch;
        const val = rest.trim();
        let valColor = T.textSub;
        if (val.startsWith('"')) valColor = T.green;
        else if (
            val === "true" ||
            val === "false" ||
            val === "true," ||
            val === "false,"
        )
            valColor = T.amber;
        else if (val === "null" || val === "null,") valColor = T.textMuted;
        else if (/^-?\d/.test(val)) valColor = T.purple;
        return (
            <span>
                {indent}
                <span style={{ color: T.blue }}>{key}</span>
                <span style={{ color: T.textMuted }}>{colon}</span>
                <span style={{ color: valColor }}>{rest}</span>
            </span>
        );
    }
    const val = line.trim();
    let color = T.textSub;
    if (val.startsWith('"')) color = T.green;
    else if (/^(true|false),?$/.test(val)) color = T.amber;
    else if (/^null,?$/.test(val)) color = T.textMuted;
    else if (/^-?\d/.test(val)) color = T.purple;
    else if (/^[{}\[\]],?$/.test(val)) color = T.textMuted;
    return <span style={{ color }}>{line}</span>;
}

function EndpointCard({ endpoint, defaultOpen }) {
    const [open, setOpen] = useState(defaultOpen);
    const op = endpoint.operation || {};
    const responses = op.responses || {};

    return (
        <div
            style={{
                border: `1px solid ${open ? T.borderBright : T.border}`,
                borderRadius: 8,
                marginBottom: 6,
                overflow: "hidden",
                background: open ? T.surfaceAlt : T.surface,
                transition: "border-color 0.2s, background 0.2s",
            }}
        >
            <button
                onClick={() => setOpen(!open)}
                style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "11px 16px",
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    textAlign: "left",
                }}
            >
                <MethodBadge method={endpoint.method} />
                <span
                    style={{
                        fontFamily: T.mono,
                        fontSize: 13,
                        color: T.text,
                        flex: 1,
                        wordBreak: "break-all",
                    }}
                >
                    {endpoint.path}
                </span>
                {op.summary && (
                    <span
                        style={{
                            fontSize: 12,
                            color: T.textSub,
                            marginRight: 8,
                            flexShrink: 0,
                            maxWidth: 220,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                        }}
                    >
                        {op.summary}
                    </span>
                )}
                <span
                    style={{
                        color: T.textMuted,
                        fontSize: 11,
                        transform: open ? "rotate(90deg)" : "none",
                        transition: "transform 0.2s",
                        flexShrink: 0,
                    }}
                >
                    ▶
                </span>
            </button>

            {open && (
                <div
                    style={{
                        padding: "0 16px 16px",
                        borderTop: `1px solid ${T.border}`,
                    }}
                >
                    {op.description && (
                        <p
                            style={{
                                color: T.textSub,
                                fontSize: 13,
                                margin: "12px 0 0",
                                lineHeight: 1.65,
                            }}
                        >
                            {op.description}
                        </p>
                    )}
                    {op.tags?.length > 0 && (
                        <div
                            style={{
                                display: "flex",
                                gap: 6,
                                marginTop: 10,
                                flexWrap: "wrap",
                            }}
                        >
                            {op.tags.map((tag) => (
                                <span
                                    key={tag}
                                    style={{
                                        fontSize: 11,
                                        color: T.purple,
                                        background: `${T.purple}15`,
                                        border: `1px solid ${T.purple}35`,
                                        padding: "2px 9px",
                                        borderRadius: 20,
                                        fontFamily: T.mono,
                                    }}
                                >
                                    {tag}
                                </span>
                            ))}
                        </div>
                    )}
                    {op.parameters?.length > 0 && (
                        <div style={{ marginTop: 16 }}>
                            <div
                                style={{
                                    fontSize: 10,
                                    color: T.textMuted,
                                    fontFamily: T.mono,
                                    letterSpacing: "0.1em",
                                    marginBottom: 8,
                                    textTransform: "uppercase",
                                }}
                            >
                                parameters
                            </div>
                            <div
                                style={{
                                    background: T.bg,
                                    border: `1px solid ${T.border}`,
                                    borderRadius: 6,
                                    overflow: "hidden",
                                }}
                            >
                                {op.parameters.map((p, i) => (
                                    <div
                                        key={i}
                                        style={{
                                            display: "grid",
                                            gridTemplateColumns:
                                                "140px 70px 70px 45px 1fr",
                                            gap: 12,
                                            padding: "8px 14px",
                                            fontSize: 12,
                                            borderBottom:
                                                i < op.parameters.length - 1
                                                    ? `1px solid ${T.border}`
                                                    : "none",
                                            alignItems: "center",
                                        }}
                                    >
                                        <span
                                            style={{
                                                color: T.accent,
                                                fontFamily: T.mono,
                                                overflow: "hidden",
                                                textOverflow: "ellipsis",
                                                whiteSpace: "nowrap",
                                            }}
                                        >
                                            {p.name}
                                        </span>
                                        <span
                                            style={{
                                                color: T.blue,
                                                fontFamily: T.mono,
                                            }}
                                        >
                                            {p.in}
                                        </span>
                                        <span
                                            style={{
                                                color: T.amber,
                                                fontFamily: T.mono,
                                            }}
                                        >
                                            {p.schema?.type || "string"}
                                        </span>
                                        <span
                                            style={{
                                                color: p.required
                                                    ? T.red
                                                    : T.textMuted,
                                                fontFamily: T.mono,
                                                fontSize: 11,
                                            }}
                                        >
                                            {p.required ? "req" : "opt"}
                                        </span>
                                        <span style={{ color: T.textSub }}>
                                            {p.description || "—"}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    {op.requestBody && (
                        <div style={{ marginTop: 16 }}>
                            <div
                                style={{
                                    fontSize: 10,
                                    color: T.textMuted,
                                    fontFamily: T.mono,
                                    letterSpacing: "0.1em",
                                    marginBottom: 8,
                                    textTransform: "uppercase",
                                }}
                            >
                                request body
                            </div>
                            <pre
                                style={{
                                    background: T.bg,
                                    border: `1px solid ${T.border}`,
                                    borderRadius: 6,
                                    padding: "12px 14px",
                                    fontFamily: T.mono,
                                    fontSize: 12,
                                    color: T.textSub,
                                    lineHeight: 1.7,
                                    margin: 0,
                                    overflowX: "auto",
                                    textAlign: "left",
                                }}
                            >
                                {JSON.stringify(
                                    op.requestBody?.content?.[
                                        "application/json"
                                    ]?.schema || op.requestBody,
                                    null,
                                    2,
                                )}
                            </pre>
                        </div>
                    )}
                    {Object.keys(responses).length > 0 && (
                        <div style={{ marginTop: 16 }}>
                            <div
                                style={{
                                    fontSize: 10,
                                    color: T.textMuted,
                                    fontFamily: T.mono,
                                    letterSpacing: "0.1em",
                                    marginBottom: 8,
                                    textTransform: "uppercase",
                                }}
                            >
                                responses
                            </div>
                            <div
                                style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: 5,
                                }}
                            >
                                {Object.entries(responses).map(
                                    ([code, resp]) => (
                                        <div
                                            key={code}
                                            style={{
                                                display: "flex",
                                                gap: 12,
                                                alignItems: "center",
                                                padding: "7px 14px",
                                                background: T.bg,
                                                borderRadius: 5,
                                                border: `1px solid ${T.border}`,
                                            }}
                                        >
                                            <StatusBadge
                                                code={parseInt(code)}
                                            />
                                            <span
                                                style={{
                                                    fontSize: 13,
                                                    color: T.textSub,
                                                }}
                                            >
                                                {resp.description || "—"}
                                            </span>
                                        </div>
                                    ),
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

function SchemaCard({ name, schema }) {
    const [open, setOpen] = useState(false);
    const props = schema.properties || {};
    const required = schema.required || [];
    return (
        <div
            style={{
                border: `1px solid ${T.border}`,
                borderRadius: 8,
                marginBottom: 6,
                background: T.surface,
                overflow: "hidden",
            }}
        >
            <button
                onClick={() => setOpen(!open)}
                style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "11px 16px",
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                }}
            >
                <span
                    style={{
                        color: T.purple,
                        fontFamily: T.mono,
                        fontSize: 13,
                        fontWeight: 500,
                    }}
                >
                    {name}
                </span>
                <span
                    style={{
                        color: T.textMuted,
                        fontFamily: T.mono,
                        fontSize: 11,
                        background: `${T.purple}12`,
                        border: `1px solid ${T.purple}25`,
                        padding: "1px 7px",
                        borderRadius: 3,
                    }}
                >
                    {schema.type || "object"}
                </span>
                <span style={{ flex: 1 }} />
                <span
                    style={{
                        color: T.textMuted,
                        fontSize: 11,
                        fontFamily: T.mono,
                    }}
                >
                    {Object.keys(props).length} props
                </span>
                <span
                    style={{
                        color: T.textMuted,
                        fontSize: 11,
                        transform: open ? "rotate(90deg)" : "none",
                        transition: "transform 0.2s",
                        marginLeft: 8,
                    }}
                >
                    ▶
                </span>
            </button>
            {open && (
                <div
                    style={{
                        borderTop: `1px solid ${T.border}`,
                        background: T.bg,
                    }}
                >
                    {Object.entries(props).map(([pName, pSchema], i) => (
                        <div
                            key={pName}
                            style={{
                                display: "grid",
                                gridTemplateColumns: "160px 90px 50px 1fr",
                                gap: 12,
                                padding: "8px 16px",
                                fontSize: 12,
                                borderBottom:
                                    i < Object.keys(props).length - 1
                                        ? `1px solid ${T.border}30`
                                        : "none",
                                alignItems: "center",
                            }}
                        >
                            <span
                                style={{
                                    fontFamily: T.mono,
                                    color: T.accent,
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                }}
                            >
                                {pName}
                            </span>
                            <span
                                style={{ fontFamily: T.mono, color: T.amber }}
                            >
                                {pSchema.type ||
                                    pSchema.$ref?.split("/").pop() ||
                                    "any"}
                            </span>
                            <span
                                style={{
                                    color: required.includes(pName)
                                        ? T.red
                                        : T.textMuted,
                                    fontFamily: T.mono,
                                    fontSize: 11,
                                }}
                            >
                                {required.includes(pName) ? "req" : "opt"}
                            </span>
                            <span style={{ color: T.textSub }}>
                                {pSchema.description ||
                                    (pSchema.example != null
                                        ? `e.g. ${pSchema.example}`
                                        : "—")}
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default function APIBlueprint() {
    const [prompt, setPrompt] = useState("");
    const [loading, setLoading] = useState(false);
    const [spec, setSpec] = useState(null);
    const [endpoints, setEndpoints] = useState([]);
    const [activeTab, setActiveTab] = useState("explorer");
    const [error, setError] = useState(null);
    const [loadingMsg, setLoadingMsg] = useState("");

    const MSGS = [
        "Parsing requirements...",
        "Designing schemas...",
        "Mapping endpoints...",
        "Generating spec...",
        "Almost there...",
    ];

    const generate = async () => {
        if (!prompt.trim()) return;
        setLoading(true);
        setError(null);
        setSpec(null);
        setEndpoints([]);
        let idx = 0;
        setLoadingMsg(MSGS[0]);
        const iv = setInterval(() => {
            idx = (idx + 1) % MSGS.length;
            setLoadingMsg(MSGS[idx]);
        }, 1800);
        try {
            const res = await fetch(GROQ_API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${import.meta.env.VITE_GROQ_API_KEY}`,
                },
                body: JSON.stringify({
                    model: GROQ_MODEL,
                    max_tokens: 4000,
                    temperature: 0.3,
                    messages: [
                        { role: "system", content: SYSTEM_PROMPT },
                        { role: "user", content: prompt },
                    ],
                }),
            });
            const data = await res.json();
            if (data.error) throw new Error(data.error.message);
            const raw = data.choices?.[0]?.message?.content || "";
            const match = raw.match(/\{[\s\S]*\}/);
            if (!match) throw new Error("No JSON in response");
            const parsed = JSON.parse(match[0]);
            setSpec(parsed);
            const eps = [];
            Object.entries(parsed.paths || {}).forEach(([path, methods]) => {
                Object.entries(methods).forEach(([method, op]) => {
                    if (
                        ["get", "post", "put", "patch", "delete"].includes(
                            method,
                        )
                    )
                        eps.push({
                            path,
                            method: method.toUpperCase(),
                            operation: op,
                        });
                });
            });
            setEndpoints(eps);
            setActiveTab("explorer");
        } catch (e) {
            setError(
                e.message || "Generation failed. Check your Groq API key.",
            );
        } finally {
            clearInterval(iv);
            setLoading(false);
        }
    };

    const exportJSON = () => {
        if (!spec) return;
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
            new Blob([JSON.stringify(spec, null, 2)], {
                type: "application/json",
            }),
        );
        a.download = "openapi.json";
        a.click();
    };

    const exportYAML = () => {
        if (!spec) return;
        const toYaml = (obj, indent = 0) => {
            const pad = "  ".repeat(indent);
            if (obj === null || obj === undefined) return "null";
            if (typeof obj === "boolean" || typeof obj === "number")
                return String(obj);
            if (typeof obj === "string") {
                if (/[:\n#'"{}[\],&*?|<>=!%@`]/.test(obj) || obj.trim() !== obj)
                    return `"${obj.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
                return obj;
            }
            if (Array.isArray(obj)) {
                if (!obj.length) return "[]";
                return (
                    "\n" +
                    obj
                        .map(
                            (v) =>
                                `${pad}- ${toYaml(v, indent + 1).trimStart()}`,
                        )
                        .join("\n")
                );
            }
            const entries = Object.entries(obj);
            if (!entries.length) return "{}";
            return (
                "\n" +
                entries
                    .map(([k, v]) => {
                        const val = toYaml(v, indent + 1);
                        return val.startsWith("\n")
                            ? `${pad}${k}:${val}`
                            : `${pad}${k}: ${val}`;
                    })
                    .join("\n")
            );
        };
        const lines = Object.entries(spec)
            .map(([k, v]) => {
                const val = toYaml(v, 1);
                return val.startsWith("\n") ? `${k}:${val}` : `${k}: ${val}`;
            })
            .join("\n");
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([lines], { type: "text/yaml" }));
        a.download = "openapi.yaml";
        a.click();
    };

    const schemas = spec?.components?.schemas || {};
    const grouped = {};
    endpoints.forEach((ep) => {
        const tag = ep.operation?.tags?.[0] || "other";
        if (!grouped[tag]) grouped[tag] = [];
        grouped[tag].push(ep);
    });
    const rawJson = spec ? JSON.stringify(spec, null, 2) : "";
    const rawLines = rawJson.split("\n");

    return (
        <div
            style={{
                minHeight: "100vh",
                background: T.bg,
                color: T.text,
                fontFamily: T.sans,
            }}
        >
            <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600&family=JetBrains+Mono:wght@400;500;700&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${T.border}; border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: ${T.borderBright}; }
        button { transition: all 0.15s; }
        button:focus, textarea:focus { outline: none; }
        .chip-ex:hover { border-color: ${T.accent} !important; color: ${T.accent} !important; }
        .tab-btn:hover { color: ${T.text} !important; }
        .gen-btn:hover:not(:disabled) { background: ${T.accentDim} !important; }
        .dl-btn:hover { background: ${T.surfaceHover} !important; border-color: ${T.borderBright} !important; color: ${T.text} !important; }
        @keyframes fadeUp { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
        @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.35; } }
      `}</style>

            <div
                style={{
                    maxWidth: 940,
                    margin: "0 auto",
                    padding: "36px 24px 60px",
                }}
            >
                {/* Header */}
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: 32,
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 14,
                        }}
                    >
                        <div
                            style={{
                                width: 40,
                                height: 40,
                                borderRadius: 10,
                                background: T.accentGlow,
                                border: `1px solid ${T.accent}45`,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                            }}
                        >
                            <svg
                                width="20"
                                height="20"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke={T.accent}
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <polyline points="16 18 22 12 16 6" />
                                <polyline points="8 6 2 12 8 18" />
                            </svg>
                        </div>
                        <div>
                            <h1
                                style={{
                                    margin: 0,
                                    fontSize: 20,
                                    fontWeight: 600,
                                    letterSpacing: "-0.03em",
                                }}
                            >
                                API
                                <span style={{ color: T.accent }}>
                                    Blueprint
                                </span>
                            </h1>
                            <p
                                style={{
                                    margin: 0,
                                    fontSize: 11,
                                    color: T.textMuted,
                                    fontFamily: T.mono,
                                    marginTop: 2,
                                }}
                            >
                                OpenAPI 3.0 · Llama 3 via Groq
                            </p>
                        </div>
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                        <span
                            style={{
                                fontFamily: T.mono,
                                fontSize: 10,
                                color: T.green,
                                background: `${T.green}10`,
                                border: `1px solid ${T.green}25`,
                                padding: "4px 10px",
                                borderRadius: 20,
                            }}
                        >
                            ● free
                        </span>
                        <span
                            style={{
                                fontFamily: T.mono,
                                fontSize: 10,
                                color: T.textMuted,
                                background: T.surface,
                                border: `1px solid ${T.border}`,
                                padding: "4px 10px",
                                borderRadius: 20,
                            }}
                        >
                            day 21 · #30AppIn30Days
                        </span>
                    </div>
                </div>

                {/* Input */}
                <div
                    style={{
                        background: T.surface,
                        border: `1px solid ${T.border}`,
                        borderRadius: 12,
                        padding: "20px 22px",
                        marginBottom: 20,
                    }}
                >
                    <label
                        style={{
                            fontSize: 10,
                            color: T.textMuted,
                            fontFamily: T.mono,
                            letterSpacing: "0.1em",
                            textTransform: "uppercase",
                            display: "block",
                            marginBottom: 10,
                        }}
                    >
                        describe your api
                    </label>
                    <textarea
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && (e.metaKey || e.ctrlKey))
                                generate();
                        }}
                        placeholder="e.g. A REST API for a task management app with user auth, projects, tasks with priorities and due dates, and team collaboration"
                        rows={3}
                        style={{
                            width: "100%",
                            background: T.bg,
                            border: `1px solid ${T.border}`,
                            borderRadius: 8,
                            padding: "12px 14px",
                            color: T.text,
                            fontFamily: T.sans,
                            fontSize: 14,
                            lineHeight: 1.65,
                            resize: "vertical",
                        }}
                        onFocus={(e) =>
                            (e.target.style.borderColor = T.borderBright)
                        }
                        onBlur={(e) => (e.target.style.borderColor = T.border)}
                    />
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            marginTop: 12,
                            flexWrap: "wrap",
                            gap: 10,
                        }}
                    >
                        <div
                            style={{
                                display: "flex",
                                gap: 6,
                                flexWrap: "wrap",
                            }}
                        >
                            {EXAMPLES.map((ex, i) => (
                                <button
                                    key={i}
                                    className="chip-ex"
                                    onClick={() => setPrompt(ex)}
                                    style={{
                                        background: "transparent",
                                        border: `1px solid ${T.border}`,
                                        color: T.textMuted,
                                        fontSize: 11,
                                        padding: "4px 11px",
                                        borderRadius: 20,
                                        cursor: "pointer",
                                        fontFamily: T.mono,
                                    }}
                                >
                                    example {i + 1}
                                </button>
                            ))}
                        </div>
                        <button
                            className="gen-btn"
                            onClick={generate}
                            disabled={loading || !prompt.trim()}
                            style={{
                                background: T.accent,
                                color: T.bg,
                                border: "none",
                                padding: "10px 22px",
                                borderRadius: 8,
                                cursor: loading ? "wait" : "pointer",
                                fontFamily: T.sans,
                                fontSize: 14,
                                fontWeight: 600,
                                opacity: !prompt.trim() ? 0.4 : 1,
                                letterSpacing: "-0.01em",
                                display: "flex",
                                alignItems: "center",
                                gap: 8,
                            }}
                        >
                            {loading ? (
                                <>
                                    <span
                                        style={{
                                            width: 7,
                                            height: 7,
                                            borderRadius: "50%",
                                            background: T.bg,
                                            animation: "pulse 1s infinite",
                                            display: "inline-block",
                                        }}
                                    />
                                    {loadingMsg}
                                </>
                            ) : (
                                "Generate spec  ⌘↵"
                            )}
                        </button>
                    </div>
                </div>

                {error && (
                    <div
                        style={{
                            background: "#1a0808",
                            border: `1px solid ${T.red}30`,
                            borderRadius: 8,
                            padding: "11px 16px",
                            color: T.red,
                            fontSize: 13,
                            marginBottom: 16,
                            fontFamily: T.mono,
                        }}
                    >
                        ⚠ {error}
                    </div>
                )}

                {spec && (
                    <div style={{ animation: "fadeUp 0.3s ease" }}>
                        {/* Info bar */}
                        <div
                            style={{
                                background: T.surface,
                                border: `1px solid ${T.border}`,
                                borderRadius: 10,
                                padding: "16px 20px",
                                marginBottom: 12,
                                display: "flex",
                                alignItems: "flex-start",
                                gap: 16,
                                flexWrap: "wrap",
                            }}
                        >
                            <div style={{ flex: 1, minWidth: 200 }}>
                                <div
                                    style={{
                                        fontSize: 17,
                                        fontWeight: 600,
                                        letterSpacing: "-0.02em",
                                    }}
                                >
                                    {spec.info?.title}
                                </div>
                                {spec.info?.description && (
                                    <div
                                        style={{
                                            fontSize: 13,
                                            color: T.textSub,
                                            marginTop: 4,
                                            lineHeight: 1.5,
                                        }}
                                    >
                                        {spec.info.description}
                                    </div>
                                )}
                                {spec.servers?.[0]?.url && (
                                    <div
                                        style={{
                                            fontFamily: T.mono,
                                            fontSize: 11,
                                            color: T.textMuted,
                                            marginTop: 7,
                                        }}
                                    >
                                        {spec.servers[0].url}
                                    </div>
                                )}
                            </div>
                            <div
                                style={{
                                    display: "flex",
                                    gap: 6,
                                    alignItems: "center",
                                    flexWrap: "wrap",
                                }}
                            >
                                <span
                                    style={{
                                        fontFamily: T.mono,
                                        fontSize: 11,
                                        color: T.accent,
                                        background: T.accentGlow,
                                        border: `1px solid ${T.accent}30`,
                                        padding: "3px 9px",
                                        borderRadius: 4,
                                    }}
                                >
                                    v{spec.info?.version}
                                </span>
                                <span
                                    style={{
                                        fontFamily: T.mono,
                                        fontSize: 11,
                                        color: T.blue,
                                        background: `${T.blue}12`,
                                        border: `1px solid ${T.blue}28`,
                                        padding: "3px 9px",
                                        borderRadius: 4,
                                    }}
                                >
                                    {endpoints.length} endpoints
                                </span>
                                <span
                                    style={{
                                        fontFamily: T.mono,
                                        fontSize: 11,
                                        color: T.purple,
                                        background: `${T.purple}12`,
                                        border: `1px solid ${T.purple}28`,
                                        padding: "3px 9px",
                                        borderRadius: 4,
                                    }}
                                >
                                    {Object.keys(schemas).length} schemas
                                </span>
                            </div>
                            <div style={{ display: "flex", gap: 6 }}>
                                <button
                                    className="dl-btn"
                                    onClick={exportJSON}
                                    style={{
                                        background: "transparent",
                                        border: `1px solid ${T.border}`,
                                        color: T.textSub,
                                        padding: "6px 14px",
                                        borderRadius: 6,
                                        cursor: "pointer",
                                        fontSize: 12,
                                        fontFamily: T.mono,
                                    }}
                                >
                                    ↓ JSON
                                </button>
                                <button
                                    className="dl-btn"
                                    onClick={exportYAML}
                                    style={{
                                        background: "transparent",
                                        border: `1px solid ${T.border}`,
                                        color: T.textSub,
                                        padding: "6px 14px",
                                        borderRadius: 6,
                                        cursor: "pointer",
                                        fontSize: 12,
                                        fontFamily: T.mono,
                                    }}
                                >
                                    ↓ YAML
                                </button>
                            </div>
                        </div>

                        {/* Tabs */}
                        <div
                            style={{
                                display: "flex",
                                gap: 0,
                                marginBottom: 16,
                                borderBottom: `1px solid ${T.border}`,
                            }}
                        >
                            {["explorer", "schemas", "raw"].map((tab) => (
                                <button
                                    key={tab}
                                    className="tab-btn"
                                    onClick={() => setActiveTab(tab)}
                                    style={{
                                        padding: "9px 20px",
                                        border: "none",
                                        cursor: "pointer",
                                        background: "transparent",
                                        color:
                                            activeTab === tab
                                                ? T.text
                                                : T.textMuted,
                                        fontFamily: T.mono,
                                        fontSize: 12,
                                        borderBottom:
                                            activeTab === tab
                                                ? `2px solid ${T.accent}`
                                                : "2px solid transparent",
                                        marginBottom: -1,
                                    }}
                                >
                                    {tab}
                                </button>
                            ))}
                        </div>

                        {/* Explorer tab */}
                        {activeTab === "explorer" && (
                            <div>
                                {Object.entries(grouped).map(([tag, eps]) => (
                                    <div key={tag} style={{ marginBottom: 28 }}>
                                        <div
                                            style={{
                                                fontSize: 10,
                                                fontFamily: T.mono,
                                                color: T.accent,
                                                letterSpacing: "0.12em",
                                                textTransform: "uppercase",
                                                marginBottom: 10,
                                                display: "flex",
                                                alignItems: "center",
                                                gap: 8,
                                            }}
                                        >
                                            <div
                                                style={{
                                                    width: 2,
                                                    height: 12,
                                                    background: T.accent,
                                                    borderRadius: 1,
                                                }}
                                            />
                                            {tag}
                                            <span
                                                style={{ color: T.textMuted }}
                                            >
                                                ({eps.length})
                                            </span>
                                        </div>
                                        {eps.map((ep, i) => (
                                            <EndpointCard
                                                key={`${ep.method}-${ep.path}`}
                                                endpoint={ep}
                                                defaultOpen={
                                                    i === 0 &&
                                                    tag ===
                                                        Object.keys(grouped)[0]
                                                }
                                            />
                                        ))}
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Schemas tab */}
                        {activeTab === "schemas" && (
                            <div>
                                {Object.keys(schemas).length === 0 ? (
                                    <div
                                        style={{
                                            color: T.textMuted,
                                            fontSize: 14,
                                            padding: "40px 0",
                                            textAlign: "center",
                                        }}
                                    >
                                        No schemas defined
                                    </div>
                                ) : (
                                    Object.entries(schemas).map(
                                        ([name, schema]) => (
                                            <SchemaCard
                                                key={name}
                                                name={name}
                                                schema={schema}
                                            />
                                        ),
                                    )
                                )}
                            </div>
                        )}

                        {/* Raw tab — fixed: left-aligned, line numbers, syntax highlight */}
                        {activeTab === "raw" && (
                            <div
                                style={{
                                    background: T.surface,
                                    border: `1px solid ${T.border}`,
                                    borderRadius: 10,
                                    overflow: "hidden",
                                }}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        padding: "10px 16px",
                                        borderBottom: `1px solid ${T.border}`,
                                        background: T.surfaceAlt,
                                    }}
                                >
                                    <div
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: 10,
                                        }}
                                    >
                                        <span
                                            style={{
                                                fontFamily: T.mono,
                                                fontSize: 12,
                                                color: T.textSub,
                                            }}
                                        >
                                            openapi.json
                                        </span>
                                        <span
                                            style={{
                                                fontFamily: T.mono,
                                                fontSize: 10,
                                                color: T.textMuted,
                                                background: T.bg,
                                                border: `1px solid ${T.border}`,
                                                padding: "2px 8px",
                                                borderRadius: 4,
                                            }}
                                        >
                                            {rawLines.length} lines
                                        </span>
                                    </div>
                                    <CopyBtn text={rawJson} />
                                </div>
                                <div
                                    style={{
                                        display: "flex",
                                        maxHeight: 640,
                                        overflow: "auto",
                                    }}
                                >
                                    {/* Line numbers column */}
                                    <div
                                        style={{
                                            background: T.bg,
                                            borderRight: `1px solid ${T.border}`,
                                            padding: "18px 0",
                                            flexShrink: 0,
                                            userSelect: "none",
                                            minWidth: 48,
                                        }}
                                    >
                                        {rawLines.map((_, i) => (
                                            <div
                                                key={i}
                                                style={{
                                                    lineHeight: "1.8",
                                                    fontFamily: T.mono,
                                                    fontSize: 12,
                                                    color: T.textMuted,
                                                    textAlign: "right",
                                                    padding: "0 12px",
                                                }}
                                            >
                                                {i + 1}
                                            </div>
                                        ))}
                                    </div>
                                    {/* Code column — text-align left is the key fix */}
                                    <div
                                        style={{
                                            flex: 1,
                                            padding: "18px 0",
                                            background: T.bg,
                                            overflowX: "auto",
                                        }}
                                    >
                                        {rawLines.map((line, i) => (
                                            <div
                                                key={i}
                                                style={{
                                                    lineHeight: "1.8",
                                                    fontFamily: T.mono,
                                                    fontSize: 12,
                                                    whiteSpace: "pre",
                                                    padding: "0 20px",
                                                    textAlign: "left",
                                                }}
                                            >
                                                <SyntaxLine line={line} />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Empty state */}
                {!spec && !loading && (
                    <div
                        style={{
                            padding: "64px 24px",
                            border: `1px dashed ${T.border}`,
                            borderRadius: 12,
                            background: T.surface,
                            textAlign: "center",
                        }}
                    >
                        <div
                            style={{
                                fontFamily: T.mono,
                                fontSize: 28,
                                color: T.border,
                                marginBottom: 14,
                                letterSpacing: "0.05em",
                            }}
                        >
                            {"{ }"}
                        </div>
                        <div
                            style={{
                                fontSize: 15,
                                color: T.textSub,
                                marginBottom: 5,
                            }}
                        >
                            Describe your API to generate a spec
                        </div>
                        <div
                            style={{
                                fontSize: 12,
                                color: T.textMuted,
                                fontFamily: T.mono,
                            }}
                        >
                            OpenAPI 3.0 · visual explorer · JSON & YAML export
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
