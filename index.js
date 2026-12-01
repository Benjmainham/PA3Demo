
import 'dotenv/config';

import express from 'express';
import mysql from 'mysql2/promise';
import path from 'path';
import { fileURLToPath } from 'url';

import { sendSMS } from './twilio.js';

const app = express();
const port = process.env.PORT || 3000;

// Set up the project directory for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.static(__dirname));
app.use(express.json());

let connection = null;

// Connect to MySQL
async function query(sql, params) {
    if (!connection) {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });
    }

    const [results] = await connection.execute(sql, params);
    return results;
}

// Test if the server is running
app.get('/api/status', (req, res) => {
    res.json({
        message: "Server is running!"
    });
});

// Homepage
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Receive Arduino sensor data
app.post("/api/sensor", async (req, res) => {
    try {
        console.log("Arduino data received:");
        console.log(req.body);

        const temperature = req.body.temperature;
        const humidity = req.body.humidity;

        // Check incoming data
        if (
            typeof temperature !== "number" ||
            typeof humidity !== "number" ||
            !Number.isFinite(temperature) ||
            !Number.isFinite(humidity) ||
            temperature < -80 ||
            temperature > 100 ||
            humidity < 0 ||
            humidity > 100
        ) {
            return res.status(400).json({
                message: "Invalid sensor data"
            });
        }

        // Insert data into MySQL
        const sql = `
            INSERT INTO sensor_readings
            (temperature, humidity)
            VALUES (?, ?)
        `;

        const result = await query(sql, [
            temperature,
            humidity
        ]);

        console.log("Database insertion successful!");
        console.log("Record ID:", result.insertId);

        res.status(201).json({
            message: "Sensor data received and saved",
            id: result.insertId,
            temperature: temperature,
            humidity: humidity
        });

    } catch (error) {
        console.error("Error saving sensor data:", error);

        res.status(500).json({
            message: "Database error"
        });
    }
});

// Send an SMS using the Twilio module
app.post("/api/send-sms", async (req, res) => {
    try {
        const to = req.body.to || process.env.MY_PHONE_NUMBER;
        const body = req.body.body;

        // Check incoming SMS information
        if (
            typeof to !== "string" ||
            typeof body !== "string" ||
            to.trim() === "" ||
            body.trim() === ""
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid phone number and message are required."
            });
        }

        // Call the imported Twilio function
        const message = await sendSMS(to, body);

        res.json({
            success: true,
            message: "SMS submitted successfully.",
            sid: message.sid
        });

    } catch (error) {
        console.error("SMS error:", error.message);

        res.status(500).json({
            success: false,
            message: "SMS submission failed."
        });
    }
});

// Start server
app.listen(port, '0.0.0.0', () => {
    console.log("Server running on port " + port);
});
