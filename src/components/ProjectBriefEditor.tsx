import type { ProjectBrief } from "../types.ts";

interface ProjectBriefEditorProps {
  brief: ProjectBrief;
  isEditing: boolean;
  onChange: (brief: ProjectBrief) => void;
}

const sections: { key: keyof ProjectBrief; title: string; rows: number }[] = [
  { key: "overview", title: "Project overview", rows: 3 },
  { key: "confirmed", title: "Confirmed requirements", rows: 5 },
  { key: "unclear", title: "Unclear requirements", rows: 4 },
  { key: "missing", title: "Missing information", rows: 4 },
  { key: "responsibilities", title: "Client responsibilities", rows: 3 },
  { key: "questions", title: "Questions to ask", rows: 5 },
  { key: "definitionOfDone", title: "Definition of done", rows: 3 },
];

export default function ProjectBriefEditor({ brief, isEditing, onChange }: ProjectBriefEditorProps) {
  return (
    <div className="brief-document">
      <div className="brief-document-top">
        <div>
          <span className="section-label">BRIEFREADY · WORKING DRAFT</span>
          <h3>Project brief</h3>
          <p>Review and confirm every detail with your client.</p>
        </div>
        <span className="brief-document-icon no-print"><span>BR</span></span>
      </div>
      <div className="brief-fields">
        {sections.map((section) => (
          <label className="brief-field" key={section.key}>
            <span>{section.title}</span>
            <textarea
              rows={section.rows}
              value={brief[section.key]}
              readOnly={!isEditing}
              aria-label={section.title}
              onChange={(event) => onChange({ ...brief, [section.key]: event.target.value })}
            />
          </label>
        ))}
      </div>
      <p className="brief-disclaimer">This is an AI-assisted draft, not a client-approved scope. Review before sharing.</p>
    </div>
  );
}
