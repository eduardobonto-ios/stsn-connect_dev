import fs from "fs/promises";
import path from "path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { NAV_ITEMS } from "../src/config/navigation.config.ts";
import { ROLES } from "../src/config/roles.config.ts";
import { ROLE_PERMISSIONS } from "../src/config/permissions.config.ts";

const outputFile = path.resolve("./demo-stsn-report.pdf");

const THEME = {
  pageWidth: 612,
  pageHeight: 792,
  bg: rgb(0.09, 0.03, 0.0),
  accent: rgb(0.72, 0.42, 0.17),
  text: rgb(0.12, 0.05, 0.02),
  heading: rgb(0.32, 0.17, 0.08),
  soft: rgb(0.48, 0.32, 0.24),
  gray: rgb(0.43, 0.38, 0.34),
};

const EXTRA_ROLE_PAGES: Record<string, string[]> = {
  "super-admin": [
    "System Authority Dashboard",
    "User Role & Permission Review",
    "Audit & Access Reports",
    "System Configuration Review",
  ],
  "registrar": [
    "Enrollment Wizard Form",
    "Student Admission Form",
    "Assessment Fees Preview",
    "Registration Approval Modal",
  ],
  "accounting": [
    "Payment Entry Form",
    "Discount Approval Modal",
    "Ledger Adjustment Form",
    "Financial Statement Summary",
  ],
  "cashier": [
    "Payment Receipt Form",
    "Receipt Preview Modal",
    "Tender & Change Workflow",
  ],
  "teacher": [
    "Attendance Entry Form",
    "Grade Encoding Modal",
    "Assignment Editor Form",
    "Online Learning Content Page",
  ],
  "student": [
    "Enrollment Request Form",
    "Academic Profile Form",
    "Payment Review Page",
  ],
  "hr": [
    "Employee Onboarding Form",
    "Leave Request Form",
    "Time & Attendance Approval Modal",
  ],
  "guidance": [
    "Counseling Session Form",
    "Incident Report Form",
    "Guidance Report Preview",
  ],
  "nurse": [
    "Clinic Visit Form",
    "Health Record Entry Modal",
  ],
  "payroll": [
    "Payslip Generation Form",
    "Tax Calculation Review",
    "Salary Payout Approval Modal",
  ],
  "guardian": [
    "Parent Portal Access Page",
    "Conference Request Form",
  ],
};

function getRolePages(roleId: string) {
  const moduleIds = ROLE_PERMISSIONS[roleId as keyof typeof ROLE_PERMISSIONS] ?? [];
  const pages: { title: string; description: string }[] = [];

  moduleIds.forEach((moduleId) => {
    const navItem = NAV_ITEMS.find((item) => item.id === moduleId);
    if (!navItem) {
      pages.push({ title: moduleId, description: "Role-specific module or page." });
      return;
    }

    pages.push({ title: navItem.label, description: navItem.desc });

    if (navItem.children) {
      navItem.children.forEach((child) => {
        if (child.targetModule && !moduleIds.includes(child.targetModule)) {
          return;
        }
        const childLabel = child.label;
        pages.push({ title: childLabel, description: child.desc ?? "Module detail page." });
        if (child.children) {
          child.children.forEach((grandChild) => {
            pages.push({ title: grandChild.label, description: grandChild.desc ?? "Nested module page." });
          });
        }
      });
    }
  });

  const extras = EXTRA_ROLE_PAGES[roleId] ?? [];
  extras.forEach((title) => pages.push({ title, description: "Important workflow, form, or modal." }));

  return pages;
}

function sanitizeText(text: string) {
  return text
    .replace(/[−–—]/g, "-")
    .replace(/[•]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");
}

function wrapText(text: string, font: any, size: number, maxWidth: number) {
  const words = sanitizeText(text).split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    const width = font.widthOfTextAtSize(candidate, size);
    if (width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawTextBlock(page: any, font: any, text: string, size: number, x: number, y: number, maxWidth: number, lineHeight = 14) {
  const lines = wrapText(text, font, size, maxWidth);
  let currentY = y;
  lines.forEach((line) => {
    page.drawText(line, { x, y: currentY, size, font });
    currentY -= lineHeight;
  });
  return currentY;
}

function addCoverPage(doc: any, rolePages: { label: string; count: number }[]) {
  const page = doc.addPage([THEME.pageWidth, THEME.pageHeight]);
  page.drawRectangle({ x: 0, y: 0, width: THEME.pageWidth, height: THEME.pageHeight, color: THEME.bg });

  const font = doc.embedStandardFont(StandardFonts.HelveticaBold);
  const textFont = doc.embedStandardFont(StandardFonts.Helvetica);

  page.drawText("STSN Enterprise Demo", {
    x: 60,
    y: 680,
    size: 42,
    font,
    color: rgb(0.96, 0.87, 0.80),
  });
  page.drawText("Academic Operations - Billing - Reporting - Workflow", {
    x: 60,
    y: 620,
    size: 12,
    font: textFont,
    color: rgb(0.94, 0.82, 0.72),
  });

  page.drawRectangle({ x: 58, y: 572, width: 210, height: 4, color: THEME.accent });
  page.drawRectangle({ x: 58, y: 562, width: 210, height: 4, color: rgb(0.93, 0.80, 0.65) });

  page.drawText("Full role-based demo with page-level designs, workflow summaries, and screenshot placeholders.", {
    x: 60,
    y: 530,
    size: 11,
    font: textFont,
    color: rgb(0.87, 0.81, 0.75),
  });

  page.drawText("Generated from STSN app navigation and role configuration.", {
    x: 60,
    y: 510,
    size: 11,
    font: textFont,
    color: rgb(0.76, 0.68, 0.60),
  });

  let y = 450;
  const sectionTitleFont = doc.embedStandardFont(StandardFonts.HelveticaBold);
  page.drawText("Role Sections Included", {
    x: 60,
    y,
    size: 16,
    font: sectionTitleFont,
    color: rgb(0.93, 0.84, 0.72),
  });
  y -= 28;
  rolePages.forEach((entry) => {
    page.drawText(`${entry.label}: ${entry.count} pages`, {
      x: 60,
      y,
      size: 10,
      font: textFont,
      color: rgb(0.82, 0.72, 0.62),
    });
    y -= 16;
  });

  page.drawText(`Generated: ${new Date().toLocaleString()}` , { x: 60, y: 90, size: 10, font: textFont, color: rgb(0.78,0.68,0.58) });
}

function addRoleOverviewPage(doc: any, role: any, pages: { title: string; description: string }[]) {
  const page = doc.addPage([THEME.pageWidth, THEME.pageHeight]);
  const headingFont = doc.embedStandardFont(StandardFonts.HelveticaBold);
  const textFont = doc.embedStandardFont(StandardFonts.Helvetica);

  page.drawRectangle({ x: 0, y: 0, width: THEME.pageWidth, height: THEME.pageHeight, color: rgb(0.98, 0.96, 0.93) });
  page.drawRectangle({ x: 60, y: 718, width: 492, height: 50, color: THEME.accent });

  page.drawText(`${role.label} Overview`, {
    x: 70,
    y: 738,
    size: 28,
    font: headingFont,
    color: rgb(0.12, 0.03, 0.0),
  });

  page.drawText(sanitizeText(role.description), {
    x: 70,
    y: 700,
    size: 11,
    font: textFont,
    color: THEME.text,
  });

  let y = 660;
  page.drawText("Purpose", { x: 70, y, size: 14, font: headingFont, color: THEME.heading });
  y -= 20;
  y = drawTextBlock(page, textFont, `The ${role.label} section introduces role-specific workflows, tab navigation, and key reports for the STSN enterprise application. It includes design-ready pages for dashboards, forms, reports, and modal workflows.`, 11, 70, y, 470, 16);

  y -= 14;
  page.drawText("Features", { x: 70, y, size: 14, font: headingFont, color: THEME.heading });
  y -= 20;
  const features = [
    `Role-specific module access and navigation`,
    `Screen-level mockups for every page and tab`,
    `Workflow summary with form and modal highlights`,
    `Report and dashboard section mapping`,
  ];
  features.forEach((feature) => {
    page.drawText(`- ${feature}`, { x: 80, y, size: 11, font: textFont, color: THEME.text });
    y -= 16;
  });

  y -= 10;
  page.drawText("Workflow", { x: 70, y, size: 14, font: headingFont, color: THEME.heading });
  y -= 20;
  const workflow = [
    `Open the STSN dashboard or module menu for ${role.label}.`,
    `Review the available tabs, forms, reports, and modals.`,
    `Capture work items as full-page demo pages with modern STSN styling.`,
    `Export or review the demo PDF for stakeholder presentation.`,
  ];
  workflow.forEach((item) => {
    page.drawText(sanitizeText(`- ${item}`), { x: 80, y, size: 11, font: textFont, color: THEME.text });
    y -= 16;
  });

  page.drawText(`Pages included: ${pages.length}`, { x: 70, y: 80, size: 10, font: textFont, color: THEME.gray });
}

function addModuleDetailPage(doc: any, role: any, pageInfo: { title: string; description: string }, index: number) {
  const page = doc.addPage([THEME.pageWidth, THEME.pageHeight]);
  const headingFont = doc.embedStandardFont(StandardFonts.HelveticaBold);
  const textFont = doc.embedStandardFont(StandardFonts.Helvetica);

  page.drawRectangle({ x: 0, y: 0, width: THEME.pageWidth, height: THEME.pageHeight, color: rgb(0.99, 0.98, 0.96) });
  page.drawRectangle({ x: 60, y: 664, width: 492, height: 100, color: rgb(0.99,0.95,0.90) });

  page.drawText(`${role.label} - ${pageInfo.title}`, {
    x: 70,
    y: 740,
    size: 24,
    font: headingFont,
    color: THEME.heading,
  });
  page.drawText(sanitizeText(pageInfo.description), {
    x: 70,
    y: 718,
    size: 11,
    font: textFont,
    color: THEME.text,
  });

  const pageNumber = `Page ${index + 1}`;
  page.drawText(pageNumber, { x: 504, y: 742, size: 10, font: textFont, color: THEME.soft });

  const placeholderX = 70;
  const placeholderY = 370;
  const placeholderWidth = 472;
  const placeholderHeight = 260;

  page.drawRectangle({ x: placeholderX, y: placeholderY, width: placeholderWidth, height: placeholderHeight, color: rgb(0.94, 0.90, 0.85) });
  page.drawRectangle({ x: placeholderX, y: placeholderY, width: placeholderWidth, height: placeholderHeight, borderColor: THEME.accent, borderWidth: 1 });
  page.drawText("Screenshot placeholder", { x: placeholderX + 18, y: placeholderY + placeholderHeight - 36, size: 18, font: headingFont, color: THEME.accent });
    page.drawText(sanitizeText(`Simulated full-page demo for ${pageInfo.title}.`), { x: placeholderX + 18, y: placeholderY + placeholderHeight - 58, size: 10, font: textFont, color: THEME.gray });
  const detailLines = [
    `Purpose: Illustrate ${pageInfo.title} for ${role.label}.`,
    `Feature 1: Clear navigation and role-specific actions.`,
    `Feature 2: Full-width page preview for stakeholder review.`,
    `Workflow: Access via the ${role.label.toLowerCase()} module or sidebar.`,
  ];

  let y = placeholderY - 40;
  detailLines.forEach((line) => {
    page.drawText(sanitizeText(line), { x: 70, y, size: 11, font: textFont, color: THEME.text });
    y -= 16;
  });

  page.drawText("Full-page screenshot area", { x: 70, y: 120, size: 10, font: textFont, color: THEME.gray });
  page.drawText("Use this page as a mock screenshot for the STSN interface.", { x: 70, y: 104, size: 9, font: textFont, color: THEME.gray });
}

async function main() {
  const pdfDoc = await PDFDocument.create();

  const roleSummaries = ROLES.map((role) => ({
    label: role.label,
    pages: getRolePages(role.id),
  }));

  addCoverPage(pdfDoc, roleSummaries.map((item) => ({ label: item.label, count: item.pages.length + 1 })));

  roleSummaries.forEach((summary) => {
    addRoleOverviewPage(pdfDoc, summary.label ? { label: summary.label, description: ROLES.find((role) => role.label === summary.label)?.description ?? "" } : { label: summary.label, description: "" }, summary.pages);
    summary.pages.forEach((pageInfo, index) => {
      addModuleDetailPage(pdfDoc, { label: summary.label }, pageInfo, index);
    });
  });

  const bytes = await pdfDoc.save();
  await fs.writeFile(outputFile, bytes);
  console.log(`Demo PDF generated: ${outputFile}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
