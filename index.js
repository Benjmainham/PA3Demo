const express = require('express');
const multer = require('multer');
const mysql = require('mysql2/promise');

const app = express();
app.use(express.static('public'));

const upload = multer();
const port = 3000;

let connection = null;

async function query(sql, params) {
    if (!connection) {
        connection = await mysql.createConnection({
            host: "student-databases.cvode4s4cwrc.us-west-2.rds.amazonaws.com",
            user: "KYLABENTLEY",
            password: "uGbHe06d10uq14Tr1dzRvIzi8TH4iZjCqyn",
            database: "KYLABENTLEY"
        });
    }

    const [results] = await connection.execute(sql, params);
    return results;
}


app.use(express.json());

app.post("/api/sensor", (req, res) => {
    console.log(req.body);
    res.json({
        message: "Sensor data received"
    });
});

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

        res.json({

            message: "Sensor data received and saved",

            id: result.insertId,

            temperature: temperature,

            humidity: humidity

        });

    }

    catch (error) {

        console.error("Error saving sensor data:", error);

        res.status(500).json({
            message: "Database error"
        });

    }

});

app.listen(3000, () => {
    console.log("Server running on port 3000");
});
