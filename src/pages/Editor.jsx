import { useState } from "react";

import {
  Monitor,
  Smartphone,
  Type,
  Palette,
  Image,
  Layout,
  Plus,
  Trash2,
  Save,
  Eye,
  Globe,
  Sparkles,
} from "lucide-react";

function Editor() {
  const [title, setTitle] = useState("Build Something Amazing");
  const [subtitle, setSubtitle] = useState(
    "Create beautiful websites with the power of AI."
  );

  const [buttonText, setButtonText] = useState("Get Started");

  const [themeColor, setThemeColor] = useState("#7658ed");

  const [activeTab, setActiveTab] = useState("Design");

  const [device, setDevice] = useState("desktop");

  const [sections, setSections] = useState([
    "Hero Section",
    "About Section",
    "Services Section",
    "Contact Section",
  ]);

  const addSection = () => {
    setSections([
      ...sections,
      `New Section ${sections.length + 1}`,
    ]);
  };

  const removeSection = (index) => {
    setSections(
      sections.filter((_, i) => i !== index)
    );
  };

  const saveChanges = () => {
    localStorage.setItem(
      "autosite_editor",
      JSON.stringify({
        title,
        subtitle,
        buttonText,
        themeColor,
        sections,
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
              <span>mywebsite.autosite</span>
            </div>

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

                <h2>MyWebsite</h2>

                <div>
                  <span>Home</span>
                  <span>About</span>
                  <span>Contact</span>
                </div>

              </nav>

              {/* HERO SECTION */}

              {sections.includes("Hero Section") && (

                <section
                  className="preview-hero"
                  style={{
                    background: `linear-gradient(135deg, ${themeColor}, #17152d)`,
                  }}
                >

                  <div className="preview-hero-content">

                    <span>
                      WELCOME TO MY WEBSITE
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

              {sections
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
                © 2026 MyWebsite. All rights reserved.
              </footer>

            </div>

          </div>

        </main>

      </div>

    </div>
  );
}

export default Editor;