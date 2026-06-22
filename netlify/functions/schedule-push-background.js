import { sendPushNotification } from "@mmmike/web-push/send";

export async function handler(event, context) {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: "Method Not Allowed"
    };
  }

  try {
    const data = JSON.parse(event.body);
    const { subscription, delay, payload } = data;

    if (!subscription || typeof delay !== "number" || !payload) {
      return {
        statusCode: 400,
        body: "Missing required fields: subscription, delay, payload"
      };
    }

    // Wait for the specified delay in seconds
    const delayMs = Math.max(0, delay * 1000);
    console.log(`[WebPush] Delaying notification for ${delay} seconds...`);
    await new Promise(resolve => setTimeout(resolve, delayMs));

    const publicKey = process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT || "mailto:admin@gym-app.local";

    if (!publicKey || !privateKey) {
      console.error("[WebPush] VAPID keys not configured in environment variables!");
      return {
        statusCode: 500,
        body: "VAPID keys missing on server"
      };
    }

    console.log("[WebPush] Sending push notification with payload:", payload);
    const success = await sendPushNotification(
      subscription,
      payload,
      { publicKey, privateKey, subject }
    );

    console.log("[WebPush] Notification status:", success ? "SUCCESS" : "FAILED");

    return {
      statusCode: 200,
      body: JSON.stringify({ success })
    };
  } catch (error) {
    console.error("[WebPush] Error in background push handler:", error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message })
    };
  }
}
