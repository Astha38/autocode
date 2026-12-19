import { useCallback, useEffect, useState } from "react";

import {
  Users,
  UserCheck,
  TrendingUp,
  Search,
  Plus,
  Trash2,
  X,
  Mail,
  Phone,
  Building2,
  Calendar,
  Sparkles,
  Flame,
  History,
  MessageSquare,
  Code2,
  Loader2,
  AlertCircle,
  Copy,
  Check,
  Send,
  UserCog,
} from "lucide-react";

import { API_BASE_URL, apiFetch } from "../api";

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Leads() {
  const [leads, setLeads] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    new: 0,
    qualified: 0,
    converted: 0,
    hot: 0,
    warm: 0,
    cold: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [classFilter, setClassFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [showEmbedModal, setShowEmbedModal] = useState(false);
  const [copiedEmbed, setCopiedEmbed] = useState(false);

  const [selectedLead, setSelectedLead] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loadingActivities, setLoadingActivities] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [scoringLeadId, setScoringLeadId] = useState(null);

  const [msgStatus, setMsgStatus] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    budget: "",
    assigned_to: "",
    message: "",
    auto_score: true,
  });

  const loadLeads = useCallback(async () => {
    setError("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "All") params.set("status", statusFilter);
      if (classFilter !== "All") params.set("classification", classFilter);

      const query = params.toString() ? `?${params.toString()}` : "";
      const data = await apiFetch(`/leads${query}`);
      setLeads(data.items || []);
      if (data.summary) setSummary(data.summary);
    } catch (err) {
      setError(
        err.message ||
          `Could not load leads from ${API_BASE_URL}. Make sure FastAPI is running.`
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, classFilter]);

  useEffect(() => {
    const timer = setTimeout(loadLeads, 150);
    return () => clearTimeout(timer);
  }, [loadLeads]);

  const loadActivities = async (lead) => {
    setSelectedLead(lead);
    setLoadingActivities(true);
    setMsgStatus("");
    try {
      const data = await apiFetch(`/leads/${lead.id}/activities`);
      setActivities(Array.isArray(data) ? data : []);
    } catch (err) {
      setMsgStatus(`Failed to load activity history: ${err.message}`);
    } finally {
      setLoadingActivities(false);
    }
  };

  const addLead = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;

    try {
      await apiFetch("/leads", {
        method: "POST",
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || null,
          company: form.company.trim() || null,
          budget: form.budget.trim() || null,
          assigned_to: form.assigned_to.trim() || null,
          message: form.message.trim() || null,
          source: "manual",
          auto_score: form.auto_score,
        }),
      });
      setForm({
        name: "",
        email: "",
        phone: "",
        company: "",
        budget: "",
        assigned_to: "",
        message: "",
        auto_score: true,
      });
      setShowModal(false);
      await loadLeads();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteLead = async (id) => {
    if (!window.confirm("Delete this lead permanently?")) return;
    try {
      await apiFetch(`/leads/${id}`, { method: "DELETE" });
      if (selectedLead?.id === id) setSelectedLead(null);
      await loadLeads();
    } catch (err) {
      setError(err.message);
    }
  };

  const updateLead = async (id, patch) => {
    try {
      const updated = await apiFetch(`/leads/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setLeads((prev) => prev.map((l) => (l.id === id ? updated : l)));
      if (selectedLead?.id === id) {
        setSelectedLead(updated);
        loadActivities(updated);
      }
      loadLeads();
    } catch (err) {
      setError(err.message);
    }
  };

  const scoreLead = async (lead) => {
    setScoringLeadId(lead.id);
    setError("");
    try {
      await apiFetch(`/leads/${lead.id}/score`, { method: "POST" });
      await loadLeads();
      if (selectedLead?.id === lead.id) {
        const refreshed = await apiFetch(`/leads/${lead.id}`);
        loadActivities(refreshed);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setScoringLeadId(null);
    }
  };

  const addNote = async (e) => {
    e.preventDefault();
    if (!selectedLead || !noteText.trim()) return;
    try {
      await apiFetch(`/leads/${selectedLead.id}/activities`, {
        method: "POST",
        body: JSON.stringify({
          activity_type: "note",
          description: noteText.trim(),
          created_by: "user",
        }),
      });
      setNoteText("");
      await loadActivities(selectedLead);
    } catch (err) {
      setMsgStatus(`Could not add note: ${err.message}`);
    }
  };

  const sendQuickEmail = async () => {
    if (!selectedLead) return;
    setSendingMsg(true);
    setMsgStatus("");
    try {
      const res = await apiFetch("/messaging/email/send", {
        method: "POST",
        body: JSON.stringify({
          to_email: selectedLead.email,
          template_name: "Welcome Lead Email",
          variables: selectedLead,
          lead_id: selectedLead.id,
        }),
      });
      setMsgStatus(`Welcome email logged (${res.status} via ${res.provider}).`);
      await loadActivities(selectedLead);
    } catch (err) {
      setMsgStatus(`Email failed: ${err.message}`);
    } finally {
      setSendingMsg(false);
    }
  };

  const sendQuickWhatsApp = async () => {
    if (!selectedLead?.phone) {
      setMsgStatus("This lead has no phone number for WhatsApp.");
      return;
    }
    setSendingMsg(true);
    setMsgStatus("");
    try {
      const res = await apiFetch("/messaging/whatsapp/send", {
        method: "POST",
        body: JSON.stringify({
          to_phone: selectedLead.phone,
          template_name: "Welcome Lead WhatsApp",
          variables: {
            ...selectedLead,
            website_name: selectedLead.website_name || "Autosite",
          },
          lead_id: selectedLead.id,
        }),
      });
      setMsgStatus(
        `WhatsApp message logged (${res.status} via ${res.provider}).`
      );
      await loadActivities(selectedLead);
    } catch (err) {
      setMsgStatus(`WhatsApp failed: ${err.message}`);
    } finally {
      setSendingMsg(false);
    }
  };

  const embedSnippet = `fetch("${API_BASE_URL}/public/leads", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    name: formName,
    email: formEmail,
    phone: formPhone,
    company: formCompany,
    website_name: "My Generated Site",
    message: formMessage
  })
});`;

  const stats = [
    { title: "Total Leads", value: summary.total, icon: Users },
    { title: "Hot Leads", value: summary.hot, icon: Flame },
    { title: "Qualified Leads", value: summary.qualified, icon: UserCheck },
    { title: "Converted Leads", value: summary.converted, icon: TrendingUp },
  ];

  return (
    <div className="leads-page">
      {/* HEADER */}
      <div className="leads-header">
        <div>
          <span className="eyebrow">
            <Users size={15} />
            CUSTOMER MANAGEMENT · SQLITE CRM
          </span>
          <h1>Leads Management</h1>
          <p>
            Capture, score with AI, assign team members, and trigger automated
            workflows.
          </p>
        </div>

        <div className="hub-header-actions">
          <button
            className="hub-secondary-btn"
            onClick={() => setShowEmbedModal(true)}
          >
            <Code2 size={17} />
            Public Capture API
          </button>

          <button
            className="lead-add-btn"
            onClick={() => setShowModal(true)}
          >
            <Plus size={18} />
            Add New Lead
          </button>
        </div>
      </div>

      {error && (
        <div className="hub-error-banner" role="alert">
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      {/* STATISTICS */}
      <section className="leads-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div className="lead-stat-card" key={stat.title}>
              <div className="lead-stat-top">
                <span>{stat.title}</span>
                <Icon size={22} />
              </div>
              <h2>{stat.value}</h2>
              <p>Live database count</p>
            </div>
          );
        })}
      </section>

      {/* LEADS TABLE */}
      <section className="leads-table-section">
        <div className="leads-section-heading">
          <div>
            <h2>All Leads</h2>
            <p>
              Showing {leads.length} lead{leads.length === 1 ? "" : "s"} · Hot:{" "}
              {summary.hot} · Warm: {summary.warm} · Cold: {summary.cold}
            </p>
          </div>
        </div>

        {/* SEARCH AND FILTER */}
        <div className="leads-toolbar">
          <div className="leads-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search name, email, company, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="hub-filter-group">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="New">New</option>
              <option value="Contacted">Contacted</option>
              <option value="Qualified">Qualified</option>
              <option value="Converted">Converted</option>
              <option value="Lost">Lost</option>
            </select>

            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
            >
              <option value="All">All Temperatures</option>
              <option value="Hot">Hot (70–100)</option>
              <option value="Warm">Warm (40–69)</option>
              <option value="Cold">Cold (0–39)</option>
            </select>
          </div>
        </div>

        {/* TABLE */}
        <div className="leads-table-wrapper">
          <table className="leads-table">
            <thead>
              <tr>
                <th>CONTACT</th>
                <th>COMPANY / SOURCE</th>
                <th>AI SCORE</th>
                <th>ASSIGNED</th>
                <th>STATUS</th>
                <th>DATE</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {loading && (
                <tr>
                  <td colSpan="7">
                    <div className="leads-empty">
                      <Loader2 size={28} className="spin-icon" />
                      <p>Loading leads from database...</p>
                    </div>
                  </td>
                </tr>
              )}

              {!loading &&
                leads.map((lead) => (
                  <tr key={lead.id}>
                    <td>
                      <div className="lead-contact">
                        <div className="lead-avatar">
                          {lead.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h3>{lead.name}</h3>
                          <span>
                            <Mail size={12} />
                            {lead.email}
                          </span>
                          <span>
                            <Phone size={12} />
                            {lead.phone || "Not provided"}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="lead-company">
                        <Building2 size={15} />
                        <div>
                          <div>{lead.company || "Not provided"}</div>
                          <small className="hub-muted">{lead.source}</small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span
                        className={`score-badge ${(
                          lead.classification || "Cold"
                        ).toLowerCase()}`}
                        title={lead.score_reason || "Click AI Score to evaluate"}
                      >
                        {lead.score} · {lead.classification}
                      </span>
                    </td>

                    <td>
                      <span className="hub-assignee">
                        <UserCog size={14} />
                        {lead.assigned_to || "Unassigned"}
                      </span>
                    </td>

                    <td>
                      <select
                        className={`lead-status ${lead.status.toLowerCase()}`}
                        value={lead.status}
                        onChange={(e) =>
                          updateLead(lead.id, { status: e.target.value })
                        }
                      >
                        <option value="New">New</option>
                        <option value="Contacted">Contacted</option>
                        <option value="Qualified">Qualified</option>
                        <option value="Converted">Converted</option>
                        <option value="Lost">Lost</option>
                      </select>
                    </td>

                    <td>
                      <div className="lead-date">
                        <Calendar size={14} />
                        {formatDate(lead.created_at)}
                      </div>
                    </td>

                    <td>
                      <div className="hub-row-actions">
                        <button
                          className="hub-icon-action ai"
                          onClick={() => scoreLead(lead)}
                          disabled={scoringLeadId === lead.id}
                          title="Score lead with AI"
                        >
                          {scoringLeadId === lead.id ? (
                            <Loader2 size={15} className="spin-icon" />
                          ) : (
                            <Sparkles size={15} />
                          )}
                        </button>

                        <button
                          className="hub-icon-action"
                          onClick={() => loadActivities(lead)}
                          title="View activity history & message"
                        >
                          <History size={15} />
                        </button>

                        <button
                          className="lead-delete-btn"
                          onClick={() => deleteLead(lead.id)}
                          title="Delete lead"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

              {!loading && leads.length === 0 && (
                <tr>
                  <td colSpan="7">
                    <div className="leads-empty">
                      <Users size={35} />
                      <h3>No leads found</h3>
                      <p>Try changing your search or add a new lead.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ADD LEAD MODAL */}
      {showModal && (
        <div className="lead-modal-overlay">
          <div className="lead-modal hub-modal-wide">
            <div className="lead-modal-heading">
              <div>
                <h2>Add New Lead</h2>
                <p>Persisted directly in SQLite and triggers workflows.</p>
              </div>
              <button onClick={() => setShowModal(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={addLead}>
              <div className="hub-form-grid">
                <div>
                  <label>Full Name *</label>
                  <input
                    type="text"
                    placeholder="Enter full name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label>Email Address *</label>
                  <input
                    type="email"
                    placeholder="Enter email address"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    required
                  />
                </div>
                <div>
                  <label>Phone Number</label>
                  <input
                    type="tel"
                    placeholder="+91 9876543210"
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label>Company Name</label>
                  <input
                    type="text"
                    placeholder="Company name"
                    value={form.company}
                    onChange={(e) =>
                      setForm({ ...form, company: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label>Budget</label>
                  <input
                    type="text"
                    placeholder="e.g. $2,000"
                    value={form.budget}
                    onChange={(e) =>
                      setForm({ ...form, budget: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label>Assign To</label>
                  <input
                    type="text"
                    placeholder="e.g. Aarav"
                    value={form.assigned_to}
                    onChange={(e) =>
                      setForm({ ...form, assigned_to: e.target.value })
                    }
                  />
                </div>
              </div>

              <label>Inquiry Message</label>
              <textarea
                placeholder="Notes or message from customer..."
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
              />

              <label className="hub-checkbox">
                <input
                  type="checkbox"
                  checked={form.auto_score}
                  onChange={(e) =>
                    setForm({ ...form, auto_score: e.target.checked })
                  }
                />
                Automatically run AI lead scoring on save
              </label>

              <button type="submit" className="lead-add-btn lead-submit">
                <Plus size={17} />
                Save Lead
              </button>
            </form>
          </div>
        </div>
      )}

      {/* LEAD DETAILS & ACTIVITY MODAL */}
      {selectedLead && (
        <div className="lead-modal-overlay">
          <div className="lead-modal hub-modal-wide">
            <div className="lead-modal-heading">
              <div>
                <h2>
                  {selectedLead.name}{" "}
                  <span
                    className={`score-badge ${(
                      selectedLead.classification || "Cold"
                    ).toLowerCase()}`}
                  >
                    {selectedLead.score} · {selectedLead.classification}
                  </span>
                </h2>
                <p>
                  {selectedLead.email}
                  {selectedLead.company ? ` · ${selectedLead.company}` : ""}
                </p>
              </div>
              <button onClick={() => setSelectedLead(null)}>
                <X size={20} />
              </button>
            </div>

            {selectedLead.score_reason && (
              <div className="hub-info-box">
                <strong>AI Scoring Summary:</strong> {selectedLead.score_reason}
              </div>
            )}

            <div className="hub-inline-controls">
              <button
                type="button"
                className="hub-secondary-btn"
                onClick={sendQuickEmail}
                disabled={sendingMsg}
              >
                <Mail size={15} />
                Send Welcome Email
              </button>
              <button
                type="button"
                className="hub-secondary-btn"
                onClick={sendQuickWhatsApp}
                disabled={sendingMsg}
              >
                <MessageSquare size={15} />
                Send WhatsApp
              </button>
              <button
                type="button"
                className="hub-secondary-btn"
                onClick={() => scoreLead(selectedLead)}
                disabled={scoringLeadId === selectedLead.id}
              >
                <Sparkles size={15} />
                Re-score with AI
              </button>
            </div>

            {msgStatus && <div className="hub-status-pill">{msgStatus}</div>}

            <div className="hub-assign-row">
              <label>Assigned Team Member:</label>
              <input
                type="text"
                defaultValue={selectedLead.assigned_to || ""}
                placeholder="Type name and press Enter"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    updateLead(selectedLead.id, {
                      assigned_to: e.currentTarget.value,
                    });
                  }
                }}
              />
            </div>

            <form className="hub-note-form" onSubmit={addNote}>
              <input
                type="text"
                placeholder="Add activity note..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
              />
              <button type="submit" className="lead-add-btn">
                <Send size={15} />
                Add
              </button>
            </form>

            <h3 className="hub-subheading">Activity Timeline</h3>
            <div className="hub-timeline">
              {loadingActivities && <p className="hub-muted">Loading...</p>}
              {!loadingActivities && activities.length === 0 && (
                <p className="hub-muted">No activities recorded yet.</p>
              )}
              {!loadingActivities &&
                activities.map((act) => (
                  <div className="hub-timeline-item" key={act.id}>
                    <div className="hub-timeline-dot" />
                    <div>
                      <div className="hub-timeline-meta">
                        <strong>{act.activity_type.replaceAll("_", " ")}</strong>
                        <span>{formatDateTime(act.created_at)}</span>
                      </div>
                      <p>{act.description}</p>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* PUBLIC CAPTURE API MODAL */}
      {showEmbedModal && (
        <div className="lead-modal-overlay">
          <div className="lead-modal hub-modal-wide">
            <div className="lead-modal-heading">
              <div>
                <h2>Public Lead-Capture API</h2>
                <p>
                  Connect contact forms on generated websites directly to your
                  CRM.
                </p>
              </div>
              <button onClick={() => setShowEmbedModal(false)}>
                <X size={20} />
              </button>
            </div>

            <p className="hub-muted" style={{ marginBottom: 10 }}>
              POST <code>{API_BASE_URL}/public/leads</code> — auto-scores each
              submission and fires <code>lead.created</code> workflows.
            </p>

            <pre className="hub-code-block">{embedSnippet}</pre>

            <button
              type="button"
              className="lead-add-btn lead-submit"
              onClick={() => {
                navigator.clipboard?.writeText(embedSnippet);
                setCopiedEmbed(true);
                setTimeout(() => setCopiedEmbed(false), 1800);
              }}
            >
              {copiedEmbed ? <Check size={16} /> : <Copy size={16} />}
              {copiedEmbed ? "Copied!" : "Copy Snippet"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Leads;
