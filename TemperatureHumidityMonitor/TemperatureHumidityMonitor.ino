
#include <WiFiS3.h>
#include <DHT.h>

char ssid[] = "CenturyLink3555";
char pass[] = "3773dcfmc4c4ue";

char server[] = "52.13.60.32";
int port = 3000;

// DHT11 Sensor
#define DHTPIN 2
#define DHTTYPE DHT11

DHT dht(DHTPIN, DHTTYPE);

WiFiClient client;

// Send data every 5 seconds
unsigned long previousMillis = 0;
const unsigned long interval = 5000;

void setup() {

    Serial.begin(9600);

    dht.begin();

    delay(2000);

    while (WiFi.status() != WL_CONNECTED) {

        Serial.println("Connecting to Wi-Fi...");

        WiFi.begin(ssid, pass);

        delay(5000);
    }

    Serial.println("Connected!");

    Serial.print("IP Address: ");
    Serial.println(WiFi.localIP());

}

void sendSensorData() {

    // Read actual DHT11 temperature in Fahrenheit
    float temperature = dht.readTemperature(true);

    // Read actual humidity percentage
    float humidity = dht.readHumidity();

    // Check if sensor readings failed
    if (isnan(temperature) || isnan(humidity)) {

        Serial.println("Failed to read DHT11 sensor!");
        return;

    }

    // Build JSON data
    String jsonData = "{";
    jsonData += "\"temperature\":";
    jsonData += String(temperature, 1);
    jsonData += ",\"humidity\":";
    jsonData += String(humidity, 1);
    jsonData += "}";

    Serial.println("Connecting to server...");

    if (client.connect(server, port)) {

        Serial.println("Connected to server.");

        client.println("POST /api/sensor HTTP/1.1");

        client.print("Host: ");
        client.println(server);

        client.println("Content-Type: application/json");

        client.print("Content-Length: ");
        client.println(jsonData.length());

        client.println("Connection: close");

        client.println();

        client.print(jsonData);

        Serial.println("Sensor data sent.");

        Serial.print("Temperature: ");
        Serial.print(temperature);
        Serial.println(" F");

        Serial.print("Humidity: ");
        Serial.print(humidity);
        Serial.println(" %");

        Serial.println(jsonData);

        // Read server response
        unsigned long timeout = millis();

        while ((client.connected() || client.available()) &&
               millis() - timeout < 5000) {

            while (client.available()) {

                String line = client.readStringUntil('\n');

                Serial.println(line);

                timeout = millis();
            }
        }

        client.stop();

        Serial.println("Connection closed.");

    }

    else {

        Serial.println("Connection failed.");

        client.stop();
    }

}

void loop() {

    if (WiFi.status() != WL_CONNECTED) {

        Serial.println("Wi-Fi disconnected. Reconnecting...");

        WiFi.begin(ssid, pass);

        while (WiFi.status() != WL_CONNECTED) {

            delay(1000);

            Serial.println("Connecting to Wi-Fi...");
        }

        Serial.println("Wi-Fi reconnected!");
    }

    if (millis() - previousMillis >= interval) {

        previousMillis = millis();

        sendSensorData();
    }

}
