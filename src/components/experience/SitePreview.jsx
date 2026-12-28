import React, { useState } from "react";
import { Select, SegmentedControl } from "../ui/index.js";
import "./site-preview.css";
import { resolveAiTokens } from "../../lib/askAiTheme.js";
import {
  FOOTER_BG_DEFAULT,
  HEADER_BG_DEFAULT,
  HERO_BANNER_HEIGHT_DEFAULT,
  LOGO_HEIGHT_DEFAULT,
  applyAlphaToCssColors,
  backgroundToCss,
  lengthAmount,
} from "../../lib/directoryThemeDraft.js";

const REGION_LABELS = { header: "header", hero: "hero banner", body: "body", footer: "footer", askai: "Ask AI panel" };

/**
 * Miniature published-site mock (browser bar, header, hero strip, body, footer) driven by the
 * UNSAVED draft theme. A simplified React stand-in mirroring the CSS values generate_directory_site
 * computes — builders.ts is Deno code and can't be imported here, so defaults are hand-synced in
 * directoryThemeDraft.js. `highlight` outlines the region the active tab edits.
 */
const PREVIEW_ENTRIES = [
  ["Academy of Medical Educators", "Cardiff"],
  ["Royal Society Example", "London"],
  ["Northern Growers", "Leeds"],
  ["Coastal Collective", "Bristol"],
];

export default function SitePreview({ theme, directoryName, highlight = null, aiToken = null, cardColours = [], onEdit }) {
  const [view, setPage] = useState("home");
  const [device, setDevice] = useState("desktop");
  const mobile = device === "mobile";
  const edit = (target, label) => onEdit && (
    <button type="button" className="xp-edit" aria-label={`Edit ${label}`} title={`Edit ${label}`} onClick={() => onEdit(target)} />
  );
  const headerBgRaw = backgroundToCss(theme.headerBackground, HEADER_BG_DEFAULT.color);
  const hasBanner = !!theme.heroBannerUrl;
  const headerBg = hasBanner ? applyAlphaToCssColors(headerBgRaw, 0.6) : headerBgRaw;
  const footerBg = backgroundToCss(theme.footerBackground, FOOTER_BG_DEFAULT.color);
  const name = theme.siteTitle?.trim() || directoryName || "Your Directory";
  const showLogo = theme.headerMode !== "text";
  const showName = theme.showHeaderTitle !== false && theme.headerMode !== "logo";
  const logoH = Math.round(Math.min(40, Math.max(16, (theme.logoMaxHeight || LOGO_HEIGHT_DEFAULT) * 0.3)));
  const bannerH = Math.min(90, Math.max(36, Math.round(((theme.heroBannerHeight || HERO_BANNER_HEIGHT_DEFAULT) + 100) * 0.15)));
  const baseSize = lengthAmount(theme.fontSizeBase, "px", 16) * 0.75;
  const h1 = lengthAmount(theme.fontSizeH1, "rem", 2.5) * 7;
  const hl = (r) => (highlight === r ? "true" : "false");
  const headingFont = `"${theme.fontHeading}", serif`;
  const bodyFont = `"${theme.fontBody}", sans-serif`;

  const ai = resolveAiTokens(theme);
  // Outlines the preview pieces that use the Ask AI token currently hovered in the editor.
  const uses = (...keys) => ({ "data-ai-hl": aiToken && keys.includes(aiToken) ? "true" : "false" });
  const sparkle = (px) => (
    <svg width={px} height={px} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z" /></svg>
  );

  if (highlight === "askai") {
    return (
      <div>
        <p className="xp-help" style={{ marginBottom: 6 }} aria-live="polite">Editing: <strong>{REGION_LABELS.askai}</strong></p>
        <div className="xp-sitepreview" aria-label="Ask AI preview">
          <div className="xp-browserbar" aria-hidden="true"><i /><i /><i /><span style={{ marginLeft: 8, color: "#5b6470", fontSize: 11 }}>{(directoryName || "directory").toLowerCase().replace(/\s+/g, "-")}.com</span></div>
          <div className="xp-region" data-hl="true" style={{ display: "flex", background: theme.backgroundColor, color: theme.inkColor, fontFamily: bodyFont, fontSize: baseSize, minHeight: 330 }}>
            <div style={{ flex: 1, minWidth: 0, padding: 10, display: "grid", gap: 6, alignContent: "start" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
                <strong style={{ fontFamily: headingFont }}>3 of 7 entries</strong>
                <span {...uses("aiAccent", "aiOnAccent")} style={{ display: "inline-flex", alignItems: "center", gap: 3, background: ai.aiAccent, color: ai.aiOnAccent, borderRadius: 99, padding: "1px 7px", fontSize: baseSize * 0.85 }}>{sparkle(10)}Picked by Ask AI ×</span>
              </div>
              {["English Association", "NATE"].map((n) => (
                <div key={n} style={{ background: theme.surfaceColor, border: `1px solid ${theme.lineColor}`, borderRadius: 8, padding: 6 }}>
                  <div style={{ fontWeight: 600 }}>{n}</div>
                  <div {...uses("aiTint", "aiTintText")} style={{ marginTop: 3, background: ai.aiTint, color: ai.aiTintText, borderRadius: 6, padding: "2px 6px", fontSize: baseSize * 0.85 }}>{sparkle(9)} Supports teachers of English</div>
                </div>
              ))}
              <span {...uses("aiLauncherBg", "aiLauncherText")} style={{ justifySelf: "start", display: "inline-flex", alignItems: "center", gap: 4, background: ai.aiLauncherBg, color: ai.aiLauncherText, borderRadius: 99, padding: "3px 9px", fontWeight: 600 }}>{sparkle(11)} Ask AI</span>
            </div>
            <div style={{ width: "58%", maxWidth: 230, borderLeft: `1px solid ${theme.lineColor}`, display: "flex", flexDirection: "column", background: theme.surfaceColor }}>
              <div style={{ display: "flex", alignItems: "center", gap: 5, padding: 6, borderBottom: `1px solid ${theme.lineColor}` }}>
                <span {...uses("aiAccent", "aiOnAccent")} style={{ width: 18, height: 18, borderRadius: 5, background: ai.aiAccent, color: ai.aiOnAccent, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{sparkle(11)}</span>
                <strong>Ask AI</strong>
              </div>
              <div {...uses("aiTint", "aiTintText")} style={{ background: ai.aiTint, color: ai.aiTintText, padding: "3px 6px", fontSize: baseSize * 0.85 }}>Working from <strong>7 results</strong></div>
              <div {...uses("aiPanelBg")} style={{ flex: 1, background: ai.aiPanelBg, padding: 7, display: "grid", gap: 6, alignContent: "start" }}>
                <span {...uses("aiUserBubble", "aiUserBubbleText")} style={{ justifySelf: "end", background: ai.aiUserBubble, color: ai.aiUserBubbleText, borderRadius: "10px 10px 2px 10px", padding: "3px 8px" }}>english</span>
                <div style={{ display: "flex", gap: 5 }}>
                  <span {...uses("aiTint", "aiTintText")} style={{ width: 14, height: 14, flex: "none", borderRadius: 99, background: ai.aiTint, color: ai.aiTintText, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{sparkle(9)}</span>
                  <span><strong>Which is closest?</strong></span>
                </div>
                <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                  {["Teaching English", "Literature"].map((c) => (
                    <span key={c} {...uses("aiBorder", "aiTintText")} style={{ border: `1px solid ${ai.aiBorder}`, color: ai.aiTintText, borderRadius: 99, padding: "2px 7px", fontSize: baseSize * 0.85 }}>{c}</span>
                  ))}
                </div>
                <span {...uses("aiAccent", "aiOnAccent")} style={{ justifySelf: "start", background: ai.aiAccent, color: ai.aiOnAccent, borderRadius: 6, padding: "2px 8px", fontSize: baseSize * 0.85 }}>View entry</span>
              </div>
              <div style={{ display: "flex", gap: 4, padding: 6, borderTop: `1px solid ${theme.lineColor}` }}>
                <span {...uses("aiBorder")} style={{ flex: 1, border: `1px solid ${ai.aiBorder}`, borderRadius: 8, padding: "3px 6px", color: theme.mutedColor }}>Refine…</span>
                <span {...uses("aiAccent", "aiOnAccent")} style={{ background: ai.aiAccent, color: ai.aiOnAccent, borderRadius: 8, padding: "3px 8px" }}>Send</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {onEdit && <div className="b4-row b4-brand-row">
        <Select aria-label="Preview page" value={view} onChange={e => setPage(e.target.value)}
          options={[{ value: "home", label: "Homepage" }, { value: "entry", label: "Entry page" }, { value: "content", label: "Content page" }]} />
        <SegmentedControl label="Preview width" value={device} onChange={setDevice}
          options={[{ value: "desktop", label: "Desktop" }, { value: "mobile", label: "Mobile" }]} />
      </div>}
      <p className="xp-help" style={{ marginBottom: 6 }} aria-live="polite">
        {highlight ? <>Editing: <strong>{REGION_LABELS[highlight]}</strong></> : "Preview of your published site"}
      </p>
      <div className={mobile ? "xp-sitepreview xp-mobile" : "xp-sitepreview"} aria-label="Site preview">
        <style>{`.xp-region:hover .xp-pv-flink { color: ${theme.footerLinkHover || theme.footerLink} !important; }`}</style>
        <div className="xp-browserbar" aria-hidden="true"><i /><i /><i /><span style={{ marginLeft: 8, color: "#5b6470", fontSize: 11 }}>{(directoryName || "directory").toLowerCase().replace(/\s+/g, "-")}.com</span></div>
        <div style={{ background: theme.backgroundColor, position: "relative" }}>
          <div className="xp-region" data-hl={hl("hero")} style={{ position: "absolute", inset: "0 0 auto 0", height: hasBanner ? bannerH + 40 : 0, pointerEvents: "none", backgroundImage: hasBanner ? `linear-gradient(to bottom, transparent 20%, ${theme.backgroundColor} 92%), url(${JSON.stringify(theme.heroBannerUrl)})` : undefined, backgroundSize: "cover", backgroundPosition: "center top" }} />
          <div className="xp-region" data-hl={hl("header")} style={{ position: "relative", background: headerBg, color: theme.headerText, padding: "10px 14px", display: "flex", alignItems: "center", gap: 8 }}>
            {edit("header", "header")}
            {showLogo && (theme.logoUrl ? <img src={theme.logoUrl} alt="" style={{ height: logoH, width: "auto", objectFit: "contain" }} /> : <div style={{ width: logoH, height: logoH, borderRadius: 6, background: theme.primaryColor }} />)}
            {showName && <strong style={{ fontFamily: headingFont }}>{name}</strong>}
          </div>
          {highlight === "hero" && !hasBanner && (
            <div className="xp-region" data-hl="true" style={{ position: "relative", height: 40, display: "flex", alignItems: "center", justifyContent: "center", color: "#5b6470" }}>No banner yet</div>
          )}
          <div className="xp-region" data-hl={hl("body")} style={{ position: "relative", padding: 14, color: theme.inkColor, fontFamily: bodyFont, fontSize: baseSize, display: "grid", gap: 8 }}>
            {edit(view === "home" ? "listings" : "typography", view === "home" ? "listings" : "typography")}
            <div style={{ fontFamily: headingFont, fontSize: Math.min(26, h1), fontWeight: 700 }}>
              {view === "home" ? "Find an organisation" : view === "entry" ? PREVIEW_ENTRIES[0][0] : "About this directory"}
            </div>
            {view === "home" ? <>
            <div style={{ display: "flex", alignItems: "center", gap: 6, background: theme.surfaceColor, border: `1px solid ${theme.lineColor}`, borderRadius: 8, padding: "6px 10px" }}>
              <span aria-hidden="true" style={{ color: theme.accentColor, fontWeight: 700 }}>✦</span>
              <span style={{ color: theme.mutedColor }}>Search the directory…</span>
            </div>
            {theme.listingLayout === "cards" ? (
              <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "1fr 1fr", gap: 8 }}>
                {PREVIEW_ENTRIES.map(([n, place], i) => (
                  <div key={n} style={{ background: theme.surfaceColor, border: `1px solid ${theme.lineColor}`, borderRadius: 8, overflow: "hidden" }}>
                    {/* dynamic: the term colour (or primary) this card's stripe would use */}
                    <div style={{ height: 4, background: cardColours[i % (cardColours.length || 1)] || theme.primaryColor }} />
                    <div style={{ padding: 8 }}>
                      <div style={{ fontFamily: headingFont, fontWeight: 600 }}>{n}</div>
                      <div style={{ color: theme.mutedColor, fontSize: baseSize * 0.9 }}>{place}</div>
                      <div style={{ color: theme.primaryColor, fontSize: baseSize * 0.85, fontWeight: 700, marginTop: 4 }}>{(theme.cardCtaLabel || "").trim() || "View details"} →</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ background: theme.surfaceColor, border: `1px solid ${theme.lineColor}`, borderRadius: 8, overflow: "hidden" }}>
                {PREVIEW_ENTRIES.slice(0, 3).map(([n, place], i) => (
                  <div key={n} style={{ display: "flex", gap: 8, padding: 8, borderTop: i ? `1px solid ${theme.lineColor}` : 0 }}>
                    <div style={{ width: 28, flex: "none", borderRadius: 4, background: theme.surfaceAltColor }} />
                    <div>
                      <div style={{ fontWeight: 600 }}>{n}</div>
                      <div style={{ color: theme.mutedColor, fontSize: baseSize * 0.9 }}>{place}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            </> : (
              <div style={{ background: theme.surfaceColor, border: `1px solid ${theme.lineColor}`, borderRadius: 8, padding: 12 }}>
                <div style={{ color: theme.mutedColor }}>{view === "entry" ? "Cardiff · Education" : "Our community"}</div>
                <p>{view === "entry" ? "Training and support for medical educators across Wales." : "Explore local organisations, compare services and find the right team."}</p>
                <strong style={{ fontFamily: headingFont, fontSize: lengthAmount(theme.fontSizeH2, "rem", 2) * 7 }}>{view === "entry" ? "Contact details" : "How to join"}</strong>
                <p style={{ color: theme.primaryColor }}>{view === "entry" ? "Visit website" : "Send an enquiry"}</p>
              </div>
            )}
            <div><span style={{ display: "inline-block", background: theme.primaryColor, color: "#fff", borderRadius: 6, padding: "5px 10px", fontWeight: 600 }}>View all</span> <span style={{ color: theme.primaryColor }}>Browse</span></div>
          </div>
          <div className="xp-region" data-hl={hl("footer")} style={{ position: "relative", background: footerBg, color: theme.footerText, padding: "10px 14px", display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
            {edit("footer", "footer")}
            <span style={{ fontFamily: headingFont }}>{name}</span>
            <span className="xp-pv-flink" style={{ color: theme.footerLink }}>Browse all entries</span>
          </div>
        </div>
      </div>
    </div>
  );
}
