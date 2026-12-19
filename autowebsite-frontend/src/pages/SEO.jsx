import { useState } from "react";

import {
  Search,
  TrendingUp,
  Globe,
  Target,
  Plus,
  Trash2,
  CheckCircle,
  AlertCircle,
  Gauge,
  FileText,
  BarChart3,
  X,
  Sparkles,
  Loader2,
  Check,
  SlidersHorizontal,
} from "lucide-react";

const API_BASE_URL = "http://127.0.0.1:8000";

function formatPageContent(page, fallbackDescription) {
  if (!page) return fallbackDescription;
  const parts = [];
  if (page.title) parts.push(page.title);
  if (Array.isArray(page.sections)) {
    page.sections.forEach((sec) => {
      if (sec.heading) parts.push(sec.heading);
      if (sec.content) parts.push(sec.content);
    });
  }
  const combined = parts.join(". ").trim();
  return combined.length >= 10 ? combined : fallbackDescription;
}

function SEO({ generatedWebsite = null, onUpdateSeo = null }) {
  const aiSeo = generatedWebsite?.seo || null;
  const aiPages = Array.isArray(generatedWebsite?.pages)
    ? generatedWebsite.pages
    : [];
  const defaultPage = aiPages[0] || null;

  const [keywords, setKeywords] = useState(() =>
    Array.isArray(aiSeo?.keywords) && aiSeo.keywords.length > 0
      ? aiSeo.keywords.map((kw, index) => ({
          id: index + 1,
          name: kw,
          position: "-",
          volume: "AI Generated",
          status: "AI Keyword",
        }))
      : [
          { id: 1, name: "website builder", position: 4, volume: "12.5K", status: "Improving" },
          { id: 2, name: "AI website design", position: 8, volume: "8.2K", status: "Improving" },
          { id: 3, name: "portfolio website", position: 12, volume: "5.4K", status: "Declining" },
          { id: 4, name: "business website", position: 6, volume: "9.8K", status: "Improving" },
        ]
  );

  const [newKeyword, setNewKeyword] = useState("");
  const [showModal, setShowModal] = useState(false);

  const [metaTitle, setMetaTitle] = useState(
    aiSeo?.meta_title || "Autosite - AI Website Builder"
  );

  const [metaDescription, setMetaDescription] = useState(
    aiSeo?.meta_description ||
      "Create beautiful, responsive websites effortlessly with Autosite AI Website Builder."
  );

  const [selectedPageIndex, setSelectedPageIndex] = useState(0);
  const [showSeoInputs, setShowSeoInputs] = useState(false);
  const [seoBusinessName, setSeoBusinessName] = useState(
    generatedWebsite?.business_name || "Autosite Website"
  );
  const [seoBusinessDescription, setSeoBusinessDescription] = useState(
    generatedWebsite?.business_description ||
      generatedWebsite?.tagline ||
      "Create beautiful, responsive websites effortlessly with Autosite AI Website Builder."
  );
  const [seoPageName, setSeoPageName] = useState(
    defaultPage?.page_name || "Home"
  );
  const [seoPageContent, setSeoPageContent] = useState(() =>
    formatPageContent(
      defaultPage,
      generatedWebsite?.tagline ||
        "Create beautiful, responsive websites effortlessly with Autosite AI Website Builder."
    )
  );
  const [seoTargetAudience, setSeoTargetAudience] = useState(
    generatedWebsite?.target_audience || ""
  );
  const [isGeneratingSeo, setIsGeneratingSeo] = useState(false);
  const [seoError, setSeoError] = useState("");
  const [generatedSeoResult, setGeneratedSeoResult] = useState(null);
  const [appliedSuggestions, setAppliedSuggestions] = useState([]);

  const handlePageSelect = (index) => {
    setSelectedPageIndex(index);
    const page = aiPages[index];
    if (!page) return;
    setSeoPageName(page.page_name || "Home");
    setSeoPageContent(
      formatPageContent(page, seoBusinessDescription)
    );
  };

  const handleGenerateSeo = async () => {
    if (isGeneratingSeo) return;

    const businessName = seoBusinessName.trim();
    const businessDescription = seoBusinessDescription.trim();
    const pageName = seoPageName.trim();
    const pageContent = seoPageContent.trim();

    if (
      businessName.length < 2 ||
      businessDescription.length < 10 ||
      pageName.length < 2 ||
      pageContent.length < 10
    ) {
      setSeoError(
        "Business name, business description (10+ chars), page name, and page content (10+ chars) are required."
      );
      setShowSeoInputs(true);
      return;
    }

    setIsGeneratingSeo(true);
    setSeoError("");

    try {
      const response = await fetch(`${API_BASE_URL}/ai/generate-seo`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          business_name: businessName,
          business_description: businessDescription,
          page_name: pageName,
          page_content: pageContent,
          target_audience: seoTargetAudience.trim() || null,
          existing_keywords: keywords.map((kw) => kw.name),
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const detail =
          typeof data?.detail === "string"
            ? data.detail
            : Array.isArray(data?.detail)
            ? data.detail.map((item) => item.msg).join(", ")
            : `SEO generation failed with status ${response.status}`;
        throw new Error(detail);
      }

      if (!data?.meta_title || !data?.meta_description) {
        throw new Error("Backend returned an incomplete SEO response.");
      }

      setGeneratedSeoResult(data);
    } catch (error) {
      if (error instanceof TypeError) {
        setSeoError(
          "Could not reach the AI backend at http://127.0.0.1:8000. Make sure FastAPI is running."
        );
      } else {
        setSeoError(
          error.message || "AI SEO generation failed. Please try again."
        );
      }
    } finally {
      setIsGeneratingSeo(false);
    }
  };

  const applyGeneratedSeo = () => {
    if (!generatedSeoResult) return;

    setMetaTitle(generatedSeoResult.meta_title);
    setMetaDescription(generatedSeoResult.meta_description);

    const newKeywords = Array.isArray(generatedSeoResult.keywords)
      ? generatedSeoResult.keywords.map((kw, index) => ({
          id: Date.now() + index,
          name: kw,
          position: "-",
          volume: "AI Generated",
          status: "AI Keyword",
        }))
      : [];

    if (newKeywords.length > 0) {
      setKeywords(newKeywords);
    }

    if (Array.isArray(generatedSeoResult.suggestions)) {
      setAppliedSuggestions(generatedSeoResult.suggestions);
    }

    if (onUpdateSeo) {
      onUpdateSeo({
        meta_title: generatedSeoResult.meta_title,
        meta_description: generatedSeoResult.meta_description,
        keywords: generatedSeoResult.keywords || [],
      });
    }

    setGeneratedSeoResult(null);
  };

  const auditItems = [
    { name: "Meta title is configured", done: metaTitle.trim().length > 0 },
    { name: "Meta description is configured", done: metaDescription.trim().length > 0 },
    { name: "Mobile-friendly design", done: true },
    { name: "Image alt text", done: false },
    { name: "XML sitemap", done: true },
    { name: "Broken links check", done: false },
  ];

  const addKeyword = () => {
    if (!newKeyword.trim()) return;

    setKeywords((previous) => [
      ...previous,
      {
        id: Date.now(),
        name: newKeyword.trim(),
        position: "-",
        volume: "N/A",
        status: "New",
      },
    ]);

    setNewKeyword("");
    setShowModal(false);
  };

  const deleteKeyword = (id) => {
    setKeywords((previous) =>
      previous.filter((keyword) => keyword.id !== id)
    );
  };

  const seoStats = [
    {
      title: "SEO Score",
      value: "92/100",
      icon: Gauge,
      change: "+8.5%",
    },
    {
      title: "Organic Traffic",
      value: "12.8K",
      icon: TrendingUp,
      change: "+12.4%",
    },
    {
      title: "Keywords Tracked",
      value: keywords.length.toString(),
      icon: Target,
      change: "Tracked",
    },
    {
      title: "Indexed Pages",
      value: "48",
      icon: Globe,
      change: "+6 Pages",
    },
  ];

  return (
    <div className="seo-page">

      {/* HEADER */}

      <div className="seo-header">

        <div>
          <span className="eyebrow">
            <Search size={15} />
            SEARCH ENGINE OPTIMIZATION
          </span>

          <h1>SEO Dashboard</h1>

          <p>
            {generatedWebsite?.seo
              ? `Showing AI-generated SEO metadata for ${generatedWebsite.business_name}.`
              : "Monitor your website performance and improve search visibility."}
          </p>
        </div>

        <div className="seo-header-actions">
          <button
            type="button"
            className="seo-ai-btn"
            disabled={isGeneratingSeo}
            onClick={handleGenerateSeo}
          >
            {isGeneratingSeo ? (
              <>
                <Loader2 size={17} className="spin-icon" />
                Generating SEO...
              </>
            ) : (
              <>
                <Sparkles size={17} />
                Generate SEO with AI
              </>
            )}
          </button>

          <button
            type="button"
            className="seo-context-btn"
            onClick={() => setShowSeoInputs((prev) => !prev)}
          >
            <SlidersHorizontal size={16} />
            {showSeoInputs ? "Hide SEO Inputs" : "Page Context"}
          </button>

          <button
            className="seo-add-btn"
            onClick={() => setShowModal(true)}
          >
            <Plus size={18} />
            Add Keyword
          </button>
        </div>

      </div>

      {showSeoInputs && (
        <section className="seo-ai-panel">
          <div className="seo-ai-panel-header">
            <div>
              <h2>AI SEO Context</h2>
              <p>
                Choose a page or customize details before running AI SEO generation.
              </p>
            </div>
          </div>

          {aiPages.length > 0 && (
            <div className="seo-page-pills">
              {aiPages.map((page, index) => (
                <button
                  type="button"
                  key={page.page_name || index}
                  className={index === selectedPageIndex ? "active" : ""}
                  onClick={() => handlePageSelect(index)}
                >
                  {page.page_name}
                </button>
              ))}
            </div>
          )}

          <div className="seo-ai-inputs-grid">
            <div>
              <label>Business Name</label>
              <input
                type="text"
                value={seoBusinessName}
                onChange={(e) => setSeoBusinessName(e.target.value)}
              />
            </div>

            <div>
              <label>Page Name</label>
              <input
                type="text"
                value={seoPageName}
                onChange={(e) => setSeoPageName(e.target.value)}
              />
            </div>

            <div>
              <label>Target Audience (optional)</label>
              <input
                type="text"
                placeholder="e.g. Local coffee lovers"
                value={seoTargetAudience}
                onChange={(e) => setSeoTargetAudience(e.target.value)}
              />
            </div>

            <div>
              <label>Business Description</label>
              <input
                type="text"
                value={seoBusinessDescription}
                onChange={(e) => setSeoBusinessDescription(e.target.value)}
              />
            </div>
          </div>

          <label className="seo-ai-content-label">Page Content</label>
          <textarea
            className="seo-ai-content-textarea"
            value={seoPageContent}
            onChange={(e) => setSeoPageContent(e.target.value)}
          />
        </section>
      )}

      {seoError && (
        <div className="seo-ai-error" role="alert">
          <AlertCircle size={17} />
          <span>{seoError}</span>
        </div>
      )}

      {generatedSeoResult && (
        <section className="seo-ai-result-card">
          <div className="seo-ai-result-header">
            <div>
              <span className="eyebrow">
                <Sparkles size={14} />
                AI SEO SUGGESTION FOR {seoPageName.toUpperCase()}
              </span>
              <h2>Generated SEO Metadata</h2>
            </div>

            <div className="seo-ai-result-actions">
              <button
                type="button"
                className="seo-ai-apply-btn"
                onClick={applyGeneratedSeo}
              >
                <Check size={16} />
                Apply AI SEO
              </button>
              <button
                type="button"
                className="seo-ai-dismiss-btn"
                onClick={() => setGeneratedSeoResult(null)}
              >
                Dismiss
              </button>
            </div>
          </div>

          <div className="seo-ai-result-grid">
            <div className="seo-ai-result-block">
              <strong>
                Meta Title ({generatedSeoResult.meta_title.length}/60)
              </strong>
              <p>{generatedSeoResult.meta_title}</p>

              <strong>
                Meta Description ({generatedSeoResult.meta_description.length}/160)
              </strong>
              <p>{generatedSeoResult.meta_description}</p>

              <strong>Suggested Keywords</strong>
              <div className="seo-ai-keyword-chips">
                {(generatedSeoResult.keywords || []).map((kw, idx) => (
                  <span key={idx}>{kw}</span>
                ))}
              </div>
            </div>

            <div className="seo-ai-result-block">
              <strong>AI SEO Suggestions</strong>
              <ul className="seo-suggestions-list">
                {(generatedSeoResult.suggestions || []).map((item, idx) => (
                  <li key={idx}>
                    <CheckCircle size={15} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {appliedSuggestions.length > 0 && !generatedSeoResult && (
        <section className="seo-ai-applied-suggestions">
          <div className="seo-section-title">
            <div>
              <h2>AI SEO Recommendations</h2>
              <p>Actionable suggestions for {seoPageName} page.</p>
            </div>
            <Sparkles size={20} />
          </div>

          <ul className="seo-suggestions-list">
            {appliedSuggestions.map((item, idx) => (
              <li key={idx}>
                <CheckCircle size={15} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* STATISTICS */}

      <section className="seo-stats">

        {seoStats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="seo-stat-card" key={stat.title}>

              <div className="seo-stat-top">
                <span>{stat.title}</span>
                <Icon size={22} />
              </div>

              <h2>{stat.value}</h2>

              <span className="seo-stat-change">
                {stat.change}
              </span>

            </div>
          );
        })}

      </section>

      {/* MAIN SEO CONTENT */}

      <section className="seo-main-grid">

        {/* SEO SCORE */}

        <div className="seo-score-card">

          <div className="seo-section-title">
            <div>
              <h2>Website SEO Score</h2>
              <p>Your overall optimization performance.</p>
            </div>

            <Gauge size={22} />
          </div>

          <div className="seo-score-circle">
            <div>
              <h2>92</h2>
              <span>out of 100</span>
            </div>
          </div>

          <h3>Excellent Performance!</h3>

          <p>
            Your website has a strong SEO foundation.
            Continue improving your content and technical SEO.
          </p>

          <div className="seo-progress">
            <div></div>
          </div>

        </div>

        {/* WEBSITE PERFORMANCE */}

        <div className="seo-performance-card">

          <div className="seo-section-title">
            <div>
              <h2>Website Performance</h2>
              <p>Overview of website optimization.</p>
            </div>

            <BarChart3 size={22} />
          </div>

          <div className="performance-item">
            <div>
              <span>Page Speed</span>
              <h3>94/100</h3>
            </div>

            <span className="performance-good">
              Excellent
            </span>
          </div>

          <div className="performance-bar">
            <div style={{ width: "94%" }}></div>
          </div>

          <div className="performance-item">
            <div>
              <span>Mobile Optimization</span>
              <h3>88/100</h3>
            </div>

            <span className="performance-good">
              Good
            </span>
          </div>

          <div className="performance-bar">
            <div style={{ width: "88%" }}></div>
          </div>

          <div className="performance-item">
            <div>
              <span>Accessibility</span>
              <h3>91/100</h3>
            </div>

            <span className="performance-good">
              Excellent
            </span>
          </div>

          <div className="performance-bar">
            <div style={{ width: "91%" }}></div>
          </div>

        </div>

      </section>

      {/* KEYWORD ANALYSIS */}

      <section className="seo-keyword-section">

        <div className="seo-section-heading">

          <div>
            <h2>Keyword Analysis</h2>
            <p>Track and manage your target keywords.</p>
          </div>

          <button
            className="seo-add-btn"
            onClick={() => setShowModal(true)}
          >
            <Plus size={17} />
            Add Keyword
          </button>

        </div>

        <div className="seo-table-wrapper">

          <table className="seo-table">

            <thead>
              <tr>
                <th>Keyword</th>
                <th>Position</th>
                <th>Search Volume</th>
                <th>Performance</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>

              {keywords.map((keyword) => (

                <tr key={keyword.id}>

                  <td>
                    <div className="keyword-name">
                      <Search size={16} />
                      {keyword.name}
                    </div>
                  </td>

                  <td>
                    #{keyword.position}
                  </td>

                  <td>{keyword.volume}</td>

                  <td>
                    <span
                      className={`keyword-status ${
                        keyword.status === "Declining"
                          ? "declining"
                          : "improving"
                      }`}
                    >
                      {keyword.status}
                    </span>
                  </td>

                  <td>
                    <button
                      className="seo-delete-btn"
                      onClick={() => deleteKeyword(keyword.id)}
                      title="Delete keyword"
                    >
                      <Trash2 size={17} />
                    </button>
                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      </section>

      {/* SEO AUDIT */}

      <section className="seo-audit-section">

        <div className="seo-section-title">
          <div>
            <h2>SEO Audit Checklist</h2>
            <p>Important optimization tasks for your website.</p>
          </div>

          <FileText size={22} />
        </div>

        <div className="seo-audit-grid">

          {auditItems.map((item, index) => (

            <div className="seo-audit-item" key={index}>

              {item.done ? (
                <CheckCircle size={19} className="audit-done" />
              ) : (
                <AlertCircle size={19} className="audit-pending" />
              )}

              <span>{item.name}</span>

              <strong className={item.done ? "completed" : "pending"}>
                {item.done ? "Completed" : "Pending"}
              </strong>

            </div>

          ))}

        </div>

      </section>

      {/* META TAG EDITOR */}

      <section className="seo-meta-section">

        <div className="seo-section-title">
          <div>
            <h2>Meta Tags Editor</h2>
            <p>Customize how your website appears in search results.</p>
          </div>

          <FileText size={22} />
        </div>

        <div className="seo-meta-form">

          <label>Meta Title</label>

          <input
            type="text"
            value={metaTitle}
            onChange={(e) => setMetaTitle(e.target.value)}
            placeholder="Enter website title"
          />

          <span className="meta-counter">
            {metaTitle.length}/60 characters
          </span>

          <label>Meta Description</label>

          <textarea
            value={metaDescription}
            onChange={(e) => setMetaDescription(e.target.value)}
            placeholder="Enter website description"
          />

          <span className="meta-counter">
            {metaDescription.length}/160 characters
          </span>

        </div>

        {/* GOOGLE SEARCH PREVIEW */}

        <div className="google-preview">

          <span>Google Search Preview</span>

          <h3>{metaTitle || "Your Website Title"}</h3>

          <p>
            {generatedWebsite
              ? `https://${generatedWebsite.business_name
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/(^-|-$)/g, "") || "yourwebsite"}.autosite`
              : "https://yourwebsite.com"}
          </p>

          <span>
            {metaDescription || "Your website description will appear here."}
          </span>

        </div>

      </section>

      {/* ADD KEYWORD MODAL */}

      {showModal && (

        <div className="seo-modal-overlay">

          <div className="seo-modal">

            <div className="seo-modal-heading">

              <div>
                <h2>Add New Keyword</h2>
                <p>Enter a keyword to track.</p>
              </div>

              <button onClick={() => setShowModal(false)}>
                <X size={20} />
              </button>

            </div>

            <label>Keyword Name</label>

            <input
              type="text"
              placeholder="Example: AI website builder"
              value={newKeyword}
              onChange={(e) => setNewKeyword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addKeyword()}
            />

            <button
              className="seo-add-btn seo-modal-submit"
              onClick={addKeyword}
            >
              <Plus size={17} />
              Add Keyword
            </button>

          </div>

        </div>

      )}

    </div>
  );
}

export default SEO;