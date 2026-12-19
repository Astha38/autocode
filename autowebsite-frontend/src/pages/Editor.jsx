import { useState } from "react";

import {
  Monitor,
  Smartphone,
  Palette,
  Layout,
  Plus,
  Trash2,
  Save,
  Eye,
  Globe,
  Sparkles,
  Search,
  Loader2,
  AlertCircle,
  Check,
  RotateCcw,
} from "lucide-react";

const API_BASE_URL = "http://127.0.0.1:8000";

function Editor({ generatedWebsite = null, onOpenSEO = null }) {
  const initialPages = Array.isArray(generatedWebsite?.pages)
    ? generatedWebsite.pages
    : [];
  const firstPage = initialPages[0] || null;

  const [title, setTitle] = useState(
    firstPage?.title ||
      generatedWebsite?.business_name ||
      "Build Something Amazing"
  );
  const [subtitle, setSubtitle] = useState(
    generatedWebsite?.tagline ||
      "Create beautiful websites with the power of AI."
  );

  const [buttonText, setButtonText] = useState("Get Started");

  const [themeColor, setThemeColor] = useState("#7658ed");

  const [activeTab, setActiveTab] = useState("Design");

  const [device, setDevice] = useState("desktop");

  const [pages, setPages] = useState(initialPages);
  const [activePageIndex, setActivePageIndex] = useState(0);

  const [sections, setSections] = useState(
    firstPage?.sections?.length
      ? firstPage.sections.map((section) => section.heading)
      : ["Hero Section", "About Section", "Services Section", "Contact Section"]
  );

  const [rewriteTarget, setRewriteTarget] = useState("subtitle");
  const [rewriteTone, setRewriteTone] = useState("professional");
  const [rewriteLength, setRewriteLength] = useState("similar");
  const [rewriteInstructions, setRewriteInstructions] = useState("");
  const [isRewriting, setIsRewriting] = useState(false);
  const [rewriteError, setRewriteError] = useState("");
  const [rewriteResult, setRewriteResult] = useState(null);

  const activeGeneratedPage =
    pages.length > 0 ? pages[activePageIndex] || pages[0] : null;

  const selectGeneratedPage = (index) => {
    const page = pages[index];
    if (!page) return;
    setActivePageIndex(index);
    setTitle(page.title || generatedWebsite?.business_name || "Welcome");
    setSections((page.sections || []).map((section) => section.heading));
    setRewriteTarget("subtitle");
    setRewriteError("");
    setRewriteResult(null);
  };

  const getTargetTextAndLabel = (targetKey) => {
    if (targetKey === "title") {
      return { text: title, label: "Heading" };
    }
    if (targetKey === "subtitle") {
      return { text: subtitle, label: "Description" };
    }
    if (targetKey.startsWith("section:") && activeGeneratedPage?.sections) {
      const idx = Number(targetKey.split(":")[1]);
      const section = activeGeneratedPage.sections[idx];
      if (section) {
        return {
          text: section.content || "",
          label: `Section: ${section.heading}`,
        };
      }
    }
    return { text: subtitle, label: "Description" };
  };

  const handleRewrite = async () => {
    if (isRewriting) return;

    const { text, label } = getTargetTextAndLabel(rewriteTarget);
    const trimmedText = text.trim();

    if (trimmedText.length < 3) {
      setRewriteError(
        `The selected "${label}" field needs at least 3 characters to rewrite.`
      );
      return;
    }

    setIsRewriting(true);
    setRewriteError("");
    setRewriteResult(null);

    try {
      const response = await fetch(`${API_BASE_URL}/ai/rewrite`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: trimmedText,
          tone: rewriteTone,
          length: rewriteLength,
          instructions: rewriteInstructions.trim() || null,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const detail =
          typeof data?.detail === "string"
            ? data.detail
            : Array.isArray(data?.detail)
            ? data.detail.map((item) => item.msg).join(", ")
            : `Rewrite failed with status ${response.status}`;
        throw new Error(detail);
      }

      if (!data?.rewritten_text) {
        throw new Error("Backend returned an empty rewritten text response.");
      }

      setRewriteResult({
        targetKey: rewriteTarget,
        targetLabel: label,
        originalText: trimmedText,
        rewrittenText: data.rewritten_text,
      });
    } catch (error) {
      if (error instanceof TypeError) {
        setRewriteError(
          "Could not reach the AI backend at http://127.0.0.1:8000. Make sure FastAPI is running."
        );
      } else {
        setRewriteError(
          error.message || "AI content rewriting failed. Please try again."
        );
      }
    } finally {
      setIsRewriting(false);
    }
  };

  const applyRewrite = () => {
    if (!rewriteResult) return;

    const { targetKey, rewrittenText } = rewriteResult;

    if (targetKey === "title") {
      setTitle(rewrittenText);
      if (activeGeneratedPage) {
        setPages((prevPages) =>
          prevPages.map((page, idx) =>
            idx === activePageIndex ? { ...page, title: rewrittenText } : page
          )
        );
      }
    } else if (targetKey === "subtitle") {
      setSubtitle(rewrittenText);
    } else if (targetKey.startsWith("section:") && activeGeneratedPage) {
      const sectionIdx = Number(targetKey.split(":")[1]);
      setPages((prevPages) =>
        prevPages.map((page, idx) =>
          idx === activePageIndex
            ? {
                ...page,
                sections: (page.sections || []).map((section, sIdx) =>
                  sIdx === sectionIdx
                    ? { ...section, content: rewrittenText }
                    : section
                ),
              }
            : page
        )
      );
    }

    setRewriteResult(null);
  };

  const keepOriginal = () => {
    setRewriteResult(null);
  };

  const addSection = () => {
    const nextHeading = `New Section ${sections.length + 1}`;
    setSections([...sections, nextHeading]);

    if (activeGeneratedPage) {
      setPages((prevPages) =>
        prevPages.map((page, idx) =>
          idx === activePageIndex
            ? {
                ...page,
                sections: [
                  ...(page.sections || []),
                  {
                    heading: nextHeading,
                    content: "Customize this section for your website.",
                  },
                ],
              }
            : page
        )
      );
    }
  };

  const removeSection = (index) => {
    setSections(sections.filter((_, i) => i !== index));

    if (activeGeneratedPage) {
      setPages((prevPages) =>
        prevPages.map((page, idx) =>
          idx === activePageIndex
            ? {
                ...page,
                sections: (page.sections || []).filter((_, i) => i !== index),
              }
            : page
        )
      );
    }
  };

  const saveChanges = () => {
    localStorage.setItem(
      "autosite_editor",
      JSON.stringify({
        businessName: generatedWebsite?.business_name || "MyWebsite",
        title,
        subtitle,
        buttonText,
        themeColor,
        sections,
        pages,
        seo: generatedWebsite?.seo || null,
      })
    );

    alert("Your changes have been saved!");
  };

  return (
    <div className="editor-page">

      {/* HEADER */}

      <div className="editor-header">

        <div>
          <span className="eyebrow">
            <Sparkles size={15} />
            WEBSITE DESIGN STUDIO
          </span>

          <h1>Website Editor</h1>

          <p>Customize your website visually.</p>
        </div>

        <div className="editor-header-actions">

          {generatedWebsite?.seo && onOpenSEO && (
            <button
              className="preview-btn"
              onClick={onOpenSEO}
            >
              <Search size={17} />
              View SEO
            </button>
          )}

          <button
            className="preview-btn"
            onClick={() => setDevice("desktop")}
          >
            <Eye size={17} />
            Preview
          </button>

          <button
            className="save-btn"
            onClick={saveChanges}
          >
            <Save size={17} />
            Save Changes
          </button>

        </div>

      </div>

      {/* EDITOR WORKSPACE */}

      <div className="editor-workspace">

        {/* LEFT PANEL */}

        <aside className="editor-sidebar">

          <div className="editor-tabs">

            <button
              className={activeTab === "Design" ? "selected" : ""}
              onClick={() => setActiveTab("Design")}
            >
              <Palette size={17} />
              Design
            </button>

            <button
              className={activeTab === "Sections" ? "selected" : ""}
              onClick={() => setActiveTab("Sections")}
            >
              <Layout size={17} />
              Sections
            </button>

          </div>

          {activeTab === "Design" && (

            <div className="editor-controls">

              <h3>Page Content</h3>

              <label>Heading</label>

              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />

              <label>Description</label>

              <textarea
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
              />

              <div className="ai-rewrite-box">
                <div className="ai-rewrite-header">
                  <span>
                    <Sparkles size={14} />
                    AI Content Rewriter
                  </span>
                </div>

                <label>Field to Rewrite</label>
                <select
                  value={rewriteTarget}
                  disabled={isRewriting}
                  onChange={(e) => {
                    setRewriteTarget(e.target.value);
                    setRewriteError("");
                  }}
                >
                  <option value="subtitle">Description</option>
                  <option value="title">Heading</option>
                  {activeGeneratedPage?.sections?.map((section, idx) => (
                    <option key={idx} value={`section:${idx}`}>
                      Section: {section.heading}
                    </option>
                  ))}
                </select>

                <div className="ai-rewrite-options">
                  <div>
                    <label>Tone</label>
                    <select
                      value={rewriteTone}
                      disabled={isRewriting}
                      onChange={(e) => setRewriteTone(e.target.value)}
                    >
                      <option value="professional">Professional</option>
                      <option value="friendly">Friendly</option>
                      <option value="persuasive">Persuasive</option>
                      <option value="casual">Casual</option>
                    </select>
                  </div>

                  <div>
                    <label>Length</label>
                    <select
                      value={rewriteLength}
                      disabled={isRewriting}
                      onChange={(e) => setRewriteLength(e.target.value)}
                    >
                      <option value="shorter">Shorter</option>
                      <option value="similar">Similar</option>
                      <option value="longer">Longer</option>
                    </select>
                  </div>
                </div>

                <label>Instructions (optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Highlight fresh daily baking"
                  value={rewriteInstructions}
                  disabled={isRewriting}
                  onChange={(e) => setRewriteInstructions(e.target.value)}
                />

                <button
                  type="button"
                  className="ai-rewrite-btn"
                  disabled={isRewriting}
                  onClick={handleRewrite}
                >
                  {isRewriting ? (
                    <>
                      <Loader2 size={15} className="spin-icon" />
                      Rewriting...
                    </>
                  ) : (
                    <>
                      <Sparkles size={15} />
                      Rewrite with AI
                    </>
                  )}
                </button>

                {rewriteError && (
                  <div className="ai-rewrite-error" role="alert">
                    <AlertCircle size={15} />
                    <span>{rewriteError}</span>
                  </div>
                )}

                {rewriteResult && (
                  <div className="ai-rewrite-result">
                    <span className="ai-rewrite-target-tag">
                      Suggestion for {rewriteResult.targetLabel}
                    </span>

                    <div className="ai-rewrite-compare">
                      <div>
                        <strong>Original</strong>
                        <p>{rewriteResult.originalText}</p>
                      </div>

                      <div>
                        <strong>Rewritten</strong>
                        <p>{rewriteResult.rewrittenText}</p>
                      </div>
                    </div>

                    <div className="ai-rewrite-actions">
                      <button
                        type="button"
                        className="apply-btn"
                        onClick={applyRewrite}
                      >
                        <Check size={14} />
                        Apply Rewritten
                      </button>
                      <button
                        type="button"
                        className="keep-btn"
                        onClick={keepOriginal}
                      >
                        <RotateCcw size={14} />
                        Keep Original
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <label>Button Text</label>

              <input
                value={buttonText}
                onChange={(e) =>
                  setButtonText(e.target.value)
                }
              />

              <div className="editor-divider"></div>

              <h3>Theme Settings</h3>

              <label>Primary Colour</label>

              <div className="color-picker">

                <input
                  type="color"
                  value={themeColor}
                  onChange={(e) =>
                    setThemeColor(e.target.value)
                  }
                />

                <span>{themeColor}</span>

              </div>

            </div>

          )}

          {activeTab === "Sections" && (

            <div className="sections-panel">

              <h3>Website Sections</h3>

              {sections.map((section, index) => (

                <div
                  className="section-item"
                  key={index}
                >

                  <span>
                    <Layout size={16} />
                    {section}
                  </span>

                  <button
                    onClick={() => removeSection(index)}
                  >
                    <Trash2 size={15} />
                  </button>

                </div>

              ))}

              <button
                className="add-section-btn"
                onClick={addSection}
              >
                <Plus size={17} />
                Add Section
              </button>

            </div>

          )}

        </aside>

        {/* PREVIEW AREA */}

        <main className="editor-canvas">

          <div className="canvas-toolbar">

            <div>
              <Globe size={17} />
              <span>
                {generatedWebsite
                  ? `${generatedWebsite.business_name
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/(^-|-$)/g, "") || "mywebsite"}.autosite`
                  : "mywebsite.autosite"}
              </span>
            </div>

            {pages.length > 0 && (
              <div className="editor-page-switcher">
                {pages.map((page, index) => (
                  <button
                    key={page.page_name || index}
                    className={
                      index === activePageIndex ? "active-page" : ""
                    }
                    onClick={() => selectGeneratedPage(index)}
                  >
                    {page.page_name}
                  </button>
                ))}
              </div>
            )}

            <div className="device-controls">

              <button
                className={device === "desktop" ? "active-device" : ""}
                onClick={() => setDevice("desktop")}
              >
                <Monitor size={18} />
              </button>

              <button
                className={device === "mobile" ? "active-device" : ""}
                onClick={() => setDevice("mobile")}
              >
                <Smartphone size={18} />
              </button>

            </div>

          </div>

          <div className="preview-container">

            <div
              className={`live-preview ${
                device === "mobile" ? "mobile-preview" : ""
              }`}
            >

              {/* WEBSITE NAVBAR */}

              <nav className="preview-navbar">

                <h2>{generatedWebsite?.business_name || "MyWebsite"}</h2>

                <div>
                  {pages.length > 0 ? (
                    pages.map((page, index) => (
                      <span
                        key={page.page_name || index}
                        style={{
                          cursor: "pointer",
                          fontWeight:
                            index === activePageIndex ? "700" : "400",
                          textDecoration:
                            index === activePageIndex ? "underline" : "none",
                        }}
                        onClick={() => selectGeneratedPage(index)}
                      >
                        {page.page_name}
                      </span>
                    ))
                  ) : (
                    <>
                      <span>Home</span>
                      <span>About</span>
                      <span>Contact</span>
                    </>
                  )}
                </div>

              </nav>

              {/* HERO SECTION */}

              {(activeGeneratedPage || sections.includes("Hero Section")) && (

                <section
                  className="preview-hero"
                  style={{
                    background: `linear-gradient(135deg, ${themeColor}, #17152d)`,
                  }}
                >

                  <div className="preview-hero-content">

                    <span>
                      {activeGeneratedPage
                        ? `${activeGeneratedPage.page_name.toUpperCase()} PAGE`
                        : "WELCOME TO MY WEBSITE"}
                    </span>

                    <h1>{title}</h1>

                    <p>{subtitle}</p>

                    <button>
                      {buttonText}
                    </button>

                  </div>

                </section>

              )}

              {/* OTHER SECTIONS */}

              {activeGeneratedPage
                ? (activeGeneratedPage.sections || []).map((section, index) => (
                    <section
                      className="preview-content-section"
                      key={`${activePageIndex}-${index}`}
                    >
                      <h2>{section.heading}</h2>
                      <p>{section.content}</p>
                    </section>
                  ))
                : sections
                    .filter((section) => section !== "Hero Section")
                    .map((section, index) => (
                      <section
                        className="preview-content-section"
                        key={index}
                      >
                        <h2>{section}</h2>
                        <p>
                          Customize this section for your website.
                        </p>
                      </section>
                    ))}

              <footer className="preview-footer">
                © 2026 {generatedWebsite?.business_name || "MyWebsite"}. All rights reserved.
              </footer>

            </div>

          </div>

        </main>

      </div>

    </div>
  );
}

export default Editor;