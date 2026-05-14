const express = require("express");
const cors = require("cors");
require("dotenv").config();
const EpointService = require("./epoint.service");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(express.json());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
    credentials: true,
  }),
);

// Initialize Epoint Service
const epointService = new EpointService(
  process.env.EPOINT_PUBLIC_KEY,
  process.env.EPOINT_PRIVATE_KEY,
  process.env.EPOINT_API_URL,
);

// Routes

/**
 * Health check endpoint
 */
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

/**
 * Create payment request
 * Body: { orderId, amount, currency?, description?, language? }
 */
app.post("/api/payment/create-request", (req, res) => {
  try {
    const {
      orderId,
      amount,
      currency = "AZN",
      description = "",
      language = "en",
    } = req.body;

    if (!orderId || !amount) {
      return res.status(400).json({ error: "orderId and amount are required" });
    }

    const paymentRequest = epointService.createPaymentRequest(
      orderId,
      amount,
      currency,
      description,
      language,
    );

    res.json({
      success: true,
      data: paymentRequest,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Check payment status
 * Body: { orderId }
 */
app.post("/api/payment/check-status", (req, res) => {
  try {
    const { orderId } = req.body;

    if (!orderId) {
      return res.status(400).json({ error: "orderId is required" });
    }

    const statusRequest = epointService.createStatusCheckRequest(orderId);

    res.json({
      success: true,
      data: statusRequest,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Process callback from Epoint
 * This is called by Epoint server when payment is completed
 */
app.post("/api/payment/callback", (req, res) => {
  try {
    const { data, signature } = req.body;

    if (!data || !signature) {
      return res.status(400).json({ error: "data and signature are required" });
    }

    // Verify signature
    if (!epointService.verifySignature(data, signature)) {
      return res.status(401).json({ error: "Invalid signature" });
    }

    // Decode payment result
    const paymentResult = epointService.decodeData(data);

    // TODO: Store payment result in database
    console.log("Payment callback received:", paymentResult);

    // Return success response to Epoint
    res.json({
      success: true,
      message: "Callback processed successfully",
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Register card without payment
 * Body: { language?, description? }
 */
app.post("/api/payment/register-card", (req, res) => {
  try {
    const { language = "en", description = "" } = req.body;

    const registrationRequest = epointService.createCardRegistrationRequest(
      language,
      description,
    );

    res.json({
      success: true,
      data: registrationRequest,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Execute payment with saved card
 * Body: { cardId, orderId, amount, currency?, description?, language? }
 */
app.post("/api/payment/execute-with-card", (req, res) => {
  try {
    const {
      cardId,
      orderId,
      amount,
      currency = "AZN",
      description = "",
      language = "en",
    } = req.body;

    if (!cardId || !orderId || !amount) {
      return res
        .status(400)
        .json({ error: "cardId, orderId and amount are required" });
    }

    const executeRequest = epointService.createExecutePaymentRequest(
      cardId,
      orderId,
      amount,
      currency,
      description,
      language,
    );

    res.json({
      success: true,
      data: executeRequest,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Refund payment
 * Body: { cardUid, orderId, amount, currency?, description? }
 */
app.post("/api/payment/refund", (req, res) => {
  try {
    const {
      cardUid,
      orderId,
      amount,
      currency = "AZN",
      description = "",
    } = req.body;

    if (!cardUid || !orderId || !amount) {
      return res
        .status(400)
        .json({ error: "cardUid, orderId and amount are required" });
    }

    const refundRequest = epointService.createRefundRequest(
      cardUid,
      orderId,
      amount,
      currency,
      description,
    );

    res.json({
      success: true,
      data: refundRequest,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Reverse (cancel) payment
 * Body: { transaction, amount?, currency? }
 */
app.post("/api/payment/reverse", (req, res) => {
  try {
    const { transaction, amount = null, currency = "AZN" } = req.body;

    if (!transaction) {
      return res.status(400).json({ error: "transaction is required" });
    }

    const reverseRequest = epointService.createReverseRequest(
      transaction,
      amount,
      currency,
    );

    res.json({
      success: true,
      data: reverseRequest,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Verify Epoint callback signature
 * Body: { data, signature }
 */
app.post("/api/payment/verify-signature", (req, res) => {
  try {
    const { data, signature } = req.body;

    if (!data || !signature) {
      return res.status(400).json({ error: "data and signature are required" });
    }

    const isValid = epointService.verifySignature(data, signature);

    res.json({
      success: true,
      valid: isValid,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

// 404 handling
app.use((req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

// Start server
app.listen(PORT, () => {
  console.log(
    `\x1b[32m[BACKEND]\x1b[0m Epoint Payment API running on port ${PORT}`,
  );
  console.log(`\x1b[32m[BACKEND]\x1b[0m API URL: http://localhost:${PORT}`);
  console.log(
    `\x1b[32m[BACKEND]\x1b[0m Public Key: ${process.env.EPOINT_PUBLIC_KEY}`,
  );
});
