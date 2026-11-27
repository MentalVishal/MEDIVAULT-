require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const connectDB = require("./config/db");
const { notFound, errorHandler } = require("./middleware/error");

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin: (process.env.CLIENT_URL || "http://localhost:5173").split(","),
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));

app.get("/api/health", (req, res) =>
  res.json({ status: "ok", app: "MediVault" }),
);
app.use(
  "/api/auth",
  rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }),
  require("./routes/auth"),
);
app.use(
  "/api/contact",
  rateLimit({ windowMs: 60 * 60 * 1000, max: 10 }),
  require("./routes/contact"),
);
app.use("/api/dashboard", require("./routes/dashboard"));
app.use("/api/family", require("./routes/family"));
app.use("/api/records", require("./routes/records"));
app.use("/api/medicines", require("./routes/medicines"));
app.use("/api/reminders", require("./routes/reminders"));
app.use("/api/appointments", require("./routes/appointments"));
app.use("/api/emergency", require("./routes/emergency"));
app.use("/api/notifications", require("./routes/notifications"));
app.use("/api/admin", require("./routes/admin"));

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  require("./services/scheduler").start();
  app.listen(PORT, () =>
    console.log(`MediVault API running on http://localhost:${PORT}`),
  );
});
