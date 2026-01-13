// DOM Elements
const seatGrid = document.getElementById('seatGrid');
const fileInput = document.getElementById('csvFile');
const fileNameDisplay = document.getElementById('fileName');
const startBtn = document.getElementById('startBtn');
const tooltip = document.getElementById('tooltip');

// State
let students = []; // { name, like: [], dislike: [] }
let isProcessing = false;

// Initialization
function init() {
    createEmptySeats();
    
    // Event Listeners
    fileInput.addEventListener('change', handleFileUpload);
    startBtn.addEventListener('click', startAssignment);
    
    // Tooltip logic
    document.addEventListener('mousemove', (e) => {
        if (tooltip.classList.contains('hidden')) return;
        tooltip.style.left = `${e.clientX + 15}px`;
        tooltip.style.top = `${e.clientY + 15}px`;
    });
}

// 1. Create 30 Empty Seats
function createEmptySeats() {
    seatGrid.innerHTML = '';
    for (let i = 0; i < 30; i++) {
        const seat = document.createElement('div');
        seat.classList.add('seat');
        seat.dataset.index = i;
        seat.textContent = '?';
        
        // Tooltip events
        seat.addEventListener('mouseenter', (e) => showTooltip(e, i));
        seat.addEventListener('mouseleave', hideTooltip);
        
        seatGrid.appendChild(seat);
    }
}

// 2. CSV File Handler
function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    fileNameDisplay.textContent = file.name;

    const reader = new FileReader();
    reader.onload = (e) => {
        const text = e.target.result;
        parseCSV(text);
    };
    reader.readAsText(file, 'UTF-8'); // EUC-KR might be needed for some Windows files, but modern is UTF-8
}

function parseCSV(text) {
    const lines = text.split('\n');
    const parsedData = [];
    
    // Skip header (index 0) if it contains '이름'
    let startIndex = 0;
    if (lines[0].includes('이름')) startIndex = 1;

    for (let i = startIndex; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const [name, likeStr, dislikeStr] = line.split(',');
        
        if (name) {
            parsedData.push({
                name: name.trim(),
                like: likeStr ? likeStr.split('/').map(s => s.trim()) : [],
                dislike: dislikeStr ? dislikeStr.split('/').map(s => s.trim()) : []
            });
        }
    }

    students = parsedData;
    console.log('Loaded Students:', students);

    if (students.length > 30) {
        alert('학생 수가 30명을 초과했습니다!');
        startBtn.disabled = true;
    } else if (students.length === 0) {
        alert('학생 데이터가 없습니다.');
        startBtn.disabled = true;
    } else {
        startBtn.disabled = false;
        alert(`${students.length}명의 학생 데이터가 로드되었습니다.`);
    }
}

// 3. Algorithm: Simulated Annealing (Simplified)
function runOptimization() {
    // Fill empty seats if students < 30
    let currentSeats = [...students];
    while (currentSeats.length < 30) {
        currentSeats.push({ name: '빈자리', like: [], dislike: [] });
    }

    // Initial shuffle
    shuffleArray(currentSeats);

    // Optimization loop
    // This is a simple hill climbing / random walk approach for demo
    // In a real rigorous version, we'd use temperature cooling
    let bestSeats = [...currentSeats];
    let bestScore = calculateScore(bestSeats);

    const iterations = 20000;
    for (let i = 0; i < iterations; i++) {
        // Swap two random indices
        const idx1 = Math.floor(Math.random() * 30);
        const idx2 = Math.floor(Math.random() * 30);

        // Swap in temp array
        const tempSeats = [...bestSeats];
        [tempSeats[idx1], tempSeats[idx2]] = [tempSeats[idx2], tempSeats[idx1]];

        const newScore = calculateScore(tempSeats);
        
        // If better, keep it
        if (newScore > bestScore) {
            bestSeats = tempSeats;
            bestScore = newScore;
        } 
        // If worse, accept with small probability (not implemented for speed/simplicity here, strict climbing)
    }

    return bestSeats;
}

function calculateScore(seats) {
    let score = 0;
    const rows = 5;
    const cols = 6;

    for (let i = 0; i < seats.length; i++) {
        const student = seats[i];
        if (!student.name || student.name === '빈자리') continue;

        // Get neighbors (up, down, left, right)
        const neighbors = getNeighbors(i, rows, cols);

        neighbors.forEach(nIdx => {
            const neighbor = seats[nIdx];
            if (!neighbor || neighbor.name === '빈자리') return;

            // Check preferences
            if (student.like.includes(neighbor.name)) score += 10;
            if (student.dislike.includes(neighbor.name)) score -= 50; // High penalty for dislike
        });
    }
    return score;
}

function getNeighbors(index, rows, cols) {
    const r = Math.floor(index / cols);
    const c = index % cols;
    const neighbors = [];

    // Up
    if (r > 0) neighbors.push((r - 1) * cols + c);
    // Down
    if (r < rows - 1) neighbors.push((r + 1) * cols + c);
    // Left
    if (c > 0) neighbors.push(r * cols + (c - 1));
    // Right
    if (c < cols - 1) neighbors.push(r * cols + (c + 1));

    return neighbors;
}

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

// 4. Animation & Execution logic
async function startAssignment() {
    if (isProcessing) return;
    if (students.length === 0) {
        alert('먼저 CSV 파일을 업로드해주세요.');
        return;
    }

    isProcessing = true;
    startBtn.disabled = true;
    
    // Clear previous
    createEmptySeats();

    // Run Algorithm
    const optimizedSeats = runOptimization();
    console.log('Optimized Result:', optimizedSeats);

    // TODO: Sound Effects play here (need user interaction policy check, but click covers it)
    playSound('start');

    // Reveal Animation
    const seatDivs = document.querySelectorAll('.seat');
    
    for (let i = 0; i < 30; i++) {
        const finalStudent = optimizedSeats[i];
        const seatDiv = seatDivs[i];
        
        // Roulette effect for this seat
        await runRoulette(seatDiv, finalStudent, i);
        
        // Setup tooltip data after animation
        if (finalStudent.name !== '빈자리') {
            seatDiv.dataset.name = finalStudent.name;
            seatDiv.dataset.like = finalStudent.like.join(', ');
            seatDiv.dataset.dislike = finalStudent.dislike.join(', ');
            seatDiv.classList.add('filled');
        }
    }

    playSound('finish');
    isProcessing = false;
    startBtn.disabled = false;
    startBtn.textContent = '다시 배치하기';
}

function runRoulette(element, finalStudent, index) {
    return new Promise((resolve) => {
        let count = 0;
        const maxCount = 10; // Number of flickers before stopping
        const speed = 50; // ms

        const interval = setInterval(() => {
            // Show random names during roulette
            const randomName = students[Math.floor(Math.random() * students.length)].name;
            element.textContent = randomName;
            
            // Highlight effect
            element.style.backgroundColor = count % 2 === 0 ? '#FFE66D' : '#fff';

            count++;
            if (count >= maxCount) {
                clearInterval(interval);
                element.textContent = finalStudent.name;
                element.style.backgroundColor = ''; // Reset
                
                // Pop effect
                element.animate([
                    { transform: 'scale(1)' },
                    { transform: 'scale(1.2)' },
                    { transform: 'scale(1)' }
                ], { duration: 200 });
                
                playSound('tick');
                resolve();
            }
        }, speed);
    });
}

// 5. Tooltip & Sound
function showTooltip(e, index) {
    const seat = e.target;
    const name = seat.dataset.name;
    if (!name) return;

    const like = seat.dataset.like || '없음';
    const dislike = seat.dataset.dislike || '없음';

    tooltip.innerHTML = `
        <h3>${name}</h3>
        <p>😍 선호: ${like}</p>
        <p>😱 기피: ${dislike}</p>
    `;
    tooltip.classList.remove('hidden');
}

function hideTooltip() {
    tooltip.classList.add('hidden');
}

// Simple synth sounds for prototype (no external files needed)
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(type) {
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    if (type === 'tick') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(300, audioCtx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.1);
    } else if (type === 'start') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(400, audioCtx.currentTime);
        osc.frequency.linearRampToValueAtTime(600, audioCtx.currentTime + 0.5);
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.5);
    } else if (type === 'finish') {
        // Major chord
        const freqs = [523.25, 659.25, 783.99]; // C Major
        freqs.forEach(f => {
            const o = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            o.connect(g);
            g.connect(audioCtx.destination);
            o.frequency.value = f;
            g.gain.setValueAtTime(0.1, audioCtx.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1);
            o.start();
            o.stop(audioCtx.currentTime + 1);
        });
    }
}

// Start
init();
