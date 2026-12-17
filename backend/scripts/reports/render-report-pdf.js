const path = require("path");
const fs = require("fs");
const { pathToFileURL } = require("url");
const puppeteer = require("puppeteer-core");

const reportDirectory = path.resolve(__dirname, "../../../reports");
const defaultHtmlPath =
  process.env.REPORT_HTML_PATH ||
  path.join(reportDirectory, "college_project_report.html");
const defaultPdfPath =
  process.env.REPORT_PDF_PATH ||
  path.join(reportDirectory, "Event_Planning_System_College_Project_Report.pdf");

function findBrowserExecutable() {
  const configuredPath = process.env.PUPPETEER_EXECUTABLE_PATH;
  const candidates = configuredPath
    ? [configuredPath]
    : process.platform === "win32"
      ? [
          path.join(
            process.env["PROGRAMFILES(X86)"] || "C:\\Program Files (x86)",
            "Microsoft",
            "Edge",
            "Application",
            "msedge.exe"
          ),
          path.join(
            process.env.ProgramFiles || "C:\\Program Files",
            "Microsoft",
            "Edge",
            "Application",
            "msedge.exe"
          ),
        ]
      : [];
  const browserPath = candidates.find((candidate) => fs.existsSync(candidate));

  if (!browserPath) {
    throw new Error(
      "A Chromium-based browser was not found. Set PUPPETEER_EXECUTABLE_PATH to its executable."
    );
  }

  return browserPath;
}

async function renderPdf({
  htmlPath = defaultHtmlPath,
  outputPath = defaultPdfPath,
} = {}) {
  const resolvedHtmlPath = path.resolve(htmlPath);
  const resolvedOutputPath = path.resolve(outputPath);

  if (!fs.existsSync(resolvedHtmlPath)) {
    throw new Error(`Report HTML file not found: ${resolvedHtmlPath}`);
  }

  fs.mkdirSync(path.dirname(resolvedOutputPath), { recursive: true });

  const browser = await puppeteer.launch({
    executablePath: findBrowserExecutable(),
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu"],
  });

  try {
    const page = await browser.newPage();
    console.log("Loading report:", resolvedHtmlPath);
    await page.goto(pathToFileURL(resolvedHtmlPath).href, {
      waitUntil: "networkidle0",
      timeout: 60000,
    });

    await page.pdf({
      path: resolvedOutputPath,
      format: "A4",
      printBackground: true,
      margin: {
        top: "15mm",
        bottom: "15mm",
        left: "15mm",
        right: "15mm",
      },
      displayHeaderFooter: true,
      headerTemplate: "<div></div>",
      footerTemplate: `
        <div style="width: 100%; font-size: 9pt; font-family: 'Times New Roman', serif; color: #555; display: flex; justify-content: space-between; padding: 0 15mm;">
          <span>EventHub — College Event Management Platform</span>
          <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
        </div>
      `,
    });
  } finally {
    await browser.close();
  }

  const stats = fs.statSync(resolvedOutputPath);
  const pageCount =
    fs.readFileSync(resolvedOutputPath).toString("latin1").match(/\/Type\s*\/Page[^s]/g)
      ?.length ?? "unknown";
  console.log(`PDF written to ${resolvedOutputPath}`);
  console.log(`File size: ${(stats.size / 1024).toFixed(2)} KB`);
  console.log(`Page count: ${pageCount}`);
  return resolvedOutputPath;
}

if (require.main === module) {
  renderPdf().catch((err) => {
    console.error("PDF generation failed:", err);
    process.exitCode = 1;
  });
}

module.exports = { renderPdf };
