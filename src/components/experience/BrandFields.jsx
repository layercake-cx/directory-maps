import React from "react";
import { Button, ColourField, Field, Section, Select, NameDialog } from "../ui/index.js";
import { colours, fonts } from "../../lib/directoryBrand.js";
import { FONT_CATALOG } from "../../lib/directoryFontCatalog.generated.js";
import { isAiHex } from "../../lib/askAiTheme.js";

export const fontOptions = Object.keys(FONT_CATALOG).map(value => ({ value, label: value }));

export function Palette({ brand, update }) {
  const { palette, links } = brand;
  const [editing, setEditing] = React.useState(null);
  const edit = (id, patch) => update({ palette: palette.map(c => c.id === id ? { ...c, ...patch } : c) });
  return (
    <Section title="Colour palette" description="Name your colours here. Choose them in Site styles or Page areas to keep those settings in sync.">
      {editing && <NameDialog title="Rename colour" label="Colour name" initial={editing.name} onCancel={() => setEditing(null)}
        onSubmit={name => { edit(editing.id, { name }); setEditing(null); }} />}
      {palette.map(({ id, name, value }) => {
        const uses = Object.keys(links).filter(key => links[key] === id);
        return (
          <div key={id} className="b4-row b4-brand-row">
            <div className="b4-grow">
              <ColourField label={name || "Unnamed colour"} value={value} onChange={v => edit(id, { value: v })}
                hint={!isAiHex(value) ? "Enter a six-digit hex colour." : uses.length ? uses.map(k => colours[k] || k.replace(/([A-Z])/g, " $1").toLowerCase().replace(/^ai /, "Ask AI · ")).join(", ") : "No linked styles yet"} />
            </div>
            <Button size="sm" variant="ghost" aria-label={`Rename ${name}`} onClick={() => setEditing({ id, name })}>Rename</Button>
            {!Object.hasOwn(colours, id) && <Button size="sm" disabled={!!uses.length} onClick={() => update({ palette: palette.filter(c => c.id !== id) })}>Remove</Button>}
          </div>
        );
      })}
      <div className="b4-row b4-brand-row">
        <Button onClick={() => update({ palette: [...palette, { id: crypto.randomUUID(), name: `Colour ${palette.length + 1}`, value: "#345678" }] })}>Add colour</Button>
      </div>
    </Section>
  );
}

export function Source({ brand, field, label, change, children, automatic }) {
  const isFont = Object.hasOwn(fonts, field);
  const choices = isFont ? Object.entries(fonts).map(([value, name]) => ({ value, label: `${name} · ${brand.fonts[value]}` }))
    : brand.palette.map(c => ({ value: c.id, label: `${c.name} · ${c.value}` }));
  const source = brand.links[field] || (automatic ? "default" : "custom");
  const region = /^(header|footer)/.test(field);
  return (
    <div className="b4-stack b4-stack--tight">
      <div className="b4-row b4-brand-row">
        <Select aria-label={`${label} source`} value={source} onChange={e => change(field, e.target.value)}
          options={[{ value: "custom", label: "Custom" }, ...(region || field.startsWith("ai") ? [{ value: "default", label: region ? "Site default" : "Automatic" }] : []), ...choices]} />
        <Button size="sm" variant="ghost" onClick={() => change(field, "default")}>Reset to default</Button>
      </div>
      {children}
    </div>
  );
}

export function BrandFonts({ brand, update }) {
  return (
    <Section title="Fonts" description="Choose the brand fonts available in Site styles → Typography.">
      <div className="b4-font-grid">
        {Object.entries(fonts).map(([key, label]) => (
          <div key={key} className="b4-stack">
            <Field label={label}>
              <Select options={fontOptions} value={brand.fonts[key]} onChange={e => update({ fonts: { ...brand.fonts, [key]: e.target.value } })} />
            </Field>
            {/* dynamic: sample the selected brand font */}
            <span className="b4-font-sample" style={{ fontFamily: brand.fonts[key] }}>The quick brown fox</span>
            <span className="field-hint">{Object.keys(fonts).filter(k => brand.links[k] === key).map(k => fonts[k]).join(", ") || "No linked styles yet"}</span>
          </div>
        ))}
      </div>
    </Section>
  );
}
