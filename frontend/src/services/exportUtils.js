function renderListSection(title, items) {
  if (!items || items.length === 0) return "";
  return `## ${title}\n${items.map((item) => `- ${item}`).join("\n")}\n\n`;
}

export function briefToMarkdown(result) {
  const { project_name, project_brief, clarification_questions } = result;
  let md = `# ${project_name} — Project Brief\n\n`;

  if (project_brief.project_overview) {
    md += `## Project Overview\n${project_brief.project_overview}\n\n`;
  }

  md += renderListSection("Objectives", project_brief.objectives);
  md += renderListSection("Functional Requirements", project_brief.functional_requirements);
  md += renderListSection("Deliverables", project_brief.deliverables);
  md += renderListSection("Technical Constraints & Integrations", project_brief.technical_constraints);
  md += renderListSection("Timeline & Budget", project_brief.deadline_and_budget);
  md += renderListSection("Unresolved / Ambiguous Items", project_brief.unresolved_requirements);
  md += renderListSection("To Be Confirmed (Missing Information)", project_brief.to_be_confirmed);

  if (clarification_questions && clarification_questions.length > 0) {
    md += `## Clarification Questions\n`;
    clarification_questions.forEach((q, idx) => {
      md += `${idx + 1}. **[${q.priority.toUpperCase()}]** ${q.question} *(re: ${q.related_requirement})*\n`;
    });
    md += "\n";
  }

  return md.trim() + "\n";
}

export function questionsToEmail(projectName, questions, selectedIndices) {
  const chosen = questions.filter((_, idx) => selectedIndices.has(idx));
  if (chosen.length === 0) return "";

  const lines = [
    `Subject: Quick clarifications for ${projectName}`,
    "",
    "Hi,",
    "",
    `Thanks for sharing the details for ${projectName}. Before I finalize the scope, timeline, and estimate, could you help clarify a few quick points?`,
    "",
    ...chosen.map((q, idx) => `${idx + 1}. ${q.question}`),
    "",
    "Once we align on these, I can lock in the final project plan and next steps.",
    "",
    "Best regards,",
  ];

  return lines.join("\n");
}

export function downloadFile(filename, content, mimeType = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
