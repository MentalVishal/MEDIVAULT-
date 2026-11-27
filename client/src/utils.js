const pad = (n) => String(n).padStart(2, "0");

export const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export const fmtTime = (d) =>
  new Date(d).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
export const fmtDateTime = (d) => `${fmtDate(d)}, ${fmtTime(d)}`;
export const toInputDate = (d = new Date()) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
};
export const toInputDateTime = (d = new Date()) =>
  `${toInputDate(d)}T${pad(new Date(d).getHours())}:${pad(new Date(d).getMinutes())}`;
export const addDays = (n, from = new Date()) => {
  const d = new Date(from);
  d.setDate(d.getDate() + n);
  return d;
};
export const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
export const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};
export const fmtSize = (b = 0) =>
  b > 1048576
    ? `${(b / 1048576).toFixed(1)} MB`
    : `${Math.max(1, Math.round(b / 1024))} KB`;

const PALETTE = [
  ["#d7efe9", "#0b5d57"],
  ["#fde6dc", "#b4432a"],
  ["#e3e8fb", "#3b4bb0"],
  ["#fbefc9", "#8a5d05"],
  ["#f3e1f2", "#8a2f86"],
  ["#dcf0fa", "#0b6a93"],
];
export const colorFor = (name = "") => {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
};
