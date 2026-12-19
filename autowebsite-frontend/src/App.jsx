import { useEffect, useState } from "react";

import {
  LayoutDashboard,
  Globe,
  Layers,
  Workflow,
  Search,
  Users,
  Bell,
  Plus,
  Sparkles,
  ArrowUpRight,
  MessageSquare,
  Settings,
  Menu,
  X,
  ExternalLink,
  Code2,
  Palette,
  Monitor,
  Loader2,
  AlertCircle,
  SlidersHorizontal,
  PlugZap,
} from "lucide-react";

import Websites from "./pages/Websites";
import Editor from "./pages/Editor";
import Workflows from "./pages/Workflows";
import SEO from "./pages/SEO";
import Leads from "./pages/Leads";
import Integrations from "./pages/Integrations";
import { API_BASE_URL, apiFetch } from "./api";

import "./App.css";

function buildGeneratePayload(promptText, extraDetails) {
  const description = promptText.trim();

  const inferBusinessName = (text) => {
    const namedMatch = text.match(/(?:called|named)\s+["']?([A-Za-z0-9&'\s]{2,35})/i);
    if (namedMatch?.[1]) {
      return namedMatch[1].trim();
    }

    const words = text
      .replace(/[^a-zA-Z0-9\s&'-]/g, " ")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 4);

    const candidate = words.join(" ");
    return candidate.length >= 2 ? candidate : "My Business";
  };

  const inferCategory = (text) => {
    const lower = text.toLowerCase();
    if (lower.includes("portfolio") || lower.includes("designer") || lower.includes("photographer")) {
      return "Creative Portfolio";
    }
    if (lower.includes("cafe") || lower.includes("coffee") || lower.includes("bakery") || lower.includes("restaurant")) {
      return "Food & Hospitality";
    }
    if (lower.includes("agency") || lower.includes("marketing") || lower.includes("consulting")) {
      return "Agency & Consulting";
    }
    if (lower.includes("shop") || lower.includes("store") || lower.includes("ecommerce")) {
      return "E-Commerce";
    }
    if (lower.includes("saas") || lower.includes("software") || lower.includes("app") || lower.includes("tech")) {
      return "Technology & SaaS";
    }
    return "Business Website";
  };

  const inferStyle = (text) => {
    const lower = text.toLowerCase();
    if (lower.includes("minimal")) return "Minimal";
    if (lower.includes("bold")) return "Bold";
    if (lower.includes("luxury") || lower.includes("elegant")) return "Elegant";
    if (lower.includes("playful") || lower.includes("creative")) return "Creative";
    return "Modern";
  };

  const businessName = extraDetails.businessName.trim() || inferBusinessName(description);
  const businessCategory = extraDetails.businessCategory.trim() || inferCategory(description);
  const targetAudience = extraDetails.targetAudience.trim() || null;
  const preferredStyle = extraDetails.preferredStyle.trim() || inferStyle(description);

  return {
    business_name: businessName.length >= 2 ? businessName : "My Business",
    business_description: description,
    business_category: businessCategory.length >= 2 ? businessCategory : "Business Website",
    target_audience: targetAudience,
    preferred_style: preferredStyle,
  };
}

function App() {
  const [active, setActive] = useState("Studio");
  const [prompt, setPrompt] = useState("");
  const [showDetails, setShowDetails] = useState(false);
  const [siteDetails, setSiteDetails] = useState({
    businessName: "",
    businessCategory: "",
    targetAudience: "",
    preferredStyle: "",
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationJob, setGenerationJob] = useState(null);
  const [generateError, setGenerateError] = useState("");
  const [generatedWebsite, setGeneratedWebsite] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [liveCounts, setLiveCounts] = useState({ leads: 0, activeWorkflows: 0 });

  useEffect(() => {
    let cancelled = false;
    const fetchCounts = async () => {
      try {
        const [leadsRes, wfRes] = await Promise.all([
          apiFetch("/leads?limit=1"),
          apiFetch("/workflows"),
        ]);
        if (cancelled) return;
        setLiveCounts({
          leads: leadsRes?.summary?.total ?? 0,
          activeWorkflows: Array.isArray(wfRes)
            ? wfRes.filter((w) => w.status === "Active").length
            : 0,
        });
      } catch {
        // Keep previous counts if backend is offline
      }
    };
    fetchCounts();
    return () => {
      cancelled = true;
    };
  }, [active]);

  const [websites, setWebsites] = useState([
    {
      name: "My Portfolio",
      type: "Personal Website",
      status: "Draft",
    },
    {
      name: "Business Website",
      type: "Business Website",
      status: "Draft",
    },
  ]);

  // SIDEBAR NAVIGATION

  const navigation = [
    { name: "Studio", icon: LayoutDashboard },
    { name: "Websites", icon: Globe },
    { name: "Editor", icon: Layers },
    { name: "Workflows", icon: Workflow },
    { name: "SEO", icon: Search },
    { name: "Leads", icon: Users },
    { name: "Integrations", icon: PlugZap },
  ];

  // DASHBOARD STATISTICS

  const stats = [
    {
      title: "Total Websites",
      value: websites.length.toString().padStart(2, "0"),
      icon: Globe,
    },
    {
      title: "Total Leads",
      value: liveCounts.leads.toString().padStart(2, "0"),
      icon: Users,
    },
    {
      title: "SEO Score",
      value: "92%",
      icon: Search,
    },
    {
      title: "Active Workflows",
      value: liveCounts.activeWorkflows.toString().padStart(2, "0"),
      icon: Workflow,
    },
  ];

  // AI WEBSITE GENERATOR (with Job Progress Polling)

  const handleGenerate = async () => {
    if (isGenerating) return;

    const trimmedPrompt = prompt.trim();
    if (trimmedPrompt.length < 10) {
      setGenerateError(
        "Please enter at least 10 characters describing your website idea."
      );
      return;
    }

    const payload = buildGeneratePayload(trimmedPrompt, siteDetails);

    setIsGenerating(true);
    setGenerateError("");
    setGenerationJob({ progress: 5, current_step: "Submitting generation job..." });

    try {
      const createdJob = await apiFetch("/jobs/generate-site", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      const jobId = createdJob.job_id;
      let jobData = createdJob;
      setGenerationJob({
        progress: jobData.progress || 10,
        current_step: jobData.current_step || "Queued",
      });

      // Poll until completed or failed
      const startedAt = Date.now();
      while (Date.now() - startedAt < 90000) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        jobData = await apiFetch(`/jobs/${jobId}`);
        setGenerationJob({
          progress: jobData.progress ?? 0,
          current_step: jobData.current_step || "Processing...",
        });
        if (jobData.status === "completed") break;
        if (jobData.status === "failed") {
          throw new Error(jobData.error_message || "AI website generation failed.");
        }
      }

      if (jobData.status !== "completed" || !jobData?.result_payload?.website) {
        throw new Error("Generation job timed out or returned an unexpected format.");
      }

      const site = jobData.result_payload.website;

      const enrichedWebsite = {
        ...site,
        business_description: payload.business_description,
        target_audience: payload.target_audience,
      };

      const newWebsite = {
        id: Date.now(),
        name: site.business_name || payload.business_name,
        type: payload.business_category || "AI Generated Website",
        status: "Draft",
        generatedData: enrichedWebsite,
      };

      setGeneratedWebsite(enrichedWebsite);
      setWebsites((previous) => [newWebsite, ...previous]);
      setPrompt("");
    } catch (error) {
      if (error instanceof TypeError) {
        setGenerateError(
          `Could not reach the AI backend at ${API_BASE_URL}. Make sure FastAPI is running.`
        );
      } else {
        setGenerateError(
          error.message || "AI website generation failed. Please try again."
        );
      }
    } finally {
      setIsGenerating(false);
    }
  };

  // STUDIO DASHBOARD

  const renderStudio = () => (
    <>
      {/* WELCOME SECTION */}

      <section className="welcome-section">
        <div>
          <span className="eyebrow">
            <Sparkles size={15} />
            YOUR CREATIVE WORKSPACE
          </span>

          <h1>
            Good to see you<span>.</span>
          </h1>

          <p>
            Build something amazing with Autosite.
          </p>
        </div>

        <button
          className="new-website-btn"
          onClick={() => setActive("Websites")}
        >
          <Plus size={19} />
          New website
        </button>
      </section>

      {/* AI GENERATOR */}

      <section className="generator">
        <div className="generator-content">
          <span className="eyebrow">
            <Sparkles size={16} />
            AI WEBSITE GENERATOR
          </span>

          <h2>Your idea. Your website.</h2>

          <h2 className="gradient-text">
            Made effortlessly.
          </h2>

          <p>
            Describe your business and let Autosite help
            you create your website experience.
          </p>

          <div className="generator-input">
            <input
              type="text"
              placeholder="Describe the website you want to create..."
              value={prompt}
              disabled={isGenerating}
              onChange={(e) => {
                setPrompt(e.target.value);
                if (generateError) setGenerateError("");
              }}
              onKeyDown={(e) =>
                e.key === "Enter" && handleGenerate()
              }
            />

            <button
              onClick={handleGenerate}
              disabled={isGenerating}
            >
              {isGenerating ? (
                <>
                  <Loader2 size={16} className="spin-icon" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles size={16} />
                  Generate
                </>
              )}
            </button>
          </div>

          <div className="generator-meta-row">
            <span className="input-hint">
              Example: A modern portfolio for a creative designer.
            </span>

            <button
              type="button"
              className="details-toggle-btn"
              onClick={() => setShowDetails((prev) => !prev)}
            >
              <SlidersHorizontal size={14} />
              {showDetails ? "Hide details" : "Customize details (optional)"}
            </button>
          </div>

          {showDetails && (
            <div className="generator-details-grid">
              <input
                type="text"
                placeholder="Business name (e.g. Bean & Bloom)"
                value={siteDetails.businessName}
                disabled={isGenerating}
                onChange={(e) =>
                  setSiteDetails({
                    ...siteDetails,
                    businessName: e.target.value,
                  })
                }
              />
              <input
                type="text"
                placeholder="Category (e.g. Cafe & Bakery)"
                value={siteDetails.businessCategory}
                disabled={isGenerating}
                onChange={(e) =>
                  setSiteDetails({
                    ...siteDetails,
                    businessCategory: e.target.value,
                  })
                }
              />
              <input
                type="text"
                placeholder="Target audience (optional)"
                value={siteDetails.targetAudience}
                disabled={isGenerating}
                onChange={(e) =>
                  setSiteDetails({
                    ...siteDetails,
                    targetAudience: e.target.value,
                  })
                }
              />
              <input
                type="text"
                placeholder="Preferred style (e.g. Modern, Minimal)"
                value={siteDetails.preferredStyle}
                disabled={isGenerating}
                onChange={(e) =>
                  setSiteDetails({
                    ...siteDetails,
                    preferredStyle: e.target.value,
                  })
                }
              />
            </div>
          )}

          {isGenerating && generationJob && (
            <div className="job-progress-card">
              <div className="job-progress-header">
                <span>{generationJob.current_step}</span>
                <strong>{generationJob.progress}%</strong>
              </div>
              <div className="job-progress-track">
                <div
                  className="job-progress-fill"
                  style={{ width: `${generationJob.progress}%` }}
                />
              </div>
            </div>
          )}

          {generateError && (
            <div className="generator-error" role="alert">
              <AlertCircle size={16} />
              <span>{generateError}</span>
            </div>
          )}

          {generatedWebsite && (
            <div className="generated-summary-card">
              <div className="generated-summary-header">
                <div>
                  <span className="generated-badge">AI GENERATED</span>
                  <h3>{generatedWebsite.business_name}</h3>
                  <p>{generatedWebsite.tagline}</p>
                </div>

                <div className="generated-summary-actions">
                  <button
                    type="button"
                    onClick={() => setActive("Editor")}
                  >
                    Open in Editor
                    <ArrowUpRight size={15} />
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setActive("SEO")}
                  >
                    View SEO
                  </button>
                </div>
              </div>

              <div className="generated-summary-grid">
                <div className="generated-pages-preview">
                  <strong>
                    Pages ({generatedWebsite.pages?.length || 0})
                  </strong>
                  <div className="generated-page-pills">
                    {(generatedWebsite.pages || []).map((page, idx) => (
                      <span key={idx}>
                        {page.page_name} ({page.sections?.length || 0} sections)
                      </span>
                    ))}
                  </div>
                </div>

                {generatedWebsite.seo && (
                  <div className="generated-seo-preview">
                    <strong>SEO Metadata</strong>
                    <p>{generatedWebsite.seo.meta_title}</p>
                    <span>{generatedWebsite.seo.meta_description}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="generator-decoration">
          <Code2 size={100} strokeWidth={1} />
        </div>
      </section>

      {/* STATISTICS */}

      <section className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="stat-card" key={stat.title}>
              <div className="stat-top">
                <span>{stat.title}</span>
                <Icon size={21} />
              </div>

              <h2>{stat.value}</h2>

              <p>Workspace overview</p>
            </div>
          );
        })}
      </section>

      {/* WEBSITES AND OVERVIEW */}

      <section className="content-grid">
        <div className="websites-section">
          <div className="section-heading">
            <div>
              <h2>Your websites</h2>
              <p>Manage your recent projects.</p>
            </div>

            <button onClick={() => setActive("Websites")}>
              View all
              <ArrowUpRight size={17} />
            </button>
          </div>

          <div className="website-grid">
            {websites.map((website, index) => (
              <div
                className="website-card"
                key={website.id || index}
                style={website.generatedData ? { cursor: "pointer" } : undefined}
                onClick={() => {
                  if (website.generatedData) {
                    setGeneratedWebsite(website.generatedData);
                    setActive("Editor");
                  }
                }}
              >
                <div className="website-preview">
                  <div className="preview-icon">
                    <Monitor size={42} />
                  </div>

                  <span className="draft-badge">
                    {website.status}
                  </span>
                </div>

                <div className="website-info">
                  <h3>{website.name}</h3>
                  <p>{website.type}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* QUICK OVERVIEW */}

        <aside className="overview-card">
          <h2>Quick overview</h2>
          <p>Workspace tools</p>

          <div className="overview-item">
            <div className="overview-icon">
              <MessageSquare size={21} />
            </div>

            <div>
              <h3>AI Assistant</h3>
              <span>Create and improve content.</span>
            </div>
          </div>

          <div className="overview-item">
            <div className="overview-icon">
              <Workflow size={21} />
            </div>

            <div>
              <h3>Automation</h3>
              <span>Explore visual workflows.</span>
            </div>
          </div>

          <div className="overview-item">
            <div className="overview-icon">
              <Palette size={21} />
            </div>

            <div>
              <h3>Design Studio</h3>
              <span>Customize your website.</span>
            </div>
          </div>

          <button
            className="explore-btn"
            onClick={() => setActive("Editor")}
          >
            Explore workspace
            <ExternalLink size={16} />
          </button>
        </aside>
      </section>

      {/* FOOTER */}

      <footer className="footer">
        © 2026 Autosite Studio. Designed to create.
      </footer>
    </>
  );

  // PAGE ROUTING

  const renderPage = () => {
    switch (active) {
      case "Studio":
        return renderStudio();

      case "Websites":
        return (
          <Websites
            websites={websites}
            setWebsites={setWebsites}
            onOpenGenerated={(websiteData) => {
              setGeneratedWebsite(websiteData);
              setActive("Editor");
            }}
          />
        );

      case "Editor":
        return (
          <Editor
            key={generatedWebsite?.business_name || "default-editor"}
            generatedWebsite={generatedWebsite}
            onOpenSEO={() => setActive("SEO")}
          />
        );

      case "Workflows":
        return <Workflows />;

      case "SEO":
        return (
          <SEO
            key={generatedWebsite?.business_name || "default-seo"}
            generatedWebsite={generatedWebsite}
            onUpdateSeo={(updatedSeo) => {
              setGeneratedWebsite((prev) =>
                prev ? { ...prev, seo: updatedSeo } : prev
              );
            }}
          />
        );

      case "Leads":
        return <Leads />;

      case "Integrations":
        return <Integrations />;

      default:
        return renderStudio();
    }
  };

  // MAIN APP

  return (
    <div className="dashboard">

      {/* SIDEBAR */}

      <aside
        className={`sidebar ${
          sidebarOpen ? "sidebar-open" : ""
        }`}
      >
        <div className="brand">
          <div className="brand-logo">A</div>

          <div>
            <h2>autosite</h2>
            <span>WEBSITE STUDIO</span>
          </div>

          <button
            className="close-sidebar"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <p className="nav-heading">WORKSPACE</p>

        <nav className="navigation">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${
                  active === item.name ? "active" : ""
                }`}
                onClick={() => {
                  setActive(item.name);
                  setSidebarOpen(false);
                }}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        {/* WORKSPACE CARD */}

        <div className="workspace-card">
          <Sparkles size={19} />

          <h3>Your workspace</h3>

          <p>Your creative space is ready.</p>

          <div className="progress">
            <div></div>
          </div>
        </div>

        {/* SETTINGS */}

        <button
          className="sidebar-bottom"
          onClick={() => alert("Settings module coming soon!")}
        >
          <Settings size={18} />
          <span>Settings</span>
        </button>
      </aside>

      {/* MAIN CONTENT */}

      <main className="main-content">

        {/* TOPBAR */}

        <header className="topbar">
          <button
            className="menu-btn"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <Menu size={23} />
          </button>

          <div className="breadcrumb">
            Workspace <span>/</span> {active}
          </div>

          <div className="top-actions">
            <button className="icon-btn">
              <Bell size={20} />
            </button>

            <div className="profile">H</div>
          </div>
        </header>

        {/* ACTIVE PAGE */}

        {renderPage()}

      </main>

    </div>
  );
}

export default App;