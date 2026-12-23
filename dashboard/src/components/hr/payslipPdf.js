// Draws the salary slip on one A4 page and downloads it, without the browser's print window.
import { jsPDF } from "jspdf";
import { money } from "./shared";

const GREEN = [32, 174, 100];
const INK = [31, 42, 55];
const MUTED = [107, 119, 133];
const LINE = [230, 234, 239];
const SITE = "hr360.vercel.app";

// the logo file has empty space around it; cut that off so it prints at a good size
const trimmedLogo = () =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const { data } = ctx.getImageData(0, 0, img.width, img.height);
      let left = img.width, top = img.height, right = 0, bottom = 0;
      for (let y = 0; y < img.height; y++) {
        for (let x = 0; x < img.width; x++) {
          const i = (y * img.width + x) * 4;
          const blank = data[i + 3] < 20 || (data[i] > 245 && data[i + 1] > 245 && data[i + 2] > 245);
          if (blank) continue;
          left = Math.min(left, x);
          right = Math.max(right, x);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y);
        }
      }
      const out = document.createElement("canvas");
      out.width = right - left + 1;
      out.height = bottom - top + 1;
      out.getContext("2d").drawImage(img, left, top, out.width, out.height, 0, 0, out.width, out.height);
      resolve({ data: out.toDataURL("image/png"), ratio: out.width / out.height });
    };
    img.onerror = reject;
    img.src = "/images/logo.png";
  });

export const downloadPayslip = async (slip, { month, earnings, deductions, totalEarnings, totalDeductions, status }) => {
  const logo = await trimmedLogo();
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const LEFT = 18;
  const RIGHT = 192;

  const text = (value, x, y, { size = 10, color = INK, bold = false, align = "left" } = {}) => {
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(size);
    pdf.setTextColor(...color);
    pdf.text(String(value), x, y, { align });
  };
  const line = (y, x1 = LEFT, x2 = RIGHT, color = LINE, width = 0.3) => {
    pdf.setDrawColor(...color);
    pdf.setLineWidth(width);
    pdf.line(x1, y, x2, y);
  };
  const box = (y, height, fill) => {
    pdf.setFillColor(...fill);
    pdf.roundedRect(LEFT, y, RIGHT - LEFT, height, 3, 3, "F");
  };

  // header
  pdf.setFillColor(...GREEN);
  pdf.rect(0, 0, 210, 5, "F");
  const logoWidth = Math.min(64, 24 * logo.ratio);
  pdf.addImage(logo.data, "PNG", LEFT, 15, logoWidth, logoWidth / logo.ratio);
  text("SALARY SLIP", RIGHT, 22, { size: 20, bold: true, align: "right" });
  text(month, RIGHT, 29, { size: 12, color: GREEN, bold: true, align: "right" });
  const now = new Date();
  text(
    `Issued on ${now.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}, ${now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`,
    RIGHT, 35, { size: 9, color: MUTED, align: "right" }
  );
  line(45);

  // employee
  box(52, 34, [246, 248, 250]);
  [
    ["EMPLOYEE", slip.name, 24, 61],
    ["DESIGNATION", slip.designation || "-", 110, 61],
    ["DEPARTMENT", slip.dept || "-", 24, 75],
    ["MONTHLY SALARY", money(slip.salary), 110, 75],
  ].forEach(([label, value, x, y]) => {
    text(label, x, y, { size: 8, color: MUTED });
    text(value, x, y + 6, { size: 12, bold: true });
  });

  // earnings and deductions side by side
  const column = (title, rows, total, x, width, totalLabel) => {
    let y = 101;
    text(title, x, y, { size: 12, bold: true });
    line(y + 3, x, x + width, GREEN, 0.8);
    y += 12;
    rows.forEach(([label, value]) => {
      text(label, x, y, { size: 10 });
      text(money(value), x + width, y, { size: 10, align: "right" });
      line(y + 4, x, x + width);
      y += 11;
    });
    text(totalLabel, x, 147, { size: 11, bold: true });
    text(money(total), x + width, 147, { size: 11, bold: true, align: "right" });
  };
  column("Earnings", earnings, totalEarnings, LEFT, 82, "Total earnings");
  column("Deductions", deductions, totalDeductions, 110, 82, "Total deductions");

  // net pay
  box(158, 26, [230, 246, 237]);
  text("NET PAY", 24, 167, { size: 9, color: MUTED });
  text(money(slip.net), 24, 178, { size: 22, color: [23, 138, 79], bold: true });
  text(status, RIGHT - 6, 173, { size: 11, bold: true, align: "right" });
  text("This is a computer-generated slip and does not need a signature.", 105, 196, { size: 9, color: MUTED, align: "center" });

  // footer
  line(276, LEFT, RIGHT, GREEN, 0.8);
  text("HR 360°  |  Your one stop HR solution", LEFT, 283, { size: 9, color: MUTED });
  pdf.setTextColor(...GREEN);
  pdf.textWithLink(SITE, 105, 283, { url: `https://${SITE}`, align: "center" });
  text("Page 1 of 1", RIGHT, 283, { size: 9, color: MUTED, align: "right" });

  pdf.save(`Salary-slip_${String(slip.name).trim().replace(/[^\w]+/g, "-")}_${slip.month}.pdf`);
};
