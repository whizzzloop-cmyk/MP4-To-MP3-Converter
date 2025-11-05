// Simple MP4 to MP3 Converter
// Basic functionality without complex features

let selectedFile = null;
let convertedBlob = null;

// DOM Elements
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const filePreview = document.getElementById('filePreview');
const fileName = document.getElementById('fileName');
const fileSize = document.getElementById('fileSize');
const removeBtn = document.getElementById('removeBtn');
const conversionSettings = document.getElementById('conversionSettings');
const convertBtn = document.getElementById('convertBtn');
const progressSection = document.getElementById('progressSection');
const progressFill = document.getElementById('progressFill');
const progressText = document.getElementById('progressText');
const resultSection = document.getElementById('resultSection');
const audioPreview = document.getElementById('audioPreview');
const downloadBtn = document.getElementById('downloadBtn');
const newConversionBtn = document.getElementById('newConversionBtn');
const qualitySelect = document.getElementById('quality');

// Drag and drop handlers
dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        handleFileSelect(files[0]);
    }
});

// File input handler
fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        handleFileSelect(e.target.files[0]);
    }
});

// Handle file selection
function handleFileSelect(file) {
    if (!file.type.startsWith('video/')) {
        alert('Please select a valid video file');
        return;
    }
    
    const maxSize = 500 * 1024 * 1024; // 500MB
    if (file.size > maxSize) {
        alert('File too large. Maximum 500MB');
        return;
    }
    
    selectedFile = file;
    displayFileInfo(file);
}

// Display file info
function displayFileInfo(file) {
    fileName.textContent = file.name;
    fileSize.textContent = formatFileSize(file.size);
    
    dropZone.style.display = 'none';
    filePreview.style.display = 'block';
    conversionSettings.style.display = 'block';
}

// Format file size
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

// Remove file
removeBtn.addEventListener('click', resetApp);

// Convert button
convertBtn.addEventListener('click', async () => {
    if (!selectedFile) return;
    
    convertBtn.disabled = true;
    conversionSettings.style.display = 'none';
    progressSection.style.display = 'block';
    
    try {
        await convertToMP3(selectedFile);
    } catch (error) {
        console.error('Conversion error:', error);
        alert('Conversion failed: ' + error.message);
        resetApp();
    }
});

// Convert to MP3
async function convertToMP3(file) {
    updateProgress(10, 'Reading file...');
    
    const arrayBuffer = await file.arrayBuffer();
    
    updateProgress(20, 'Decoding audio...');
    
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
    
    updateProgress(40, 'Converting to MP3...');
    
    const channels = audioBuffer.numberOfChannels;
    const sampleRate = audioBuffer.sampleRate;
    const samples = audioBuffer.length;
    
    const leftChannel = audioBuffer.getChannelData(0);
    const rightChannel = channels === 2 ? audioBuffer.getChannelData(1) : leftChannel;
    
    const leftPcm = new Int16Array(samples);
    const rightPcm = new Int16Array(samples);
    
    for (let i = 0; i < samples; i++) {
        leftPcm[i] = Math.max(-32768, Math.min(32767, leftChannel[i] * 32768));
        rightPcm[i] = Math.max(-32768, Math.min(32767, rightChannel[i] * 32768));
    }
    
    updateProgress(50, 'Encoding MP3...');
    
    const bitrate = parseInt(qualitySelect.value);
    const mp3encoder = new lamejs.Mp3Encoder(channels, sampleRate, bitrate);
    const mp3Data = [];
    
    const chunkSize = 1152;
    const totalChunks = Math.ceil(samples / chunkSize);
    
    for (let i = 0; i < samples; i += chunkSize) {
        const leftChunk = leftPcm.subarray(i, i + chunkSize);
        const rightChunk = rightPcm.subarray(i, i + chunkSize);
        
        const mp3buf = mp3encoder.encodeBuffer(leftChunk, rightChunk);
        if (mp3buf.length > 0) {
            mp3Data.push(mp3buf);
        }
        
        const progress = 50 + ((i / samples) * 40);
        updateProgress(progress, `Encoding: ${Math.round((i / samples) * 100)}%`);
    }
    
    const mp3buf = mp3encoder.flush();
    if (mp3buf.length > 0) {
        mp3Data.push(mp3buf);
    }
    
    updateProgress(95, 'Finalizing...');
    
    convertedBlob = new Blob(mp3Data, { type: 'audio/mpeg' });
    
    updateProgress(100, 'Complete!');
    
    setTimeout(showResult, 500);
}

// Update progress
function updateProgress(percent, text) {
    progressFill.style.width = percent + '%';
    progressText.textContent = text;
}

// Show result
function showResult() {
    progressSection.style.display = 'none';
    resultSection.style.display = 'block';
    
    const audioURL = URL.createObjectURL(convertedBlob);
    audioPreview.src = audioURL;
}

// Download MP3
downloadBtn.addEventListener('click', () => {
    if (!convertedBlob) return;
    
    const url = URL.createObjectURL(convertedBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = selectedFile.name.replace(/\.[^/.]+$/, '') + '.mp3';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
});

// New conversion
newConversionBtn.addEventListener('click', resetApp);

// Reset app
function resetApp() {
    selectedFile = null;
    convertedBlob = null;
    fileInput.value = '';
    
    dropZone.style.display = 'block';
    filePreview.style.display = 'none';
    conversionSettings.style.display = 'none';
    progressSection.style.display = 'none';
    resultSection.style.display = 'none';
    
    convertBtn.disabled = false;
    updateProgress(0, 'Processing: 0%');
    
    if (audioPreview.src) {
        URL.revokeObjectURL(audioPreview.src);
        audioPreview.src = '';
    }
}

// Prevent page drag and drop
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => e.preventDefault());

console.log('MP4 to MP3 Converter loaded');
