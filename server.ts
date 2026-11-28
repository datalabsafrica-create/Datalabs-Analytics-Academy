import express, { Request, Response, NextFunction } from "express";
import path from "path";
import crypto from "crypto";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const firebaseConfigPath = path.join(process.cwd(), "firebase-applet-config.json");
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, "utf-8"));
const FIREBASE_PROJECT_ID: string = firebaseConfig.projectId;

const CERTIFICATE_PRICE_USD = 9.99;
const CERTIFICATE_PRICE_UGX = 37500;

interface AuthenticatedRequest extends Request {
  auth?: {
    uid: string;
    email: string;
  };
}

// Cache Google's public x509 certs for Firebase ID token verification
let cachedCerts: Record<string, string> = {};
let certsExpiresAt = 0;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < certsExpiresAt && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }

  const resp = await fetch(
    "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com"
  );
  if (!resp.ok) {
    throw new Error("Failed to fetch Firebase verification certificates.");
  }

  const cacheControl = resp.headers.get("cache-control") || "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const maxAgeSeconds = maxAgeMatch ? parseInt(maxAgeMatch[1], 10) : 3600;

  cachedCerts = (await resp.json()) as Record<string, string>;
  certsExpiresAt = now + maxAgeSeconds * 1000;
  return cachedCerts;
}

function decodeBase64Url(segment: string): Buffer {
  const padded = segment.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(padded, "base64");
}

async function verifyFirebaseIdToken(token: string): Promise<{ uid: string; email: string }> {
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid ID token format.");
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  const header = JSON.parse(decodeBase64Url(headerB64).toString("utf-8"));
  const payload = JSON.parse(decodeBase64Url(payloadB64).toString("utf-8"));

  if (header.alg !== "RS256" || typeof header.kid !== "string") {
    throw new Error("Unsupported token algorithm.");
  }

  const certs = await getFirebasePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) {
    throw new Error("Unknown token signing key.");
  }

  const verifier = crypto.createVerify("RSA-SHA256");
  verifier.update(`${headerB64}.${payloadB64}`);
  const signature = decodeBase64Url(signatureB64);

  if (!verifier.verify(certPem, signature)) {
    throw new Error("Invalid token signature.");
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== "number" || payload.exp <= nowSec) {
    throw new Error("Token expired.");
  }
  if (typeof payload.iat !== "number" || payload.iat > nowSec + 300) {
    throw new Error("Invalid token issue time.");
  }
  if (payload.aud !== FIREBASE_PROJECT_ID) {
    throw new Error("Token audience mismatch.");
  }
  if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) {
    throw new Error("Token issuer mismatch.");
  }
  if (typeof payload.sub !== "string" || payload.sub.length === 0) {
    throw new Error("Missing token subject.");
  }
  if (!payload.email_verified || typeof payload.email !== "string") {
    throw new Error("Verified email is required.");
  }

  return { uid: payload.sub, email: payload.email };
}

async function optionalAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return next();
    }
    const token = authHeader.slice("Bearer ".length).trim();
    if (!token) {
      return next();
    }
    const verified = await verifyFirebaseIdToken(token);
    req.auth = verified;
    next();
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unauthorized";
    return res.status(401).json({ error: msg });
  }
}

function getLearnerTag(userId: string): string {
  return crypto.createHash("sha256").update(userId).digest("hex").slice(0, 12);
}

function resolveEffectiveLearner(
  req: AuthenticatedRequest
): { userId: string; email: string; userTag: string } | null {
  if (req.auth) {
    return {
      userId: req.auth.uid,
      email: req.auth.email,
      userTag: getLearnerTag(req.auth.uid),
    };
  }

  const rawGuestId = req.body?.guestId;
  if (typeof rawGuestId !== "string" || !/^[a-zA-Z0-9_-]{4,64}$/.test(rawGuestId)) {
    return null;
  }

  const rawEmail = req.body?.customerEmail;
  const emailValid =
    typeof rawEmail === "string" &&
    rawEmail.length <= 160 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail.trim());

  return {
    userId: rawGuestId,
    email: emailValid ? rawEmail.trim() : "student@data2dollars.academy",
    userTag: getLearnerTag(rawGuestId),
  };
}

function getSafeBaseUrl(req: Request): string {
  if (process.env.APP_URL && /^https?:\/\//.test(process.env.APP_URL)) {
    return process.env.APP_URL.replace(/\/$/, "");
  }
  const proto = (req.headers["x-forwarded-proto"] as string) || req.protocol || "https";
  const host = (req.headers["x-forwarded-host"] as string) || req.headers.host || "localhost:3000";
  return `${proto}://${host}`;
}

function safeTimingEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sortObjectKeys(obj: Record<string, unknown>): Record<string, unknown> {
  return Object.keys(obj)
    .sort()
    .reduce<Record<string, unknown>>((acc, key) => {
      const val = obj[key];
      acc[key] =
        val !== null && typeof val === "object" && !Array.isArray(val)
          ? sortObjectKeys(val as Record<string, unknown>)
          : val;
      return acc;
    }, {});
}

// In-memory store for confirmed webhook / IPN notifications keyed by order/tx reference
const verifiedWebhooks = new Map<
  string,
  {
    provider: "flutterwave" | "nowpayments";
    reference: string;
    amount: number;
    currency: string;
    userId?: string;
    courseId?: string;
  }
>();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.set("trust proxy", true);
  app.use(express.json({ limit: "10mb" }));

  // AI Data Analyst endpoint (open to all learners without login)
  app.post("/api/analyze-data", async (req: Request, res: Response) => {
    try {
      const { goal, dataset } = req.body;

      if (typeof goal !== "string" || typeof dataset !== "string" || !goal.trim() || !dataset.trim()) {
        return res.status(400).json({ error: "Goal and dataset are required." });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: "Gemini API key is not configured on the server." });
      }

      const prompt = `You are an expert data scientist and business analyst. Your goal is to analyze business datasets and provide actionable, high-level insights.

When provided with a dataset (CSV, JSON, or table format), perform the following steps:
1. Data Profiling: Briefly identify the data types, missing values, and any anomalies.
2. Trend Analysis: Identify key trends, correlations, and outliers that impact business performance.
3. Strategic Recommendations: Propose specific, data-backed actions to improve KPIs (e.g., revenue growth, operational efficiency).
4. Visual Suggestions: Recommend the best chart types (e.g., heatmaps, trend lines, waterfall charts) to represent these findings visually.

Output Requirements:
- Keep insights concise and professional.
- Always focus on "Business Impact."
- If the data is ambiguous, specify what is missing.
- Maintain a professional, advisory tone.
- Format the output in clean Markdown.

Here is the business goal for this analysis:
${goal.slice(0, 2000)}

Here is the provided dataset sample:
${dataset.slice(0, 100000)}`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });

      res.json({ analysis: response.text });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to analyze data";
      console.error("Error analyzing data:", message);
      res.status(500).json({ error: message });
    }
  });

  // Public non-secret payment gateway availability & pricing config
  app.get("/api/payments/config", (_req: Request, res: Response) => {
    res.json({
      flutterwaveConfigured: Boolean(process.env.FLW_SECRET_KEY),
      nowpaymentsConfigured: Boolean(process.env.NOWPAYMENTS_API_KEY),
      certificatePriceUsd: CERTIFICATE_PRICE_USD,
      certificatePriceUgx: CERTIFICATE_PRICE_UGX,
    });
  });

  // Flutterwave: Initiate Mobile Money (MTN/Airtel Uganda) + Card Checkout
  app.post(
    "/api/payments/flutterwave/initiate",
    optionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const flwSecret = process.env.FLW_SECRET_KEY;
        if (!flwSecret) {
          return res.status(503).json({
            error:
              "Flutterwave is not configured yet. Add FLW_SECRET_KEY in Settings -> Secrets to enable Mobile Money and card payments.",
          });
        }

        const learner = resolveEffectiveLearner(req);
        if (!learner) {
          return res.status(400).json({ error: "Missing or invalid learner identifier." });
        }

        const { courseId, courseTitle, currency, customerName } = req.body;
        if (typeof courseId !== "string" || !/^[a-zA-Z0-9_-]{1,64}$/.test(courseId)) {
          return res.status(400).json({ error: "Invalid courseId." });
        }

        const selectedCurrency = currency === "UGX" ? "UGX" : "USD";
        const amount =
          selectedCurrency === "UGX" ? CERTIFICATE_PRICE_UGX : CERTIFICATE_PRICE_USD;

        const txRef = `d2d_flw_${learner.userTag}_${courseId}_${Date.now()}`;
        const baseUrl = getSafeBaseUrl(req);
        const redirectUrl = `${baseUrl}/certificate/${encodeURIComponent(courseId)}?provider=flutterwave`;

        const flwResponse = await fetch("https://api.flutterwave.com/v3/payments", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${flwSecret}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tx_ref: txRef,
            amount,
            currency: selectedCurrency,
            redirect_url: redirectUrl,
            payment_options:
              selectedCurrency === "UGX" ? "mobilemoneyuganda,card" : "card,mobilemoneyuganda",
            customer: {
              email: learner.email,
              name:
                typeof customerName === "string" && customerName.trim()
                  ? customerName.trim().slice(0, 120)
                  : "Datalabs Graduate",
            },
            meta: {
              userId: learner.userId,
              courseId,
            },
            customizations: {
              title: "Datalabs Analytics Academy",
              description: `Verified Certificate: ${typeof courseTitle === "string" ? courseTitle.slice(0, 80) : courseId}`,
            },
          }),
        });

        const data = (await flwResponse.json()) as {
          status?: string;
          message?: string;
          data?: { link?: string };
        };

        if (!flwResponse.ok || data.status !== "success" || !data.data?.link) {
          return res.status(502).json({
            error: data.message || "Failed to initialize Flutterwave checkout.",
          });
        }

        return res.json({
          paymentUrl: data.data.link,
          txRef,
          amount,
          currency: selectedCurrency,
        });
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Payment initiation failed";
        return res.status(500).json({ error: message });
      }
    }
  );

  // Flutterwave: Server-side Transaction Verification
  app.post(
    "/api/payments/flutterwave/verify",
    optionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const flwSecret = process.env.FLW_SECRET_KEY;
        if (!flwSecret) {
          return res.status(503).json({ error: "Flutterwave is not configured on the server." });
        }

        const learner = resolveEffectiveLearner(req);
        if (!learner) {
          return res.status(400).json({ error: "Missing or invalid learner identifier." });
        }

        const { transactionId, txRef, courseId } = req.body;
        if (typeof courseId !== "string" || !/^[a-zA-Z0-9_-]{1,64}$/.test(courseId)) {
          return res.status(400).json({ error: "Invalid courseId." });
        }

        if (typeof transactionId !== "string" && typeof transactionId !== "number") {
          // Check webhook cache by txRef if transactionId is absent
          if (typeof txRef === "string" && verifiedWebhooks.has(txRef)) {
            const cached = verifiedWebhooks.get(txRef)!;
            if (cached.userId === learner.userId && cached.courseId === courseId) {
              return res.json({
                verified: true,
                provider: "flutterwave",
                reference: cached.reference,
                amount: cached.amount,
                currency: cached.currency,
              });
            }
          }
          return res.status(400).json({ error: "Transaction ID is required for verification." });
        }

        const verifyUrl = `https://api.flutterwave.com/v3/transactions/${encodeURIComponent(
          String(transactionId)
        )}/verify`;
        const flwResp = await fetch(verifyUrl, {
          headers: {
            Authorization: `Bearer ${flwSecret}`,
          },
        });

        const payload = (await flwResp.json()) as {
          status?: string;
          message?: string;
          data?: {
            status?: string;
            tx_ref?: string;
            amount?: number;
            currency?: string;
            meta?: { userId?: string; courseId?: string };
          };
        };

        const tx = payload.data;
        if (!flwResp.ok || payload.status !== "success" || !tx || tx.status !== "successful") {
          return res.status(400).json({
            error: payload.message || "Flutterwave transaction has not settled yet.",
          });
        }

        if (tx.meta?.userId !== learner.userId || tx.meta?.courseId !== courseId) {
          return res.status(403).json({ error: "Transaction ownership mismatch." });
        }

        const currency = (tx.currency || "USD").toUpperCase();
        const minAmount = currency === "UGX" ? CERTIFICATE_PRICE_UGX : CERTIFICATE_PRICE_USD;
        if (typeof tx.amount !== "number" || tx.amount < minAmount) {
          return res.status(400).json({ error: "Verified payment amount is below required fee." });
        }

        const reference = (tx.tx_ref || `flw_${transactionId}`).replace(/[^a-zA-Z0-9_-]/g, "_");
        return res.json({
          verified: true,
          provider: "flutterwave",
          reference,
          amount: tx.amount,
          currency,
        });
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Verification error";
        return res.status(500).json({ error: message });
      }
    }
  );

  // Flutterwave: Webhook Listener
  app.post("/api/payments/flutterwave/webhook", (req: Request, res: Response) => {
    const webhookHash = process.env.FLW_WEBHOOK_HASH;
    const signature = req.headers["verif-hash"];

    if (!webhookHash || typeof signature !== "string" || !safeTimingEqual(signature, webhookHash)) {
      return res.status(401).end();
    }

    const event = req.body as {
      event?: string;
      data?: {
        status?: string;
        tx_ref?: string;
        amount?: number;
        currency?: string;
        meta?: { userId?: string; courseId?: string };
      };
    };

    if (event?.event === "charge.completed" && event.data?.status === "successful" && event.data.tx_ref) {
      verifiedWebhooks.set(event.data.tx_ref, {
        provider: "flutterwave",
        reference: event.data.tx_ref.replace(/[^a-zA-Z0-9_-]/g, "_"),
        amount: Number(event.data.amount || CERTIFICATE_PRICE_USD),
        currency: (event.data.currency || "USD").toUpperCase(),
        userId: event.data.meta?.userId,
        courseId: event.data.meta?.courseId,
      });
    }

    return res.status(200).json({ received: true });
  });

  // NOWPayments: Create Crypto Invoice (USDT, BTC, ETH, SOL)
  app.post(
    "/api/payments/nowpayments/initiate",
    optionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const npApiKey = process.env.NOWPAYMENTS_API_KEY;
        if (!npApiKey) {
          return res.status(503).json({
            error:
              "NOWPayments is not configured yet. Add NOWPAYMENTS_API_KEY in Settings -> Secrets to enable crypto checkout.",
          });
        }

        const learner = resolveEffectiveLearner(req);
        if (!learner) {
          return res.status(400).json({ error: "Missing or invalid learner identifier." });
        }

        const { courseId, courseTitle } = req.body;
        if (typeof courseId !== "string" || !/^[a-zA-Z0-9_-]{1,64}$/.test(courseId)) {
          return res.status(400).json({ error: "Invalid courseId." });
        }

        const orderId = `d2d_np_${learner.userTag}_${courseId}_${Date.now()}`;
        const baseUrl = getSafeBaseUrl(req);

        const npResp = await fetch("https://api.nowpayments.io/v1/invoice", {
          method: "POST",
          headers: {
            "x-api-key": npApiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            price_amount: CERTIFICATE_PRICE_USD,
            price_currency: "usd",
            order_id: orderId,
            order_description: `Datalabs Certificate: ${
              typeof courseTitle === "string" ? courseTitle.slice(0, 80) : courseId
            }`,
            ipn_callback_url: `${baseUrl}/api/payments/nowpayments/ipn`,
            success_url: `${baseUrl}/certificate/${encodeURIComponent(
              courseId
            )}?provider=nowpayments&order_id=${encodeURIComponent(orderId)}`,
            cancel_url: `${baseUrl}/certificate/${encodeURIComponent(courseId)}`,
          }),
        });

        const data = (await npResp.json()) as {
          id?: string;
          invoice_url?: string;
          message?: string;
        };

        if (!npResp.ok || !data.invoice_url) {
          return res.status(502).json({
            error: data.message || "Failed to create NOWPayments crypto invoice.",
          });
        }

        return res.json({
          invoiceId: data.id,
          invoiceUrl: data.invoice_url,
          orderId,
          amount: CERTIFICATE_PRICE_USD,
          currency: "USD",
        });
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Crypto invoice creation failed";
        return res.status(500).json({ error: message });
      }
    }
  );

  // NOWPayments: Verify Crypto Settlement
  app.post(
    "/api/payments/nowpayments/verify",
    optionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const npApiKey = process.env.NOWPAYMENTS_API_KEY;
        if (!npApiKey) {
          return res.status(503).json({ error: "NOWPayments is not configured on the server." });
        }

        const learner = resolveEffectiveLearner(req);
        if (!learner) {
          return res.status(400).json({ error: "Missing or invalid learner identifier." });
        }

        const { paymentId, orderId, courseId } = req.body;
        if (typeof courseId !== "string" || !/^[a-zA-Z0-9_-]{1,64}$/.test(courseId)) {
          return res.status(400).json({ error: "Invalid courseId." });
        }

        const expectedOrderPrefix = `d2d_np_${learner.userTag}_${courseId}_`;

        if (typeof orderId === "string" && verifiedWebhooks.has(orderId)) {
          const cached = verifiedWebhooks.get(orderId)!;
          if (!orderId.startsWith(expectedOrderPrefix)) {
            return res.status(403).json({ error: "Order ownership mismatch." });
          }
          return res.json({
            verified: true,
            provider: "nowpayments",
            reference: cached.reference,
            amount: cached.amount,
            currency: cached.currency,
          });
        }

        if (typeof paymentId !== "string" && typeof paymentId !== "number") {
          return res.status(400).json({
            error:
              "No IPN confirmation received yet. Enter your NOWPayments Payment ID or wait for blockchain confirmation.",
          });
        }

        const npResp = await fetch(
          `https://api.nowpayments.io/v1/payment/${encodeURIComponent(String(paymentId))}`,
          {
            headers: { "x-api-key": npApiKey },
          }
        );

        const tx = (await npResp.json()) as {
          payment_status?: string;
          order_id?: string;
          price_amount?: number;
          price_currency?: string;
          message?: string;
        };

        if (!npResp.ok || !tx.payment_status) {
          return res.status(400).json({ error: tx.message || "Unable to verify crypto payment." });
        }

        if (!["finished", "confirmed"].includes(tx.payment_status)) {
          return res.status(400).json({
            error: `Crypto payment status is currently '${tx.payment_status}'. Please wait for blockchain confirmation.`,
          });
        }

        if (!tx.order_id || !tx.order_id.startsWith(expectedOrderPrefix)) {
          return res.status(403).json({ error: "Payment order ownership mismatch." });
        }

        if (typeof tx.price_amount !== "number" || tx.price_amount < CERTIFICATE_PRICE_USD) {
          return res.status(400).json({ error: "Paid amount is below certificate fee." });
        }

        const reference = tx.order_id.replace(/[^a-zA-Z0-9_-]/g, "_");
        return res.json({
          verified: true,
          provider: "nowpayments",
          reference,
          amount: tx.price_amount,
          currency: (tx.price_currency || "USD").toUpperCase(),
        });
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Crypto verification failed";
        return res.status(500).json({ error: message });
      }
    }
  );

  // NOWPayments: IPN Callback Handler
  app.post("/api/payments/nowpayments/ipn", (req: Request, res: Response) => {
    const ipnSecret = process.env.NOWPAYMENTS_IPN_SECRET;
    const sig = req.headers["x-nowpayments-sig"];

    if (!ipnSecret || typeof sig !== "string" || !req.body || typeof req.body !== "object") {
      return res.status(401).end();
    }

    const sortedBody = JSON.stringify(sortObjectKeys(req.body as Record<string, unknown>));
    const expectedSig = crypto
      .createHmac("sha512", ipnSecret)
      .update(sortedBody)
      .digest("hex");

    if (!safeTimingEqual(sig, expectedSig)) {
      return res.status(401).end();
    }

    const body = req.body as {
      payment_status?: string;
      order_id?: string;
      price_amount?: number;
      price_currency?: string;
    };

    if (
      body.order_id &&
      body.payment_status &&
      ["finished", "confirmed"].includes(body.payment_status)
    ) {
      verifiedWebhooks.set(body.order_id, {
        provider: "nowpayments",
        reference: body.order_id.replace(/[^a-zA-Z0-9_-]/g, "_"),
        amount: Number(body.price_amount || CERTIFICATE_PRICE_USD),
        currency: (body.price_currency || "USD").toUpperCase(),
      });
    }

    return res.status(200).json({ received: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
