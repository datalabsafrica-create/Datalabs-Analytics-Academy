import React, { useState } from 'react';
import { Download, FileSpreadsheet, FileText, FileCode, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  MESSY_ECOMMERCE_CSV,
  SAAS_FINANCIAL_MODEL_CSV,
  SQL_RELATIONAL_CUSTOMER_JOURNEY_CSV,
  POWERBI_STAR_SCHEMA_FACT_CSV,
  CONSULTING_DISCOVERY_AUDIT_CSV,
  EXCEL_CHEAT_SHEET_MD,
  SQL_CHEAT_SHEET_MD,
  DAX_CHEAT_SHEET_MD,
  VALUE_PROPOSAL_TEMPLATE_MD,
} from '../lib/resourcesData';

export function Resources() {
  const { courses } = useApp();
  const [downloadedItem, setDownloadedItem] = useState<string | null>(null);

  const downloadFile = (fileName: string, content: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDownloadedItem(fileName);
    setTimeout(() => setDownloadedItem((prev) => (prev === fileName ? null : prev)), 2500);
  };

  const buildPhaseLectureCompendium = (courseId: string, fallbackTitle: string): string => {
    const course = courses.find((c) => c.id === courseId);
    if (!course) return `# ${fallbackTitle}\n\nNo modules found.`;

    const sections = course.modules
      .map((m, idx) => {
        const quizSummary = m.quiz.questions
          .map(
            (q, qIdx) =>
              `${qIdx + 1}. ${q.text}\n   - Answer: ${q.options[q.correctIndex]}`
          )
          .join('\n');
        return `---\n\n## Module ${idx + 1}: ${m.title}\n\n${m.content.trim()}\n\n### Knowledge Check Review\n${quizSummary}`;
      })
      .join('\n\n');

    return `# ${course.title}\n${course.description}\n\n${sections}\n`;
  };

  const resourceGroups = [
    {
      title: 'Datasets & Lab Files (.csv)',
      icon: <FileSpreadsheet className="w-5 h-5 text-green-600" />,
      color: 'bg-green-50',
      items: [
        {
          name: 'Phase 1: Messy eCommerce Operations.csv',
          file: 'Phase_1_Messy_eCommerce_Dataset.csv',
          action: () => downloadFile('Phase_1_Messy_eCommerce_Dataset.csv', MESSY_ECOMMERCE_CSV, 'text/csv'),
        },
        {
          name: 'Phase 1: 12-Month SaaS Financial Model.csv',
          file: 'Phase_1_SaaS_Financial_Model.csv',
          action: () => downloadFile('Phase_1_SaaS_Financial_Model.csv', SAAS_FINANCIAL_MODEL_CSV, 'text/csv'),
        },
        {
          name: 'Phase 2: Customer Journey & Orders.csv',
          file: 'Phase_2_Customer_Journey_Orders.csv',
          action: () =>
            downloadFile('Phase_2_Customer_Journey_Orders.csv', SQL_RELATIONAL_CUSTOMER_JOURNEY_CSV, 'text/csv'),
        },
        {
          name: 'Phase 3: Power BI Star Schema FactSales.csv',
          file: 'Phase_3_PowerBI_Star_Schema_FactSales.csv',
          action: () =>
            downloadFile('Phase_3_PowerBI_Star_Schema_FactSales.csv', POWERBI_STAR_SCHEMA_FACT_CSV, 'text/csv'),
        },
        {
          name: 'Phase 4: Client Discovery & ROI Audit.csv',
          file: 'Phase_4_Client_Discovery_ROI_Audit.csv',
          action: () =>
            downloadFile('Phase_4_Client_Discovery_ROI_Audit.csv', CONSULTING_DISCOVERY_AUDIT_CSV, 'text/csv'),
        },
      ],
    },
    {
      title: 'Cheat Sheets & Playbooks (.md)',
      icon: <FileCode className="w-5 h-5 text-purple-600" />,
      color: 'bg-purple-50',
      items: [
        {
          name: 'Excel Formulas & Cleanup Cheat Sheet.md',
          file: 'Excel_Formulas_Cheat_Sheet.md',
          action: () => downloadFile('Excel_Formulas_Cheat_Sheet.md', EXCEL_CHEAT_SHEET_MD, 'text/markdown'),
        },
        {
          name: 'SQL JOINs & Window Functions Guide.md',
          file: 'SQL_Joins_and_Window_Functions_Guide.md',
          action: () => downloadFile('SQL_Joins_and_Window_Functions_Guide.md', SQL_CHEAT_SHEET_MD, 'text/markdown'),
        },
        {
          name: 'DAX Modeling & Time Intelligence.md',
          file: 'DAX_Time_Intelligence_Patterns.md',
          action: () => downloadFile('DAX_Time_Intelligence_Patterns.md', DAX_CHEAT_SHEET_MD, 'text/markdown'),
        },
        {
          name: 'High-Ticket Value Proposal & SOW.md',
          file: 'High_Ticket_Value_Proposal_Template.md',
          action: () =>
            downloadFile('High_Ticket_Value_Proposal_Template.md', VALUE_PROPOSAL_TEMPLATE_MD, 'text/markdown'),
        },
      ],
    },
    {
      title: 'Complete Phase Compendiums (.md)',
      icon: <FileText className="w-5 h-5 text-blue-600" />,
      color: 'bg-blue-50',
      items: [
        {
          name: 'Phase 1: Foundations & Excel Pro Notes.md',
          file: 'Phase_1_Complete_Notes.md',
          action: () =>
            downloadFile(
              'Phase_1_Complete_Notes.md',
              buildPhaseLectureCompendium('c_phase1', 'Phase 1: Foundations'),
              'text/markdown'
            ),
        },
        {
          name: 'Phase 2: SQL Extraction Complete Notes.md',
          file: 'Phase_2_Complete_Notes.md',
          action: () =>
            downloadFile(
              'Phase_2_Complete_Notes.md',
              buildPhaseLectureCompendium('c_phase2', 'Phase 2: SQL Mastery'),
              'text/markdown'
            ),
        },
        {
          name: 'Phase 3: Power BI Storytelling Notes.md',
          file: 'Phase_3_Complete_Notes.md',
          action: () =>
            downloadFile(
              'Phase_3_Complete_Notes.md',
              buildPhaseLectureCompendium('c_phase3', 'Phase 3: Power BI Storytelling'),
              'text/markdown'
            ),
        },
        {
          name: 'Phase 4: Monetization & Career Launch.md',
          file: 'Phase_4_Complete_Notes.md',
          action: () =>
            downloadFile(
              'Phase_4_Complete_Notes.md',
              buildPhaseLectureCompendium('c_phase4', 'Phase 4: Monetization & Career Launch'),
              'text/markdown'
            ),
        },
      ],
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 w-full">
      <div className="mb-10">
        <h1 className="text-3xl font-bold text-slate-900 mb-3">Resource Center</h1>
        <p className="text-slate-600 max-w-2xl text-base leading-relaxed">
          Download authentic practice datasets, formula and query playbooks, proposal templates, and
          offline lecture compendiums for every phase of the accelerator.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {resourceGroups.map((group, gIdx) => (
          <div
            key={gIdx}
            className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col"
          >
            <div className="p-6 border-b border-slate-200 bg-slate-50 flex items-center gap-3.5">
              <div className={`p-2.5 ${group.color} rounded-xl`}>{group.icon}</div>
              <h2 className="text-lg font-bold text-slate-900">{group.title}</h2>
            </div>
            <div className="p-4 flex-1">
              <ul className="space-y-1.5">
                {group.items.map((item, iIdx) => {
                  const isDownloaded = downloadedItem === item.file;
                  return (
                    <li key={iIdx}>
                      <button
                        type="button"
                        onClick={item.action}
                        className="w-full text-left flex items-center justify-between gap-3 p-3.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-colors group"
                      >
                        <span className="text-sm font-medium text-slate-700 group-hover:text-blue-700 transition-colors">
                          {item.name}
                        </span>
                        <div
                          className={`p-2 rounded-lg shrink-0 transition-colors ${
                            isDownloaded
                              ? 'bg-green-100 text-green-700'
                              : 'bg-slate-100 text-slate-500 group-hover:bg-blue-100 group-hover:text-blue-600'
                          }`}
                        >
                          {isDownloaded ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
