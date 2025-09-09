import { NextResponse } from 'next/server';
import { transporter } from '../../../lib/nodemailer';

// Lazy import puppeteer to avoid cold start overhead
let puppeteerInstance = null;
async function getPuppeteer() {
  if (puppeteerInstance) return puppeteerInstance;
  // Prefer puppeteer-core for serverless; fall back to puppeteer if needed
  try {
    // eslint-disable-next-line import/no-extraneous-dependencies
    const core = await import('puppeteer-core');
    puppeteerInstance = core;
  } catch {
    // eslint-disable-next-line import/no-extraneous-dependencies
    const full = await import('puppeteer');
    puppeteerInstance = full;
  }
  return puppeteerInstance;
}

export async function POST(request) {
  try {
    const { dealerEmail, dealerName, companyName, certificateHTML } = await request.json();

    if (!dealerEmail || !dealerName || !companyName || !certificateHTML) {
      return NextResponse.json({ success: false, message: 'Missing required fields' }, { status: 400 });
    }

    // Prepare a minimal HTML document around provided fragment
    const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      html, body { margin: 0; padding: 0; }
      body { background: #ffffff; font-family: Arial, sans-serif; }
      /* Ensure A4 sizing */
      .page { width: 210mm; min-height: 297mm; box-sizing: border-box; }
      img { max-width: 100%; }
    </style>
  </head>
  <body>
    ${certificateHTML}
  </body>
</html>`;

    const puppeteer = await getPuppeteer();

    // Launch options for various environments (local/Vercel/Render/etc.)
    const launchOptions = {
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--font-render-hinting=none',
        '--disable-gpu',
        '--disable-dev-shm-usage',
      ],
    };

    // If running on serverless with chromium path available
    if (process.env.CHROMIUM_PATH) {
      launchOptions.executablePath = process.env.CHROMIUM_PATH;
    }

    const browser = await puppeteer.launch(launchOptions);
    const page = await browser.newPage();

    await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 2 }); // A4 at 96dpi approx

    // Set content and wait for network to be idle for external images/fonts
    await page.setContent(html, { waitUntil: ['networkidle0', 'domcontentloaded'] });

    // Ensure images are loaded
    await page.evaluate(async () => {
      const selectors = Array.from(document.images).map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise((resolve) => {
          img.addEventListener('load', resolve);
          img.addEventListener('error', resolve);
        });
      });
      await Promise.all(selectors);
    });

    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: false,
      margin: { top: '10mm', right: '10mm', bottom: '10mm', left: '10mm' },
    });

    await browser.close();

    const currentDate = new Date().toLocaleDateString('en-GB').replace(/\//g, '-');
    const filename = `Dealership_Certificate_${companyName.replace(/[^a-zA-Z0-9]/g, '_')}_${currentDate}.pdf`;

    // Send email with attached PDF
    const info = await transporter.sendMail({
      from: process.env.EMAIL_USER || 'noreply@mahaveeragro.in',
      to: dealerEmail,
      subject: `Official Dealership Certificate - ${companyName} | Mahaveer Agro Engineers`,
      html: `
        <p>Dear <strong>${dealerName}</strong>,</p>
        <p>Please find attached your official <strong>Dealership Certificate</strong>.</p>
        <p>Regards,<br/>Mahaveer Agro Engineers</p>
      `,
      attachments: [
        {
          filename,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    });

    return NextResponse.json({ success: true, messageId: info?.messageId, filename });
  } catch (error) {
    console.error('Puppeteer PDF/email error:', error);
    return NextResponse.json({ success: false, message: 'Failed to generate/send PDF' }, { status: 500 });
  }
} 
