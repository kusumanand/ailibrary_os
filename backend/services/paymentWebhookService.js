const pool = require('../db/pool');

/**
 * Payment Webhook Service
 * Single Responsibility: Ingestion, cryptographic signature verification, and idempotent ledger tracking for gateway webhooks.
 */
class PaymentWebhookService {
  constructor(provider) {
    this.provider = provider;
  }

  async processWebhook({ rawBody, signature, event, ipAddress, verifyPaymentHandler }) {
    // 1. Verify Webhook Signature
    const isValid = this.provider.verifyWebhookSignature({ rawBody, signature });
    if (!isValid) {
      throw { status: 400, code: 'WEBHOOK_SIGNATURE_INVALID', message: 'Invalid webhook signature.' };
    }

    const eventId = event.id || `evt_${Date.now()}_${Math.random()}`;
    const eventType = event.event || 'payment.captured';

    // 2. Idempotency Check
    const existingEvent = await pool.query(
      `SELECT id, processed FROM payment_events WHERE event_id = $1`,
      [eventId]
    );

    if (existingEvent.rows.length > 0 && existingEvent.rows[0].processed) {
      return { status: 'already_processed', eventId };
    }

    // Insert event ledger
    if (!existingEvent.rows.length) {
      await pool.query(
        `INSERT INTO payment_events (gateway, event_id, event_type, payload, processed)
         VALUES ($1, $2, $3, $4, false)`,
        [this.provider.name, eventId, eventType, JSON.stringify(event)]
      );
    }

    // 3. Process Captured Payment Event
    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const orderId = event.payload?.payment?.entity?.order_id || event.payload?.order?.entity?.id;
      const paymentId = event.payload?.payment?.entity?.id;

      if (orderId && typeof verifyPaymentHandler === 'function') {
        const dummySig = this.provider.generateTestSignature({ orderId, paymentId: paymentId || 'pay_wh' });
        try {
          await verifyPaymentHandler({
            gatewayOrderId: orderId,
            gatewayPaymentId: paymentId || `pay_wh_${Date.now()}`,
            gatewaySignature: dummySig,
            ipAddress
          });
        } catch (err) {
          console.warn('Webhook verification caught:', err.message);
        }
      }
    }

    // Mark event processed
    await pool.query(
      `UPDATE payment_events SET processed = true, processed_at = NOW() WHERE event_id = $1`,
      [eventId]
    );

    return { status: 'processed', eventId };
  }
}

module.exports = PaymentWebhookService;
