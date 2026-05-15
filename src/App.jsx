import { useState } from "react";

const SAMPLE_STORY = `As a registered user, I want to reset my password so that I can regain access to my account if I forget it.`;

const SAMPLE_AC = `- User can request a password reset from the login page
- System sends a reset link to the user's email address
- User can set a new password using the reset link
- New password must meet complexity requirements
- User is redirected to the login page after successful reset`;

const systemPrompt = `You are a senior product manager and requirements quality reviewer. You will receive a user story and acceptance criteria. Your job is to identify gaps, ambiguities, and untested edge cases that could cause problems during development, QA, or production.

Return ONLY valid JSON in this exact shape — no markdown, no explanation, no preamble:

{
  "score": <integer 1-10, where 10 is airtight and 1 is severely incomplete>,
  "verdict": "<one sentence plain-English assessment of overall quality>",
  "missing_ac": [
    {
      "gap": "<what acceptance criterion is missing>",
      "why": "<why this matters — what breaks or is ambiguous without it>",
      "suggested": "<a draft AC they could add>"
    }
  ],
  "ambiguous_terms": [
    {
      "term": "<the word or phrase that is undefined or vague>",
      "problem": "<what different people might assume it means>",
      "suggested": "<how to make it precise>"
    }
  ],
  "edge_cases": [
    {
      "scenario": "<the edge case or failure condition>",
      "risk": "<what could go wrong if this isn't handled>",
      "suggested": "<a draft AC or note covering this case>"
    }
  ]
}

Rules:
- Be specific and concrete. Vague feedback like "consider error handling" is not acceptable.
- Every item must include a suggested fix — you are a collaborator, not just a critic.
- If a category has no issues, return an empty array.
- Do not invent problems. Only flag genuine gaps based on the input.
- Score honestly. Most real-world stories are 4-7.
- Keep language direct and plain. No jargon.`;

const SEVERITY = {
  missing_ac: { label: "Missing AC", color: "#c0614a", bg: "#1e1210" },
  ambiguous_terms: { label: "Ambiguous Terms", color: "#a07840", bg: "#1a1508" },
  edge_cases: { label: "Edge Cases", color: "#5a7a8a", bg: "#0d1518" },
};

export default function GapDetector() {
  const [story, setStory] = useState("");
  const [ac, setAc] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [expanded, setExpanded] = useState({});

  function loadSample() {
    setStory(SAMPLE_STORY);
    setAc(SAMPLE_AC);
    setResult(null);
    setExpanded({});
  }

  async function analyze() {
    if (!story.trim() || !ac.trim()) return;
    setLoading(true);
    setResult(null);
    setError(null);
    setExpanded({});

    const userContent = `USER STORY:\n${story.trim()}\n\nACCEPTANCE CRITERIA:\n${ac.trim()}`;

    try {
      const res = await fetch("/api/anthropic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 4000,
          system: systemPrompt,
          messages: [{ role: "user", content: userContent }],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(`API error ${res.status}: ${data?.error?.message || JSON.stringify(data)}`);
        return;
      }
      const text = data.content?.find(b => b.type === "text")?.text || "";
      const clean = text.replace(/```json|```/g, "").trim();
      setResult(JSON.parse(clean));
    } catch (e) {
      setError(`Error: ${e.message}`);
    } finally {
      setLoading(false);
    }
  }

  function toggle(key) {
    setExpanded(prev => ({ ...prev, [key]: !prev[key] }));
  }

  const totalIssues = result
    ? (result.missing_ac?.length || 0) + (result.ambiguous_terms?.length || 0) + (result.edge_cases?.length || 0)
    : 0;

  const scoreColor = result
    ? result.score >= 8 ? "#5a8a6a"
    : result.score >= 5 ? "#a07840"
    : "#c0614a"
    : "#555";

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0f0e0d",
      color: "#ddd8d0",
      fontFamily: "'Georgia', serif",
      display: "flex",
      flexDirection: "column",
    }}>

      {/* Header */}
      <header style={{
        padding: "28px 40px 22px",
        borderBottom: "1px solid #222",
        display: "flex",
        alignItems: "baseline",
        gap: "20px",
      }}>
        <span style={{
          fontFamily: "'Courier New', monospace",
          fontSize: "10px",
          letterSpacing: "0.22em",
          color: "#c0614a",
          textTransform: "uppercase",
        }}>Requirements QA</span>
        <h1 style={{
          margin: 0,
          fontSize: "21px",
          fontWeight: 400,
          color: "#e8e3db",
          letterSpacing: "-0.02em",
        }}>Gap Detector</h1>
      </header>

      <main style={{
        flex: 1,
        maxWidth: "860px",
        width: "100%",
        margin: "0 auto",
        padding: "36px 40px",
        boxSizing: "border-box",
      }}>

        {/* Inputs */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "20px" }}>
          <Field label="User Story" hint={null}>
            <textarea
              value={story}
              onChange={e => setStory(e.target.value)}
              placeholder={"As a [user], I want to [action] so that [outcome]."}
              style={textareaStyle}
              onFocus={e => e.target.style.borderColor = "#c0614a"}
              onBlur={e => e.target.style.borderColor = "#252525"}
              rows={5}
            />
          </Field>
          <Field label="Acceptance Criteria">
            <textarea
              value={ac}
              onChange={e => setAc(e.target.value)}
              placeholder={"- Given / When / Then\n- Or bullet-point format\n- Paste as-is"}
              style={textareaStyle}
              onFocus={e => e.target.style.borderColor = "#c0614a"}
              onBlur={e => e.target.style.borderColor = "#252525"}
              rows={5}
            />
          </Field>
        </div>

        {/* Controls */}
        <div style={{ display: "flex", gap: "12px", marginBottom: "44px", alignItems: "center" }}>
          <button
            onClick={analyze}
            disabled={loading || !story.trim() || !ac.trim()}
            style={{
              background: loading || !story.trim() || !ac.trim() ? "#1a1a1a" : "#c0614a",
              color: loading || !story.trim() || !ac.trim() ? "#444" : "#fff",
              border: "none",
              borderRadius: "3px",
              padding: "11px 28px",
              fontFamily: "'Courier New', monospace",
              fontSize: "10px",
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              cursor: loading || !story.trim() || !ac.trim() ? "not-allowed" : "pointer",
              transition: "background 0.2s",
            }}
          >{loading ? "Analyzing..." : "Find Gaps"}</button>

          <button
            onClick={loadSample}
            style={{
              background: "none",
              border: "none",
              color: "#c0614a",
              fontFamily: "'Courier New', monospace",
              fontSize: "10px",
              letterSpacing: "0.12em",
              cursor: "pointer",
              textDecoration: "underline",
              textUnderlineOffset: "3px",
              padding: 0,
            }}
          >Load example</button>
        </div>

        {error && (
          <div style={{ color: "#c0614a", fontFamily: "'Courier New', monospace", fontSize: "12px", marginBottom: "24px" }}>
            {error}
          </div>
        )}

        {/* Results */}
        {result && (
          <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>

            {/* Score bar */}
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "24px",
              padding: "20px 24px",
              background: "#131211",
              border: "1px solid #222",
              borderRadius: "4px",
            }}>
              <div style={{ textAlign: "center", minWidth: "60px" }}>
                <div style={{
                  fontSize: "36px",
                  fontWeight: 400,
                  color: scoreColor,
                  lineHeight: 1,
                  fontVariantNumeric: "tabular-nums",
                }}>{result.score}<span style={{ fontSize: "16px", color: "#444" }}>/10</span></div>
                <div style={{ fontFamily: "'Courier New', monospace", fontSize: "9px", color: "#555", letterSpacing: "0.15em", textTransform: "uppercase", marginTop: "4px" }}>Quality Score</div>
              </div>

              <div style={{ width: "1px", height: "44px", background: "#222" }} />

              <div style={{ flex: 1 }}>
                <div style={{ fontSize: "14px", color: "#c8c3bb", lineHeight: 1.6, fontStyle: "italic" }}>{result.verdict}</div>
                <div style={{ marginTop: "10px", display: "flex", gap: "16px" }}>
                  {["missing_ac", "ambiguous_terms", "edge_cases"].map(k => (
                    <span key={k} style={{ fontFamily: "'Courier New', monospace", fontSize: "10px", color: SEVERITY[k].color }}>
                      {result[k]?.length || 0} {SEVERITY[k].label}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Issue sections */}
            {["missing_ac", "ambiguous_terms", "edge_cases"].map(key => {
              const items = result[key] || [];
              const meta = SEVERITY[key];
              if (items.length === 0) return null;
              return (
                <section key={key}>
                  <div style={{
                    fontFamily: "'Courier New', monospace",
                    fontSize: "10px",
                    letterSpacing: "0.2em",
                    color: meta.color,
                    textTransform: "uppercase",
                    marginBottom: "12px",
                  }}>{meta.label} &mdash; {items.length} issue{items.length !== 1 ? "s" : ""}</div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    {items.map((item, i) => {
                      const eKey = `${key}-${i}`;
                      const isOpen = expanded[eKey];
                      const title = item.gap || item.term || item.scenario;
                      const why = item.why || item.problem || item.risk;
                      return (
                        <div key={i} style={{
                          border: `1px solid ${isOpen ? meta.color + "44" : "#1e1e1e"}`,
                          borderRadius: "3px",
                          background: isOpen ? meta.bg : "#111",
                          transition: "all 0.15s",
                          overflow: "hidden",
                        }}>
                          <button
                            onClick={() => toggle(eKey)}
                            style={{
                              width: "100%",
                              background: "none",
                              border: "none",
                              padding: "14px 18px",
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              cursor: "pointer",
                              textAlign: "left",
                              gap: "12px",
                            }}
                          >
                            <span style={{ fontSize: "13px", color: "#d8d3cb", lineHeight: 1.4 }}>{title}</span>
                            <span style={{
                              fontFamily: "'Courier New', monospace",
                              fontSize: "14px",
                              color: meta.color,
                              flexShrink: 0,
                              transition: "transform 0.15s",
                              transform: isOpen ? "rotate(45deg)" : "none",
                            }}>+</span>
                          </button>

                          {isOpen && (
                            <div style={{ padding: "0 18px 18px", display: "flex", flexDirection: "column", gap: "12px" }}>
                              <div>
                                <div style={{ fontFamily: "'Courier New', monospace", fontSize: "9px", color: "#555", letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: "5px" }}>Why it matters</div>
                                <div style={{ fontSize: "13px", color: "#aaa", lineHeight: 1.6 }}>{why}</div>
                              </div>
                              <div style={{ borderTop: "1px solid #1e1e1e", paddingTop: "12px" }}>
                                <div style={{ fontFamily: "'Courier New', monospace", fontSize: "9px", color: meta.color, letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: "5px" }}>Suggested fix</div>
                                <div style={{ fontSize: "13px", color: "#c8c3bb", lineHeight: 1.6, fontStyle: "italic" }}>{item.suggested}</div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}

            {totalIssues === 0 && (
              <div style={{ textAlign: "center", padding: "40px", color: "#5a8a6a", fontFamily: "'Courier New', monospace", fontSize: "12px", letterSpacing: "0.1em" }}>
                No significant gaps detected. Strong requirements.
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <div style={{
        fontFamily: "'Courier New', monospace",
        fontSize: "10px",
        letterSpacing: "0.18em",
        color: "#555",
        textTransform: "uppercase",
        marginBottom: "10px",
      }}>{label}</div>
      {children}
    </div>
  );
}

const textareaStyle = {
  width: "100%",
  background: "#0c0b0a",
  border: "1px solid #252525",
  borderRadius: "3px",
  color: "#c0bbb3",
  fontFamily: "'Courier New', monospace",
  fontSize: "12px",
  lineHeight: "1.7",
  padding: "14px 16px",
  resize: "vertical",
  outline: "none",
  boxSizing: "border-box",
  transition: "border-color 0.2s",
};
