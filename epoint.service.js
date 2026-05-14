const crypto = require("crypto");

class EpointService {
  constructor(publicKey, privateKey, apiUrl) {
    this.publicKey = publicKey;
    this.privateKey = privateKey;
    this.apiUrl = apiUrl;
  }

  /**
   * Encode data to base64
   */
  encodeData(jsonData) {
    return Buffer.from(JSON.stringify(jsonData)).toString("base64");
  }

  /**
   * Decode base64 data
   */
  decodeData(base64Data) {
    return JSON.parse(Buffer.from(base64Data, "base64").toString("utf-8"));
  }

  /**
   * Generate signature
   * signature = base64_encode(sha1(private_key + data + private_key))
   */
  generateSignature(data) {
    const signString = this.privateKey + data + this.privateKey;
    const hash = crypto.createHash("sha1").update(signString).digest();
    return Buffer.from(hash).toString("base64");
  }

  /**
   * Verify signature from Epoint
   */
  verifySignature(data, receivedSignature) {
    const calculatedSignature = this.generateSignature(data);
    return calculatedSignature === receivedSignature;
  }

  /**
   * Create payment request
   */
  createPaymentRequest(
    orderId,
    amount,
    currency = "AZN",
    description = "",
    language = "en",
  ) {
    const jsonData = {
      public_key: this.publicKey,
      amount: amount.toString(),
      currency: currency,
      language: language,
      order_id: orderId,
      description: description,
    };

    const data = this.encodeData(jsonData);
    const signature = this.generateSignature(data);

    return {
      data,
      signature,
      requestUrl: `${this.apiUrl}/checkout`,
    };
  }

  /**
   * Check payment status
   */
  createStatusCheckRequest(orderId) {
    const jsonData = {
      public_key: this.publicKey,
      order_id: orderId,
    };

    const data = this.encodeData(jsonData);
    const signature = this.generateSignature(data);

    return {
      data,
      signature,
      requestUrl: `${this.apiUrl}/get-status`,
    };
  }

  /**
   * Create card registration request
   */
  createCardRegistrationRequest(language = "en", description = "") {
    const jsonData = {
      public_key: this.publicKey,
      language: language,
      description: description,
    };

    const data = this.encodeData(jsonData);
    const signature = this.generateSignature(data);

    return {
      data,
      signature,
      requestUrl: `${this.apiUrl}/card-registration`,
    };
  }

  /**
   * Execute payment with saved card
   */
  createExecutePaymentRequest(
    cardId,
    orderId,
    amount,
    currency = "AZN",
    description = "",
    language = "en",
  ) {
    const jsonData = {
      public_key: this.publicKey,
      card_id: cardId,
      order_id: orderId,
      amount: amount.toString(),
      currency: currency,
      language: language,
      description: description,
    };

    const data = this.encodeData(jsonData);
    const signature = this.generateSignature(data);

    return {
      data,
      signature,
      requestUrl: `${this.apiUrl}/execute-pay`,
    };
  }

  /**
   * Create refund request
   */
  createRefundRequest(
    cardUid,
    orderId,
    amount,
    currency = "AZN",
    description = "",
  ) {
    const jsonData = {
      public_key: this.publicKey,
      card_uid: cardUid,
      order_id: orderId,
      amount: amount.toString(),
      currency: currency,
      language: "en",
      description: description,
    };

    const data = this.encodeData(jsonData);
    const signature = this.generateSignature(data);

    return {
      data,
      signature,
      requestUrl: `${this.apiUrl}/refund-request`,
    };
  }

  /**
   * Create reverse request (cancellation)
   */
  createReverseRequest(transaction, amount = null, currency = "AZN") {
    const jsonData = {
      public_key: this.publicKey,
      transaction: transaction,
      currency: currency,
      language: "en",
    };

    if (amount) {
      jsonData.amount = amount.toString();
    }

    const data = this.encodeData(jsonData);
    const signature = this.generateSignature(data);

    return {
      data,
      signature,
      requestUrl: `${this.apiUrl}/reverse`,
    };
  }
}

module.exports = EpointService;
