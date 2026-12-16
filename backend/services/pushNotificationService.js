
const webpush = require("web-push");

let vapidConfigured = false;

const configureWebPush = () => {
  if (vapidConfigured) {
    return true;
  }

  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject =
    process.env.VAPID_SUBJECT ||
    "mailto:govindraksha.support@gmail.com";

  if (!publicKey || !privateKey) {
    console.error(
      "Web Push is not configured: VAPID keys are missing."
    );
    return false;
  }

  try {
    webpush.setVapidDetails(
      subject,
      publicKey,
      privateKey
    );

    vapidConfigured = true;
    return true;
  } catch (error) {
    console.error(
      "Unable to configure Web Push:",
      error.message
    );

    return false;
  }
};

const sendBrowserPush = async (responder, payload) => {
  if (!configureWebPush()) {
    return {
      status: "skipped",
      reason: "VAPID keys are not configured."
    };
  }

  const subscriptions = responder.pushSubscriptions || [];

  if (subscriptions.length === 0) {
    return {
      status: "skipped",
      reason: "No browser push subscriptions found."
    };
  }

  const results = [];
  const expiredEndpoints = [];

  for (const subscription of subscriptions) {
    try {
      const subscriptionData = subscription.toObject
        ? subscription.toObject()
        : subscription;

      await webpush.sendNotification(
        subscriptionData,
        JSON.stringify({
          title:
            payload.title ||
            "GOVINDRAKSHA Emergency Alert",

          body:
            payload.body ||
            "A nearby emergency request needs assistance.",

          tag:
            payload.tag ||
            "govindraksha-emergency",

          url:
            payload.url ||
            "/volunteer"
        })
      );

      results.push({
        endpoint: subscription.endpoint,
        status: "sent"
      });
    } catch (error) {
      console.error(
        "Browser push notification error:",
        error.message
      );

      if (
        error.statusCode === 404 ||
        error.statusCode === 410
      ) {
        expiredEndpoints.push(subscription.endpoint);

        results.push({
          endpoint: subscription.endpoint,
          status: "expired"
        });
      } else {
        results.push({
          endpoint: subscription.endpoint,
          status: "failed",
          reason: error.message
        });
      }
    }
  }

  // Remove subscriptions that the browser push service
  // has confirmed are no longer valid.
  if (expiredEndpoints.length > 0 && responder._id) {
    try {
      await responder.constructor.updateOne(
        {
          _id: responder._id
        },
        {
          $pull: {
            pushSubscriptions: {
              endpoint: {
                $in: expiredEndpoints
              }
            }
          }
        }
      );
    } catch (error) {
      console.error(
        "Unable to remove expired push subscriptions:",
        error.message
      );
    }
  }

  return {
    status: results.some(
      item => item.status === "sent"
    )
      ? "sent"
      : "failed",

    results
  };
};

const notifyVolunteerBrowser = async (
  responder,
  incident
) => {
  return sendBrowserPush(responder, {
    title: "GOVINDRAKSHA Emergency Alert",

    body:
      `A nearby emergency request needs assistance. ` +
      `Incident: ${incident.incidentNumber}. ` +
      `Open your dashboard to accept or decline.`,

    tag: `govindraksha-${incident._id}`,

    url: "/volunteer"
  });
};

module.exports = {
  sendBrowserPush,
  notifyVolunteerBrowser
};
