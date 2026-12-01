
import 'dotenv/config';
import twilio from 'twilio';

// Configure the Twilio client using environment variables
const client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
);

// Send an SMS message
async function sendSMS(to, body) {
    const message = await client.messages.create({
        body: body,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: to
    });

    console.log("SMS submitted:", message.sid);

    return message;
}

// Export the function so other files can use it
export { sendSMS };
