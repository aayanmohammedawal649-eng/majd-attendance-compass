import certificateCSS from "./certificate.css?raw";

export { certificateCSS };
export const defaultCertificateReason = "In recognition of outstanding commitment to learning, positive behaviour and respect for others, and a valued contribution to our school community.";
export type CertificateDetails = {
  fullName: string; schoolName: string; logoUrl: string; start: string; end: string;
  period: "week" | "month"; className?: string; reason?: string;
  photo?: string; x?: number; y?: number; size?: number; shape?: "circle" | "square";
};
const escape = (value: string) => value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
const bounded = (value: number | undefined, fallback: number, min: number, max: number) => Number.isFinite(value) ? Math.max(min, Math.min(max, value ?? fallback)) : fallback;
const displayDate = (iso: string) => iso.split("-").reverse().join("/");

export function certificateMarkup(details: CertificateDetails) {
  const nameSize = details.fullName.length > 55 ? 28 : details.fullName.length > 32 ? 36 : 49;
  const photo = details.photo ? `<img class="certificate-portrait" alt="Student portrait" src="${escape(details.photo)}" style="left:${bounded(details.x, 85, 5, 95)}%;top:${bounded(details.y, 28, 5, 95)}%;width:${bounded(details.size, 120, 72, 210) / 10}%;height:${bounded(details.size, 120, 72, 210) / 7.07}%;border-radius:${details.shape === "square" ? "4px" : "50%"}">` : "";
  return `<main class="certificate-sheet">
    <header class="certificate-brand"><img class="certificate-logo" src="${escape(details.logoUrl)}" alt="School logo"><span class="certificate-brand-rule"></span><div class="certificate-school">${escape(details.schoolName)}</div></header>
    <h1 class="certificate-title">Certificate<small>of Achievement</small></h1>
    <p class="certificate-award">Student of the ${details.period === "month" ? "Month" : "Week"}</p>
    <div class="certificate-divider"></div>
    <p class="certificate-intro">This certificate is proudly presented to</p>
    <div class="certificate-name" style="font-size:${nameSize}px">${escape(details.fullName)}</div>
    <p class="certificate-reason">${escape(details.reason ?? defaultCertificateReason)}</p>
    <p class="certificate-period">${displayDate(details.start)} – ${displayDate(details.end)}${details.className ? ` &nbsp; | &nbsp; ${escape(details.className)}` : ""}</p>
    <footer class="certificate-footer"><div class="certificate-signature">Class Teacher</div><div class="certificate-signature">Head of School</div></footer>
    ${photo}
  </main>`;
}

export function printCertificate(details: CertificateDetails) {
  const popup = window.open("", "_blank", "width=1100,height=800");
  if (!popup) { window.alert("Allow pop-ups to print the certificate."); return false; }
  const computed = getComputedStyle(document.documentElement);
  const tokens = ["paper", "ink", "secondary", "green", "gold", "rule"].map(token => `--certificate-${token}:${computed.getPropertyValue(`--certificate-${token}`)};`).join("");
  popup.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Certificate of Achievement — ${escape(details.fullName)}</title><style>:root{${tokens}}body{margin:0}${certificateCSS}</style></head><body>${certificateMarkup(details)}<script>Promise.all([...document.images].map(image => image.complete ? Promise.resolve() : new Promise(resolve => { image.onload = resolve; image.onerror = resolve; }))).then(() => setTimeout(() => { window.focus(); window.print(); }, 250));</script></body></html>`);
  popup.document.close();
  return true;
}