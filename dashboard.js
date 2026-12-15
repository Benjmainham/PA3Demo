
let hourlyChart;
let temperatureChart;
let dynamicChart;

async function loadStaticCharts() {
    try {
        const response = await fetch("/api/static-visualizations");

        if (!response.ok) {
            throw new Error("Failed to load static chart data");
        }

        const data = await response.json();

        // Static visualization 1: hourly average temperature
        hourlyChart = new Chart(
            document.getElementById("hourlyChart"),
            {
                type: "bar",
                data: {
                    labels: data.hourly.map(item => item.hour),
                    datasets: [{
                        label: "Average Temperature (°F)",
                        data: data.hourly.map(
                            item => Number(item.avg_temperature)
                        ),
                        backgroundColor: "#f97316"
                    }]
                },
                options: {
                    responsive: true,
                    scales: {
                        y: {
                            title: {
                                display: true,
                                text: "Temperature (°F)"
                            }
                        },
                        x: {
                            title: {
                                display: true,
                                text: "Hour"
                            }
                        }
                    }
                }
            }
        );

        // Static visualization 2: temperature over time
        temperatureChart = new Chart(
            document.getElementById("temperatureChart"),
            {
                type: "line",
                data: {
                    labels: data.readings.map(item =>
                        new Date(item.recorded_at).toLocaleTimeString()
                    ),
                    datasets: [{
                        label: "Temperature (°F)",
                        data: data.readings.map(
                            item => Number(item.temperature)
                        ),
                        borderColor: "#2563eb",
                        backgroundColor: "#93c5fd",
                        tension: 0.2
                    }]
                },
                options: {
                    responsive: true,
                    scales: {
                        y: {
                            title: {
                                display: true,
                                text: "Temperature (°F)"
                            }
                        },
                        x: {
                            title: {
                                display: true,
                                text: "Recorded Time"
                            }
                        }
                    }
                }
            }
        );

    } catch (error) {
        console.error(error);
    }
}

// Dynamic visualization: changes based on user input
async function loadDynamicChart() {
    const metric = document.getElementById("metric").value;
    const range = document.getElementById("range").value;

    const status = document.getElementById("chartStatus");

    status.textContent = "Loading selected data...";

    try {
        const response = await fetch(
            `/api/dynamic-visualization?range=${range}&metric=${metric}`
        );

        if (!response.ok) {
            throw new Error("Failed to load dynamic data");
        }

        const data = await response.json();

        const labels = data.readings.map(item =>
            new Date(item.recorded_at).toLocaleTimeString()
        );

        const values = data.readings.map(item =>
            Number(item[metric])
        );

        const label = metric === "temperature"
            ? "Temperature (°F)"
            : "Humidity (%)";

        if (dynamicChart) {
            dynamicChart.destroy();
        }

        dynamicChart = new Chart(
            document.getElementById("dynamicChart"),
            {
                type: "line",
                data: {
                    labels: labels,
                    datasets: [{
                        label: label,
                        data: values,
                        borderColor: metric === "temperature"
                            ? "#f97316"
                            : "#16a34a",
                        backgroundColor: metric === "temperature"
                            ? "#fed7aa"
                            : "#bbf7d0",
                        tension: 0.2
                    }]
                },
                options: {
                    responsive: true,
                    scales: {
                        y: {
                            title: {
                                display: true,
                                text: label
                            }
                        },
                        x: {
                            title: {
                                display: true,
                                text: "Recorded Time"
                            }
                        }
                    }
                }
            }
        );

        status.textContent =
            `Showing ${values.length} readings for ${range}.`;

    } catch (error) {
        console.error(error);
        status.textContent = "Could not load the selected data.";
    }
}

document.getElementById("updateChart").addEventListener(
    "click",
    loadDynamicChart
);

loadStaticCharts();
loadDynamicChart();
