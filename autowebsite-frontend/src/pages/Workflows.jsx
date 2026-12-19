import { useCallback, useEffect, useState } from "react";

import {
  Workflow,
  Plus,
  Search,
  Play,
  Pause,
  Trash2,
  Clock,
  Zap,
  CheckCircle,
  Activity,
  X,
  History,
  AlertCircle,
  Loader2,
  PlayCircle,
  GitBranch,
} from "lucide-react";

import { apiFetch } from "../api";

const TRIGGER_OPTIONS = [
  "lead.created",
  "lead.updated",
  "lead.scored",
  "site.generated",
  "webhook.received",
];

const ACTION_OPTIONS = [
  { value: "send_email", label: "Send Email" },
  { value: "send_whatsapp", label: "Send WhatsApp" },
  { value: "score_lead", label: "AI Score Lead" },
  { value: "update_lead_status", label: "Update Lead Status" },
  { value: "assign_lead", label: "Assign Lead" },
  { value: "add_to_nurturing", label: "Add to Nurturing" },
  { value: "add_lead_note", label: "Add Lead Note" },
  { value: "send_webhook", label: "Send Outbound Webhook" },
  { value: "slack_notify", label: "Slack Notification" },
  { value: "http_request", label: "External REST API Call" },
];

function Workflows() {
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);

  const [runsModalWf, setRunsModalWf] = useState(null);
  const [runs, setRuns] = useState([]);
  const [loadingRuns, setLoadingRuns] = useState(false);

  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "Leads",
    trigger_event: "lead.created",
    status: "Active",
    condField: "lead.score",
    condOperator: "gte",
    condValue: "40",
    useCondition: true,
    yesActionType: "send_email",
    yesActionTarget: "Welcome Lead Email",
    noActionType: "add_to_nurturing",
    noActionNote: "Auto-added to nurturing list.",
  });

  const loadWorkflows = useCallback(async () => {
    setError("");
    try {
      const data = await apiFetch("/workflows");
      setWorkflows(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Could not load workflows from backend.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchInitial = async () => {
      try {
        const data = await apiFetch("/workflows");
        if (!cancelled) {
          setWorkflows(Array.isArray(data) ? data : []);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Could not load workflows from backend.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchInitial();
    return () => {
      cancelled = true;
    };
  }, []);

  const createWorkflow = async () => {
    if (!form.name.trim()) return;
    setError("");

    const conditions = form.useCondition
      ? [
          {
            field: form.condField.trim() || "lead.score",
            operator: form.condOperator,
            value: isNaN(Number(form.condValue))
              ? form.condValue
              : Number(form.condValue),
          },
        ]
      : [];

    const buildConfig = (type, value) => {
      if (type === "send_email") return { template_name: value || "Welcome Lead Email" };
      if (type === "send_whatsapp") return { template_name: value || "Welcome Lead WhatsApp" };
      if (type === "update_lead_status") return { status: value || "Contacted" };
      if (type === "assign_lead") return { assigned_to: value || "Sales Team" };
      if (type === "send_webhook" || type === "slack_notify" || type === "http_request") {
        return { url: value || "https://example.com/webhook" };
      }
      if (type === "add_to_nurturing" || type === "add_lead_note") {
        return { note: value || "Workflow note added." };
      }
      return {};
    };

    const actions = [
      {
        id: "yes_step",
        name: `If YES: ${form.yesActionType}`,
        type: form.yesActionType,
        branch: form.useCondition ? "yes" : "always",
        config: buildConfig(form.yesActionType, form.yesActionTarget),
      },
    ];

    if (form.useCondition && form.noActionType) {
      actions.push({
        id: "no_step",
        name: `If NO: ${form.noActionType}`,
        type: form.noActionType,
        branch: "no",
        config: buildConfig(form.noActionType, form.noActionNote),
      });
    }

    try {
      await apiFetch("/workflows", {
        method: "POST",
        body: JSON.stringify({
          name: form.name.trim(),
          description: form.description.trim() || "Automated workflow rule.",
          category: form.category,
          status: form.status,
          trigger_event: form.trigger_event,
          conditions,
          actions,
        }),
      });
      setShowModal(false);
      setForm({ ...form, name: "", description: "" });
      setNotice("Workflow created and saved to SQLite.");
      await loadWorkflows();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleWorkflow = async (wf) => {
    const endpoint = wf.status === "Active" ? "pause" : "activate";
    try {
      await apiFetch(`/workflows/${wf.id}/${endpoint}`, { method: "POST" });
      await loadWorkflows();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteWorkflow = async (id) => {
    if (!window.confirm("Delete this workflow and its execution logs?")) return;
    try {
      await apiFetch(`/workflows/${id}`, { method: "DELETE" });
      await loadWorkflows();
    } catch (err) {
      setError(err.message);
    }
  };

  const testRunWorkflow = async (wf) => {
    setNotice("");
    setError("");
    try {
      const run = await apiFetch(`/workflows/${wf.id}/execute`, {
        method: "POST",
        body: JSON.stringify({
          force: true,
          payload: {
            lead: {
              name: "Test Visitor",
              email: "test@example.com",
              phone: "+91 9876543210",
              company: "Demo Corp",
              score: 75,
              classification: "Hot",
              website_name: "Demo Website",
            },
            classification: "Hot",
            score: 75,
          },
        }),
      });
      setNotice(
        `Workflow "${wf.name}" run #${run.id} finished with status: ${run.status}.`
      );
      await loadWorkflows();
    } catch (err) {
      setError(err.message);
    }
  };

  const openRunsModal = async (wf) => {
    setRunsModalWf(wf);
    setLoadingRuns(true);
    try {
      const data = await apiFetch(`/workflows/${wf.id}/runs`);
      setRuns(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingRuns(false);
    }
  };

  const filteredWorkflows = workflows.filter((workflow) =>
    workflow.name.toLowerCase().includes(search.toLowerCase())
  );

  const activeCount = workflows.filter((w) => w.status === "Active").length;
  const totalRuns = workflows.reduce((sum, w) => sum + (w.runs_count || 0), 0);

  return (
    <div className="workflow-page">
      {/* HEADER */}
      <div className="workflow-header">
        <div>
          <span className="eyebrow">
            <Zap size={15} />
            AUTOMATION CENTER · BRANCHING ENGINE
          </span>
          <h1>Workflow Automation</h1>
          <p>
            Configure triggers, conditions, branching actions, and inspect
            execution logs.
          </p>
        </div>

        <button
          className="create-workflow-btn"
          onClick={() => setShowModal(true)}
        >
          <Plus size={18} />
          Create Workflow
        </button>
      </div>

      {error && (
        <div className="hub-error-banner" role="alert">
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      {notice && <div className="hub-status-pill">{notice}</div>}

      {/* STATISTICS */}
      <div className="workflow-stats">
        <div className="workflow-stat-card">
          <Activity size={22} />
          <span>Total Workflows</span>
          <h2>{workflows.length}</h2>
        </div>

        <div className="workflow-stat-card">
          <CheckCircle size={22} />
          <span>Active Workflows</span>
          <h2>{activeCount}</h2>
        </div>

        <div className="workflow-stat-card">
          <Zap size={22} />
          <span>Total Executions</span>
          <h2>{totalRuns}</h2>
        </div>

        <div className="workflow-stat-card">
          <Clock size={22} />
          <span>Paused Workflows</span>
          <h2>{workflows.length - activeCount}</h2>
        </div>
      </div>

      {/* SEARCH */}
      <div className="workflow-toolbar">
        <h2>Your Workflows</h2>
        <div className="workflow-search">
          <Search size={18} />
          <input
            placeholder="Search workflows..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading && (
        <div className="workflow-empty">
          <Loader2 size={32} className="spin-icon" />
          <p>Loading workflows...</p>
        </div>
      )}

      {/* WORKFLOW LIST */}
      {!loading && (
        <div className="workflow-grid">
          {filteredWorkflows.map((workflow) => (
            <div className="workflow-card" key={workflow.id}>
              <div className="workflow-card-top">
                <div className="workflow-icon">
                  <GitBranch size={22} />
                </div>

                <span
                  className={
                    workflow.status === "Active"
                      ? "workflow-active"
                      : "workflow-paused"
                  }
                >
                  {workflow.status}
                </span>
              </div>

              <h3>{workflow.name}</h3>
              <p>{workflow.description}</p>

              <div className="hub-wf-pills">
                <span className="hub-chip">
                  Trigger: {workflow.trigger_event}
                </span>
                <span className="hub-chip">
                  {(workflow.conditions || []).length} condition(s)
                </span>
                <span className="hub-chip">
                  {(workflow.actions || []).length} step(s)
                </span>
              </div>

              <div className="workflow-meta">
                <span>{workflow.category}</span>
                <span>{workflow.runs_count || 0} Runs</span>
              </div>

              <div className="workflow-card-actions">
                <button
                  className="workflow-run-btn"
                  onClick={() => toggleWorkflow(workflow)}
                >
                  {workflow.status === "Active" ? (
                    <>
                      <Pause size={15} />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play size={15} />
                      Activate
                    </>
                  )}
                </button>

                <button
                  className="hub-icon-action"
                  onClick={() => testRunWorkflow(workflow)}
                  title="Run workflow now"
                >
                  <PlayCircle size={16} />
                </button>

                <button
                  className="hub-icon-action"
                  onClick={() => openRunsModal(workflow)}
                  title="View execution logs"
                >
                  <History size={16} />
                </button>

                <button
                  className="workflow-delete-btn"
                  onClick={() => deleteWorkflow(workflow.id)}
                  title="Delete workflow"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && filteredWorkflows.length === 0 && (
        <div className="workflow-empty">
          <Workflow size={40} />
          <h3>No workflows found</h3>
          <p>Try another search or create a workflow.</p>
        </div>
      )}

      {/* CREATE WORKFLOW MODAL */}
      {showModal && (
        <div className="workflow-modal-overlay">
          <div className="workflow-modal hub-modal-wide">
            <div className="workflow-modal-header">
              <div>
                <h2>Create Workflow</h2>
                <p>Configure trigger, condition branching, and actions.</p>
              </div>
              <button onClick={() => setShowModal(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="hub-form-grid">
              <div>
                <label>Workflow Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Hot Lead Follow-Up"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div>
                <label>Trigger Event</label>
                <select
                  value={form.trigger_event}
                  onChange={(e) =>
                    setForm({ ...form, trigger_event: e.target.value })
                  }
                >
                  {TRIGGER_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label>Description</label>
            <textarea
              placeholder="Describe what this workflow automates..."
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />

            <label className="hub-checkbox">
              <input
                type="checkbox"
                checked={form.useCondition}
                onChange={(e) =>
                  setForm({ ...form, useCondition: e.target.checked })
                }
              />
              Enable conditional YES / NO branching
            </label>

            {form.useCondition && (
              <div className="hub-form-grid-3">
                <div>
                  <label>Condition Field</label>
                  <input
                    type="text"
                    value={form.condField}
                    onChange={(e) =>
                      setForm({ ...form, condField: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label>Operator</label>
                  <select
                    value={form.condOperator}
                    onChange={(e) =>
                      setForm({ ...form, condOperator: e.target.value })
                    }
                  >
                    <option value="gte">&gt;=</option>
                    <option value="gt">&gt;</option>
                    <option value="lte">&lt;=</option>
                    <option value="lt">&lt;</option>
                    <option value="equals">equals</option>
                    <option value="contains">contains</option>
                  </select>
                </div>
                <div>
                  <label>Value</label>
                  <input
                    type="text"
                    value={form.condValue}
                    onChange={(e) =>
                      setForm({ ...form, condValue: e.target.value })
                    }
                  />
                </div>
              </div>
            )}

            <div className="hub-form-grid">
              <div>
                <label>{form.useCondition ? "If YES Action" : "Action"}</label>
                <select
                  value={form.yesActionType}
                  onChange={(e) =>
                    setForm({ ...form, yesActionType: e.target.value })
                  }
                >
                  {ACTION_OPTIONS.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label>Template / URL / Status</label>
                <input
                  type="text"
                  value={form.yesActionTarget}
                  onChange={(e) =>
                    setForm({ ...form, yesActionTarget: e.target.value })
                  }
                />
              </div>
            </div>

            {form.useCondition && (
              <div className="hub-form-grid">
                <div>
                  <label>If NO Action</label>
                  <select
                    value={form.noActionType}
                    onChange={(e) =>
                      setForm({ ...form, noActionType: e.target.value })
                    }
                  >
                    {ACTION_OPTIONS.map((a) => (
                      <option key={a.value} value={a.value}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label>Note / Target</label>
                  <input
                    type="text"
                    value={form.noActionNote}
                    onChange={(e) =>
                      setForm({ ...form, noActionNote: e.target.value })
                    }
                  />
                </div>
              </div>
            )}

            <button
              className="create-workflow-btn modal-create-btn"
              onClick={createWorkflow}
            >
              <Plus size={17} />
              Save Workflow
            </button>
          </div>
        </div>
      )}

      {/* EXECUTION LOGS MODAL */}
      {runsModalWf && (
        <div className="workflow-modal-overlay">
          <div className="workflow-modal hub-modal-wide">
            <div className="workflow-modal-header">
              <div>
                <h2>Execution Logs: {runsModalWf.name}</h2>
                <p>History of automatic and manual workflow runs.</p>
              </div>
              <button onClick={() => setRunsModalWf(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="hub-timeline">
              {loadingRuns && <p className="hub-muted">Loading runs...</p>}
              {!loadingRuns && runs.length === 0 && (
                <p className="hub-muted">
                  No execution logs yet. Click the play icon to test run this
                  workflow.
                </p>
              )}
              {!loadingRuns &&
                runs.map((run) => (
                  <div className="hub-run-card" key={run.id}>
                    <div className="hub-timeline-meta">
                      <strong>
                        Run #{run.id} · {run.trigger_event}
                      </strong>
                      <span
                        className={`hub-run-status ${run.status.toLowerCase()}`}
                      >
                        {run.status}
                      </span>
                    </div>
                    <small className="hub-muted">
                      Condition result:{" "}
                      {run.condition_result === null
                        ? "N/A"
                        : run.condition_result
                        ? "YES (true)"
                        : "NO (false)"}{" "}
                      · {new Date(run.started_at).toLocaleString("en-IN")}
                    </small>
                    {run.error_message && (
                      <div className="hub-run-error">{run.error_message}</div>
                    )}
                    <ul className="hub-steps-list">
                      {(run.steps_log || []).map((step, i) => (
                        <li key={i}>
                          <span>{step.step}</span>
                          <span className={`hub-step-badge ${step.status}`}>
                            {step.status}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Workflows;
