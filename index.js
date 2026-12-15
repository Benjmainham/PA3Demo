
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


 // Static visualizations: fixed data, no user filters
app.get("/api/static-visualizations", async (req, res) => {
    try {
        // Most recent 100 readings for a temperature line chart
        const readings = await query(`
            SELECT temperature, humidity, recorded_at
            FROM sensor_readings
            ORDER BY recorded_at DESC
            LIMIT 100
        `, []);

        // Average temperature per hour over the last 6 hours
        const hourly = await query(`
            SELECT
                DATE_FORMAT(recorded_at, '%H:%i') AS hour,
                AVG(temperature) AS avg_temperature
            FROM sensor_readings
            WHERE recorded_at >= NOW() - INTERVAL 6 HOUR
            GROUP BY DATE_FORMAT(recorded_at, '%Y-%m-%d %H')
            ORDER BY MIN(recorded_at) ASC
        `, []);

        res.json({
            readings: readings.reverse(),
            hourly: hourly
        });

    } catch (error) {
        console.error("Static chart error:", error);
        res.status(500).json({
            message: "Could not load static visualization data"
        });
    }
});

// Dynamic visualization: user selects range and sensor metric
app.get("/api/dynamic-visualization", async (req, res) => {
    try {
        const range = req.query.range || "1h";
        const metric = req.query.metric || "temperature";

        const allowedRanges = {
            "30m": "30 MINUTE",
            "1h": "1 HOUR",
            "3h": "3 HOUR",
            "all": null
        };

        const allowedMetrics = [
            "temperature",
            "humidity"
        ];

        if (!allowedRanges.hasOwnProperty(range)) {
            return res.status(400).json({
                message: "Invalid time range"
            });
        }

        if (!allowedMetrics.includes(metric)) {
            return res.status(400).json({
                message: "Invalid sensor metric"
            });
        }

        let sql = `
            SELECT recorded_at, temperature, humidity
            FROM sensor_readings
        `;

        if (allowedRanges[range]) {
            sql += ` WHERE recorded_at >= NOW() - INTERVAL ${allowedRanges[range]}`;
        }

        sql += ` ORDER BY recorded_at ASC`;

        const readings = await query(sql, []);

        res.json({
            metric: metric,
            range: range,
            readings: readings
        });

    } catch (error) {
        console.error("Dynamic chart error:", error);
        res.status(500).json({
            message: "Could not load dynamic visualization data"
        });
    }
});


// Start server
app.listen(port, '0.0.0.0', () => {
    console.log("Server running on port " + port);
});
