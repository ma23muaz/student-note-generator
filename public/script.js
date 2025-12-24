// Student Note Generator - Frontend JavaScript (Vercel-Compatible)

let currentNoteType = 'summary';
let noteHistory = JSON.parse(localStorage.getItem('noteHistory')) || [];
let currentGeneratedNotes = '';

// Initialize when page loads
document.addEventListener('DOMContentLoaded', function() {
    setupEventListeners();
    loadRecentNotes();
});

// Setup all event listeners
function setupEventListeners() {
    // File upload click handler
    const uploadBox = document.getElementById('uploadBox');
    const fileInput = document.getElementById('fileInput');
    
    if (uploadBox) {
        uploadBox.addEventListener('click', () => fileInput.click());
    }
    
    if (fileInput) {
        fileInput.addEventListener('change', handleFileUpload);
        
        // Drag and drop for upload
        uploadBox.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadBox.style.borderColor = '#3a0ca3';
            uploadBox.style.background = 'rgba(67, 97, 238, 0.1)';
        });
        
        uploadBox.addEventListener('dragleave', () => {
            uploadBox.style.borderColor = '#4361ee';
            uploadBox.style.background = 'rgba(67, 97, 238, 0.03)';
        });
        
        uploadBox.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadBox.style.borderColor = '#4361ee';
            uploadBox.style.background = 'rgba(67, 97, 238, 0.03)';
            
            if (e.dataTransfer.files.length) {
                fileInput.files = e.dataTransfer.files;
                handleFileUpload();
            }
        });
    }
    
    // Load example data if no history
    if (noteHistory.length === 0) {
        loadExampleHistory();
    }
}

// Handle file upload
function handleFileUpload() {
    const fileInput = document.getElementById('fileInput');
    const uploadBox = document.getElementById('uploadBox');
    
    if (fileInput.files.length > 0) {
        const file = fileInput.files[0];
        const fileName = file.name;
        const fileSize = (file.size / (1024 * 1024)).toFixed(2); // MB
        
        if (fileSize > 10) {
            alert('File size must be less than 10MB');
            return;
        }
        
        uploadBox.innerHTML = `
            <i class="fas fa-check-circle" style="color: #4CAF50;"></i>
            <h4>${fileName}</h4>
            <p>${fileSize} MB • Ready to process</p>
            <button class="btn-secondary" style="margin-top: 10px;" onclick="clearFile()">
                <i class="fas fa-times"></i> Remove
            </button>
        `;
        
        // Clear text area when file is uploaded
        document.getElementById('textInput').value = '';
    }
}

function clearFile() {
    const fileInput = document.getElementById('fileInput');
    const uploadBox = document.getElementById('uploadBox');
    
    fileInput.value = '';
    uploadBox.innerHTML = `
        <i class="fas fa-cloud-upload-alt"></i>
        <h4>Click to Upload or Drag & Drop</h4>
        <p>Supports: PDF, DOCX, TXT, Images (OCR)</p>
    `;
}

// Select note type
function selectOption(type) {
    currentNoteType = type;
    
    // Update active state
    document.querySelectorAll('.option-card').forEach(card => {
        card.classList.remove('active');
    });
    
    event.currentTarget.classList.add('active');
    
    // Update textarea placeholder
    updatePlaceholder(type);
}

function updatePlaceholder(type) {
    const textarea = document.getElementById('textInput');
    const placeholders = {
        summary: "Paste lengthy content for a concise summary...",
        bullet: "Enter content to extract key bullet points...",
        flashcards: "Paste material for Q&A flashcard generation...",
        mindmap: "Enter concepts for mind map structure..."
    };
    
    textarea.placeholder = placeholders[type] || "Paste your study material here...";
}

// Generate notes - UPDATED FOR VERCEL
async function generateNotes() {
    const textInput = document.getElementById('textInput');
    const fileInput = document.getElementById('fileInput');
    const loadingSpinner = document.getElementById('loadingSpinner');
    const outputDisplay = document.getElementById('outputDisplay');
    
    let content = textInput.value.trim();
    const file = fileInput.files[0];
    
    // Check if we have input
    if (!content && !file) {
        alert('Please enter text or upload a file!');
        return;
    }
    
    // Show loading
    loadingSpinner.style.display = 'block';
    outputDisplay.innerHTML = '';
    
    try {
        // If file is uploaded, simulate processing
        if (file) {
            content = `[Content from: ${file.name}]\n\nThis is simulated text extraction. In a real app, you would use:\n- pdf-parse for PDFs\n- mammoth.js for DOCX\n- Tesseract.js for images\n\nSample content for processing...`;
        }
        
        // Check if content is too short
        if (content.length < 20) {
            throw new Error('Please provide more content (at least 20 characters)');
        }
        
        // VERCEL API CALL - UPDATED
        console.log('Sending request to Vercel API...');
        const response = await fetch('/api/generate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                text: content,
                noteType: currentNoteType
            })
        });
        
        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (!data.success) {
            throw new Error(data.error || 'Failed to generate notes');
        }
        
        // Display notes
        displayGeneratedNotes(data.notes);
        
        // Save to history
        saveToHistory(content.substring(0, 100), data.notes, currentNoteType);
        
        currentGeneratedNotes = data.notes;
        
    } catch (error) {
        console.error('Error:', error);
        
        // Fallback to local processing if API fails
        console.log('API failed, using local processing...');
        const notes = processContentLocally(content, currentNoteType);
        displayGeneratedNotes(notes);
        saveToHistory(content.substring(0, 100), notes, currentNoteType);
        currentGeneratedNotes = notes;
        
        // Show warning
        outputDisplay.innerHTML += `
            <div class="success-message" style="background: #fff3cd; border-color: #ffc107; color: #856404;">
                <i class="fas fa-exclamation-triangle"></i>
                Using local processing mode. API connection failed: ${error.message}
            </div>
        `;
    } finally {
        loadingSpinner.style.display = 'none';
    }
}

// Local fallback processing (if API fails)
function processContentLocally(content, type) {
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 10);
    const words = content.split(/\s+/).filter(w => w.length > 3);
    
    switch(type) {
        case 'summary':
            return generateSummary(content, sentences);
        case 'bullet':
            return generateBulletPoints(sentences);
        case 'flashcards':
            return generateFlashcards(sentences, words);
        case 'mindmap':
            return generateMindMap(content, words);
        default:
            return generateSummary(content, sentences);
    }
}

function generateSummary(content, sentences) {
    const summary = sentences.slice(0, 5).join('. ') + (sentences.length > 5 ? '...' : '');
    const keyPoints = sentences.slice(0, 3).map(s => s.trim());
    
    return `
        <div class="generated-note">
            <h4><i class="fas fa-file-alt"></i> Summary</h4>
            <p>${summary}</p>
            <div class="mt-20">
                <h5><i class="fas fa-key"></i> Key Points:</h5>
                <ul>
                    ${keyPoints.map(point => `<li>${point}</li>`).join('')}
                </ul>
            </div>
            <div class="success-message mt-20">
                <i class="fas fa-check-circle"></i> Summary generated successfully!
            </div>
        </div>
    `;
}

function generateBulletPoints(sentences) {
    const bullets = sentences.slice(0, 8);
    
    return `
        <div class="generated-note">
            <h4><i class="fas fa-list"></i> Bullet Points</h4>
            <ul>
                ${bullets.map(sentence => `<li>${sentence.trim()}</li>`).join('')}
            </ul>
            <p><strong>Total Points:</strong> ${bullets.length}</p>
            <div class="success-message mt-20">
                <i class="fas fa-check-circle"></i> Bullet points extracted successfully!
            </div>
        </div>
    `;
}

function generateFlashcards(sentences, words) {
    const uniqueWords = [...new Set(words)].slice(0, 6);
    
    const flashcards = uniqueWords.map((word, index) => `
        <div class="flashcard">
            <div class="flashcard-question">Q${index + 1}: What is "${word}"?</div>
            <div class="flashcard-answer">A${index + 1}: ${generateDefinition(word, sentences)}</div>
        </div>
    `).join('');
    
    return `
        <div class="generated-note">
            <h4><i class="fas fa-layer-group"></i> Flashcards</h4>
            ${flashcards}
            <div class="success-message mt-20">
                <i class="fas fa-check-circle"></i> ${uniqueWords.length} flashcards generated!
            </div>
        </div>
    `;
}

function generateDefinition(word, sentences) {
    const relevantSentence = sentences.find(s => 
        s.toLowerCase().includes(word.toLowerCase())
    ) || 'Important concept related to the topic.';
    
    return relevantSentence.substring(0, 100) + '...';
}

function generateMindMap(content, words) {
    const uniqueWords = [...new Set(words)].slice(0, 8);
    const mainTopic = uniqueWords[0] || 'Main Topic';
    const subtopics = uniqueWords.slice(1, 5);
    
    return `
        <div class="generated-note">
            <h4><i class="fas fa-project-diagram"></i> Mind Map</h4>
            <div style="text-align: center; margin: 20px 0;">
                <div style="background: #4361ee; color: white; padding: 15px; border-radius: 10px; display: inline-block; font-weight: bold;">
                    ${mainTopic}
                </div>
            </div>
            <div style="display: flex; flex-wrap: wrap; gap: 10px; justify-content: center;">
                ${subtopics.map(topic => `
                    <div style="background: #e0e7ff; padding: 10px 15px; border-radius: 8px; border: 2px solid #b3d4fc;">
                        ${topic}
                        <div style="font-size: 0.9em; color: #666; margin-top: 5px;">
                            → Related detail 1<br>
                            → Related detail 2
                        </div>
                    </div>
                `).join('')}
            </div>
            <div class="success-message mt-20">
                <i class="fas fa-check-circle"></i> Mind map structure created!
            </div>
        </div>
    `;
}

// Display generated notes
function displayGeneratedNotes(notesHTML) {
    const outputDisplay = document.getElementById('outputDisplay');
    outputDisplay.innerHTML = notesHTML;
}

// Save notes to history
function saveToHistory(title, content, type) {
    const note = {
        id: Date.now(),
        title: title.length > 50 ? title.substring(0, 50) + '...' : title,
        content: content.substring(0, 200) + (content.length > 200 ? '...' : ''),
        type: type,
        date: new Date().toLocaleDateString(),
        fullContent: content
    };
    
    noteHistory.unshift(note);
    
    // Keep only last 20 notes
    if (noteHistory.length > 20) {
        noteHistory.pop();
    }
    
    localStorage.setItem('noteHistory', JSON.stringify(noteHistory));
    loadRecentNotes();
}

// Load recent notes
function loadRecentNotes() {
    const notesGrid = document.getElementById('notesGrid');
    
    if (!notesGrid) return;
    
    if (noteHistory.length === 0) {
        notesGrid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #999;">
                <i class="fas fa-history" style="font-size: 3rem;"></i>
                <h4>No notes yet</h4>
                <p>Generate your first notes to see them here!</p>
            </div>
        `;
        return;
    }
    
    notesGrid.innerHTML = noteHistory.slice(0, 6).map(note => `
        <div class="note-card" onclick="loadNote(${note.id})">
            <h4>${note.title}</h4>
            <p>${note.content}</p>
            <div class="note-meta">
                <span class="note-type">${note.type}</span>
                <span class="note-date">${note.date}</span>
            </div>
        </div>
    `).join('');
}

function loadNote(id) {
    const note = noteHistory.find(n => n.id === id);
    if (note) {
        document.getElementById('textInput').value = note.title + '...';
        displayGeneratedNotes(note.fullContent || note.content);
        alert('Note loaded! Click "Generate Notes" to recreate.');
    }
}

// Load example history for first-time users
function loadExampleHistory() {
    noteHistory = [
        {
            id: 1,
            title: "Photosynthesis Summary",
            content: "Photosynthesis converts light energy to chemical energy...",
            type: "summary",
            date: "Today",
            fullContent: "<div class='generated-note'><h4>Photosynthesis Summary</h4><p>Photosynthesis is the process by which plants convert light energy into chemical energy in the form of glucose.</p></div>"
        },
        {
            id: 2,
            title: "French Revolution Key Events",
            content: "• 1789: Storming of the Bastille • 1793: Reign of Terror...",
            type: "bullet",
            date: "Today",
            fullContent: "<div class='generated-note'><h4>French Revolution Bullet Points</h4><ul><li>1789: Storming of the Bastille</li><li>1793: Reign of Terror begins</li></ul></div>"
        }
    ];
    localStorage.setItem('noteHistory', JSON.stringify(noteHistory));
}

// Utility functions
function clearInput() {
    document.getElementById('textInput').value = '';
    clearFile();
}

function loadExample() {
    const examples = {
        summary: `Photosynthesis is the process used by plants, algae and certain bacteria to harness energy from sunlight and turn it into chemical energy. Here, we describe the general principles of photosynthesis and highlight how scientists are studying this natural process to help develop clean fuels and sources of renewable energy. There are two types of photosynthetic processes: oxygenic photosynthesis and anoxygenic photosynthesis.`,
        
        bullet: `The French Revolution (1789-1799) was a period of radical social and political upheaval in France:
        - 1789: Estates-General convened, Tennis Court Oath, Storming of the Bastille
        - 1792: France declared a republic, Louis XVI executed
        - 1793-1794: Reign of Terror led by Robespierre
        - 1799: Napoleon Bonaparte seized power in a coup`,
        
        flashcards: `Newton's Laws of Motion:
        1. An object at rest stays at rest, and an object in motion stays in motion unless acted upon by an external force.
        2. Force equals mass times acceleration (F=ma).
        3. For every action, there is an equal and opposite reaction.`,
        
        mindmap: `Machine Learning Concepts:
        Supervised Learning: Regression, Classification
        Unsupervised Learning: Clustering, Dimensionality Reduction
        Reinforcement Learning: Q-Learning, Policy Gradients
        Deep Learning: Neural Networks, CNN, RNN`
    };
    
    document.getElementById('textInput').value = examples[currentNoteType] || examples.summary;
}

function copyToClipboard() {
    const outputText = document.getElementById('outputDisplay').innerText;
    
    if (!outputText || outputText.includes('Your Notes Will Appear Here')) {
        alert('Please generate notes first!');
        return;
    }
    
    navigator.clipboard.writeText(outputText).then(() => {
        alert('Notes copied to clipboard!');
    });
}

function downloadNotes() {
    const outputText = document.getElementById('outputDisplay').innerText;
    
    if (!outputText || outputText.includes('Your Notes Will Appear Here')) {
        alert('Please generate notes first!');
        return;
    }
    
    const blob = new Blob([outputText], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studynotes-${new Date().getTime()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    
    alert('Notes downloaded as text file!');
}

function shareNotes() {
    if (navigator.share) {
        navigator.share({
            title: 'Study Notes',
            text: 'Check out these notes I generated with StudyNotes AI!',
            url: window.location.href
        });
    } else {
        copyToClipboard();
    }
}

function login() {
    alert('Login feature would be implemented with backend authentication.');
}

function startTutorial() {
    alert('Welcome to StudyNotes AI!\n\n1. Paste your study material or upload a file\n2. Select note type (Summary, Bullet Points, etc.)\n3. Click "Generate Notes"\n4. Save, share, or download your notes!\n\nTry the "Load Example" button to see how it works!');
}

// Test Vercel API connection
async function testVercelAPI() {
    try {
        const response = await fetch('/api/health');
        if (response.ok) {
            console.log('✅ Vercel API is connected');
            return true;
        }
    } catch (error) {
        console.log('❌ Vercel API connection failed');
    }
    return false;
}

// Run API test on load
window.addEventListener('load', () => {
    setTimeout(testVercelAPI, 1000);
});