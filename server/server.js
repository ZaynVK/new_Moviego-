import express from "express";
import cors from "cors";
import dns from "dns";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import connectDB from "./configs/db.js";
import { clerkMiddleware } from "@clerk/express";
import { verifyWebhook } from "@clerk/express/webhooks";
import { serve } from "inngest/express";
import { inngest, functions } from "./ingest/index.js";
import showRouter from "./routes/showRoute.js";
import bookingRouter from "./routes/bookingRoutes.js";
import adminRouter from "./routes/adminRoutes.js";
import userRouter from "./routes/userRoutes.js";
import { stripeWebhook } from "./controllers/stripeWebhook.js";


dns.setServers(["1.1.1.1", "8.8.8.8"]);
dotenv.config({ path: fileURLToPath(new URL("./.env", import.meta.url)) });

const app = express();
const port = process.env.PORT || 3000;
const inngestHandler = serve({ client: inngest, functions });

connectDB().catch((error) => {
  console.error("Initial database connection failed:", error.message);
});

// Stripe webhook route must use raw body before JSON middleware
app.post("/api/stripe", express.raw({ type: "application/json" }), stripeWebhook);



//middleware
app.use(express.json());
const allowedOrigins = [
  process.env.CLIENT_URL,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5174",
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  }),
);
app.use(clerkMiddleware());

//API Routes
app.get("/", (req, res) => {
  res.send("Server is Live!");
});

app.use("/api/inngest", express.json(), async (req, res) => {
  try {
    return await inngestHandler(req, res);
  } catch (error) {
    console.error("Inngest handler error:", error);
    return res.status(500).json({
      error: "Inngest handler failed",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

app.post(
  "/api/webhooks/clerk",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    try {
      const evt = await verifyWebhook(req);
      console.log("Clerk webhook received:", evt.type);

      if (evt.type.startsWith("user.")) {
        const result = await inngest.send({
          name: `clerk/${evt.type}`,
          data: evt.data,
        });

        console.log("Inngest event sent:", result);
      }

      return res.status(200).json({ received: true });
    } catch (error) {
      console.error("Failed to process Clerk webhook:", error);
      return res.status(400).json({
        error: "Invalid Clerk webhook",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }
  },
);

app.use("/api/show", showRouter); //api endpoint for shows from TMDB
app.use("/api/booking", bookingRouter); //api endpoint for booking related operations
app.use("/api/admin", adminRouter); //api endpoint for admin related operations
app.use("/api/user", userRouter); //api endpoint for user related operations

if (process.env.VERCEL !== "1") {
  app.listen(port, () => {
    console.log(`server Listening at http://localhost:${port}`);
  });
}

export default app;
