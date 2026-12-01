
const express = require('express');
const multer = require('multer');
const mysql = require('mysql2/promise');

const app = express();
const port = process.env.PORT || 3000;

app.use(express.static(__dirname));
app.use(express.json());

const upload = multer();

let connection = null;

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
    res.sendFile(__dirname + '/index.html');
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

// Start server
app.listen(port, '0.0.0.0', () => {
    console.log("Server running on port " + port);
});
