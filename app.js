// URL for the Teachable Machine model
const URL = "./my-model/";

let model, webcam, maxPredictions;
let isPlaying = false; 
let loopRequest;

// A simple database for food and calorie values
const foodDatabase = {
    "Healthy": 250, 
    "Unhealthy": 600,
};

// A helper function to reset the UI
function resetUI() {
    document.getElementById("webcam-container").innerHTML = "";
    document.getElementById("label-container").innerHTML = "";
    document.getElementById("capture-container").innerHTML = "";
}

// Function to start the webcam and prediction loop
async function init() {
    if (isPlaying) return;
    
    resetUI();

    const modelURL = URL + "model.json";
    const metadataURL = URL + "metadata.json";

    model = await tmImage.load(modelURL, metadataURL);
    maxPredictions = model.getTotalClasses();

    const flip = true;
    webcam = new tmImage.Webcam(400, 300, flip);
    await webcam.setup();
    await webcam.play();
    isPlaying = true;
    
    document.getElementById("webcam-container").appendChild(webcam.canvas);
    for (let i = 0; i < maxPredictions; i++) {
        document.getElementById("label-container").appendChild(document.createElement("div"));
    }

    loop();
}

// Function to stop the webcam and prediction loop
async function stop() {
    if (!isPlaying) return;
    
    webcam.stop();
    window.cancelAnimationFrame(loopRequest);
    isPlaying = false;
    
    resetUI();
}

// Main prediction loop
async function loop() {
    webcam.update();
    await predict();
    loopRequest = window.requestAnimationFrame(loop);
}

// Function to make a prediction on the current webcam frame
async function predict() {
    const prediction = await model.predict(webcam.canvas);
    const labelContainer = document.getElementById("label-container");

    for (let i = 0; i < maxPredictions; i++) {
        const foodName = prediction[i].className;
        const probability = prediction[i].probability.toFixed(2);
        
        const calories = foodDatabase[foodName] || "N/A";

        const classPrediction = `${foodName}: ${probability} | Calories: ${calories}`;
        labelContainer.childNodes[i].innerHTML = classPrediction;
    }
}

// Function to toggle between light and dark themes
function toggleTheme() {
    const body = document.body;
    const toggleIcon = document.querySelector('#theme-toggle i');
    body.classList.toggle('dark-theme');
    
    if (body.classList.contains('dark-theme')) {
        toggleIcon.classList.remove('fa-sun');
        toggleIcon.classList.add('fa-moon');
        localStorage.setItem('theme', 'dark');
    } else {
        toggleIcon.classList.remove('fa-moon');
        toggleIcon.classList.add('fa-sun');
        localStorage.setItem('theme', 'light');
    }
}

// Check for saved theme preference on load
window.onload = () => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-theme');
        const toggleIcon = document.querySelector('#theme-toggle i');
        if (toggleIcon) {
            toggleIcon.classList.remove('fa-sun');
            toggleIcon.classList.add('fa-moon');
        }
    }
};

// Function to capture and download the image with the tag
async function capture() {
    if (!isPlaying) {
        alert("Please start the webcam detection first!");
        return;
    }
    
    // Get the top prediction
    const prediction = await model.predict(webcam.canvas);
    let topPrediction = prediction[0];
    for (let i = 1; i < maxPredictions; i++) {
        if (prediction[i].probability > topPrediction.probability) {
            topPrediction = prediction[i];
        }
    }
    
    const foodName = topPrediction.className;
    const probability = (topPrediction.probability * 100).toFixed(2);
    const calories = foodDatabase[foodName] || "N/A";
    
    // Create a temporary canvas to draw the image and tag
    const tempCanvas = document.createElement('canvas');
    const ctx = tempCanvas.getContext('2d');
    
    tempCanvas.width = webcam.canvas.width;
    tempCanvas.height = webcam.canvas.height;
    
    // Draw the webcam image onto the temporary canvas
    ctx.drawImage(webcam.canvas, 0, 0);
    
    // Set font styles for the tag
    ctx.font = '24px Arial';
    ctx.fillStyle = 'white';
    ctx.strokeStyle = 'black';
    ctx.lineWidth = 4;
    
    const tagText = `${foodName} - ${calories} Cal`;
    const textWidth = ctx.measureText(tagText).width;
    const textX = (tempCanvas.width - textWidth) / 2;
    const textY = tempCanvas.height - 20;
    
    // Draw the text stroke (outline) and then the fill
    ctx.strokeText(tagText, textX, textY);
    ctx.fillText(tagText, textX, textY);
    
    // Create a link to download the canvas content
    const link = document.createElement('a');
    link.download = `food_detection_${foodName}.png`;
    link.href = tempCanvas.toDataURL('image/png');
    
    // Programmatically click the link to trigger the download
    link.click();
}