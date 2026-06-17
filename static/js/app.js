// ================= INITIAL DATA & STATE =================
let academicState = {
    completedTopics: {}, // stores topicId: true/false
    quizScores: {
        totalQuestions: 0,
        correctAnswers: 0
    },
    streak: 5,
    activeSubject: 'Mathematics'
};

let releaseNotes = [];
let currentQuizQuestions = [];
let currentQuestionIndex = 0;
let quizScore = 0;
let quizTimerInterval = null;
let quizSeconds = 0;

// All topics list for progress counts (total 14 topics)
const ALL_TOPIC_IDS = [
    'math-1', 'math-2', 'math-3', 'math-4',
    'phys-1', 'phys-2', 'phys-3', 'phys-4',
    'chem-1', 'chem-2', 'chem-3',
    'cs-1', 'cs-2', 'cs-3'
];

const TOPICS_BY_SUBJECT = {
    'Mathematics': ['math-1', 'math-2', 'math-3', 'math-4'],
    'Physics': ['phys-1', 'phys-2', 'phys-3', 'phys-4'],
    'Chemistry': ['chem-1', 'chem-2', 'chem-3'],
    'Computer Science': ['cs-1', 'cs-2', 'cs-3']
};

// ================= INITIALIZATION =================
document.addEventListener('DOMContentLoaded', () => {
    loadState();
    updateDateDisplay();
    initSubjectAccordion();
    initTopicToggle();
    fetchReleaseNotes();
    initQuizEvents();
    initCalculatorHistory();
    
    // Set active subject initially
    setSubjectActive(academicState.activeSubject);
    
    // Dynamic greeting
    updateGreeting();
});

// Update Date/Greeting
function updateDateDisplay() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const dateStr = new Date().toLocaleDateString('en-US', options);
    document.getElementById('currentDateDisplay').textContent = dateStr;
}

function updateGreeting() {
    const hours = new Date().getHours();
    let greeting = "Good Morning, Scholar!";
    if (hours >= 12 && hours < 17) {
        greeting = "Good Afternoon, Scholar!";
    } else if (hours >= 17 || hours < 4) {
        greeting = "Good Evening, Scholar!";
    }
    document.getElementById('welcomeGreeting').textContent = greeting;
}

// ================= ACADEMIC PROGRESS LOGIC =================
function loadState() {
    const stored = localStorage.getItem('scholarsync_state');
    if (stored) {
        try {
            const parsed = JSON.parse(stored);
            academicState = { ...academicState, ...parsed };
        } catch (e) {
            console.error("Error loading localStorage state:", e);
        }
    }
    
    // Set completed topics classes in UI
    ALL_TOPIC_IDS.forEach(id => {
        const item = document.querySelector(`[data-topic-id="${id}"]`);
        if (item) {
            if (academicState.completedTopics[id]) {
                item.classList.add('completed');
                item.querySelector('.topic-status-check i').className = 'fa-solid fa-circle-check';
            } else {
                item.classList.remove('completed');
                item.querySelector('.topic-status-check i').className = 'fa-regular fa-circle';
            }
        }
    });

    updateProgressUI();
}

function saveState() {
    localStorage.setItem('scholarsync_state', JSON.stringify(academicState));
}

function updateProgressUI() {
    // Subject progress bars
    let totalCompleted = 0;
    
    Object.keys(TOPICS_BY_SUBJECT).forEach(subject => {
        const topics = TOPICS_BY_SUBJECT[subject];
        const completedCount = topics.reduce((acc, tid) => acc + (academicState.completedTopics[tid] ? 1 : 0), 0);
        totalCompleted += completedCount;
        
        const percent = Math.round((completedCount / topics.length) * 100);
        
        // Update subject sidebar progress elements
        const card = document.querySelector(`.subject-card[data-subject="${subject}"]`);
        if (card) {
            card.querySelector('.subject-progress-text').textContent = `${percent}%`;
            card.querySelector('.subject-progress-bar').style.width = `${percent}%`;
        }
    });

    // Metric cards
    const overallPercent = Math.round((totalCompleted / ALL_TOPIC_IDS.length) * 100);
    document.getElementById('overallProgressVal').textContent = `${overallPercent}%`;
    document.getElementById('completedCountVal').textContent = `${totalCompleted}/${ALL_TOPIC_IDS.length}`;
    
    // Quiz Score
    const qCorrect = academicState.quizScores.correctAnswers;
    const qTotal = academicState.quizScores.totalQuestions;
    const qAcc = qTotal > 0 ? Math.round((qCorrect / qTotal) * 100) : 0;
    document.getElementById('quizScoreVal').textContent = qTotal > 0 ? `${qCorrect}/${qTotal} (${qAcc}%)` : '0/0';

    // Streak
    document.getElementById('streakCounter').textContent = `${academicState.streak} Days`;
}

function initSubjectAccordion() {
    const cards = document.querySelectorAll('.subject-card');
    cards.forEach(card => {
        card.addEventListener('click', (e) => {
            // Prevent toggling if checking the list
            if (e.target.closest('.topic-list')) return;

            const subjectName = card.getAttribute('data-subject');
            setSubjectActive(subjectName);
        });
    });
}

function setSubjectActive(subjectName) {
    academicState.activeSubject = subjectName;
    saveState();

    document.querySelectorAll('.subject-card').forEach(c => {
        if (c.getAttribute('data-subject') === subjectName) {
            c.classList.add('active');
        } else {
            c.classList.remove('active');
        }
    });

    // Update Quiz subject display
    document.getElementById('activeQuizSubject').textContent = subjectName;
    document.getElementById('startBtnSubject').textContent = subjectName;

    // Reset current quiz if in progress, to match new subject
    if (!document.getElementById('quizActiveScreen').classList.contains('hidden')) {
        resetQuizView();
    }
}

function initTopicToggle() {
    const topicItems = document.querySelectorAll('.topic-item');
    topicItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.stopPropagation(); // Stop trigger subject activation click
            const id = item.getAttribute('data-topic-id');
            const isCompleted = !academicState.completedTopics[id];
            
            academicState.completedTopics[id] = isCompleted;
            
            // Toggle visual class
            if (isCompleted) {
                item.classList.add('completed');
                item.querySelector('.topic-status-check i').className = 'fa-solid fa-circle-check';
            } else {
                item.classList.remove('completed');
                item.querySelector('.topic-status-check i').className = 'fa-regular fa-circle';
            }

            // Streak updates (just a small reward simulation)
            if (isCompleted) {
                // If this is the first completion today, we could increment. For now, simulate streak increase.
            }

            saveState();
            updateProgressUI();
        });
    });
}

// ================= BIGQUERY RELEASE NOTES FEED =================
function fetchReleaseNotes() {
    const container = document.getElementById('releaseNotesFeed');
    
    fetch('/api/release-notes')
        .then(res => res.json())
        .then(data => {
            if (data.error) {
                container.innerHTML = `<div class="empty-state"><i class="fa-solid fa-triangle-exclamation"></i><p>${data.error}</p></div>`;
                return;
            }
            releaseNotes = data.entries || [];
            renderReleaseNotes(releaseNotes);
            
            // Hook search and filters
            document.getElementById('feedSearch').addEventListener('input', filterFeed);
            document.getElementById('feedFilter').addEventListener('change', filterFeed);
        })
        .catch(err => {
            console.error("Error fetching release notes:", err);
            container.innerHTML = `<div class="empty-state"><i class="fa-solid fa-triangle-exclamation"></i><p>Failed to connect to the feed service. Check server logs.</p></div>`;
        });
}

function renderReleaseNotes(entries) {
    const container = document.getElementById('releaseNotesFeed');
    container.innerHTML = '';
    
    if (entries.length === 0) {
        container.innerHTML = `<div class="empty-state"><i class="fa-solid fa-folder-open"></i><p>No matching release notes found.</p></div>`;
        return;
    }

    // Since our backend returns release notes, we group them by Date
    // Note: entries list is chronological or reverse-chronological, grouped already in atom XML.
    // Let's create date blocks
    entries.forEach(entry => {
        const groupDiv = document.createElement('div');
        groupDiv.className = 'release-day-group';
        
        const header = document.createElement('div');
        header.className = 'release-date-header';
        header.innerHTML = `<i class="fa-regular fa-calendar"></i> ${entry.title}`;
        groupDiv.appendChild(header);

        let itemsCount = 0;
        
        entry.items.forEach(item => {
            itemsCount++;
            
            const card = document.createElement('div');
            card.className = 'release-entry-card';
            
            const cardTop = document.createElement('div');
            cardTop.className = 'release-card-top';
            
            const badge = document.createElement('span');
            badge.className = `release-badge ${item.type}`;
            badge.textContent = item.type;
            cardTop.appendChild(badge);
            
            if (entry.link) {
                const link = document.createElement('a');
                link.className = 'release-source-link';
                link.href = entry.link;
                link.target = '_blank';
                link.innerHTML = `Official Doc <i class="fa-solid fa-arrow-up-right-from-square"></i>`;
                cardTop.appendChild(link);
            }
            
            card.appendChild(cardTop);
            
            const body = document.createElement('div');
            body.className = 'release-body';
            body.innerHTML = item.content;
            card.appendChild(body);
            
            groupDiv.appendChild(card);
        });
        
        if (itemsCount > 0) {
            container.appendChild(groupDiv);
        }
    });
}

function filterFeed() {
    const searchVal = document.getElementById('feedSearch').value.toLowerCase();
    const typeVal = document.getElementById('feedFilter').value;
    
    // Deep clone and filter
    const filtered = releaseNotes.map(entry => {
        const matchedItems = entry.items.filter(item => {
            const matchesSearch = item.content.toLowerCase().includes(searchVal) || entry.title.toLowerCase().includes(searchVal);
            const matchesType = (typeVal === 'All') || (item.type === typeVal);
            return matchesSearch && matchesType;
        });
        
        return {
            ...entry,
            items: matchedItems
        };
    }).filter(entry => entry.items.length > 0);
    
    renderReleaseNotes(filtered);
}

// ================= PRACTICE QUIZ BOX LOGIC =================
function initQuizEvents() {
    document.getElementById('startQuizBtn').addEventListener('click', startQuiz);
    document.getElementById('retryQuizBtn').addEventListener('click', startQuiz);
    document.getElementById('nextQuestionBtn').addEventListener('click', nextQuestion);
    document.getElementById('finishQuizBtn').addEventListener('click', finishQuiz);
}

function resetQuizView() {
    document.getElementById('quizStartScreen').classList.remove('hidden');
    document.getElementById('quizActiveScreen').classList.add('hidden');
    document.getElementById('quizEndScreen').classList.add('hidden');
    clearInterval(quizTimerInterval);
}

function startQuiz() {
    const subject = academicState.activeSubject;
    document.getElementById('quizStartScreen').classList.add('hidden');
    document.getElementById('quizEndScreen').classList.add('hidden');
    document.getElementById('quizActiveScreen').classList.remove('hidden');
    
    // Set UI states
    document.getElementById('qOptions').innerHTML = '<div class="loading-state"><i class="fa-solid fa-spinner fa-spin"></i><p>Loading questions...</p></div>';
    document.getElementById('qFeedback').classList.add('hidden');
    
    // Fetch quiz questions
    fetch(`/api/quiz?subject=${encodeURIComponent(subject)}`)
        .then(res => res.json())
        .then(data => {
            currentQuizQuestions = data.questions || [];
            if (currentQuizQuestions.length === 0) {
                document.getElementById('qOptions').innerHTML = '<p class="error-text">No practice questions available for this module yet.</p>';
                return;
            }
            
            // Shuffle questions (optional)
            currentQuestionIndex = 0;
            quizScore = 0;
            quizSeconds = 0;
            
            // Start Quiz Timer
            document.getElementById('qTimer').innerHTML = `<i class="fa-regular fa-clock"></i> 0:00`;
            clearInterval(quizTimerInterval);
            quizTimerInterval = setInterval(() => {
                quizSeconds++;
                const mins = Math.floor(quizSeconds / 60);
                const secs = quizSeconds % 60;
                document.getElementById('qTimer').innerHTML = `<i class="fa-regular fa-clock"></i> ${mins}:${secs < 10 ? '0' : ''}${secs}`;
            }, 1000);
            
            loadQuestion();
        })
        .catch(err => {
            console.error("Quiz fetch error:", err);
            document.getElementById('qOptions').innerHTML = '<p class="error-text">Network error loading quiz. Try again.</p>';
        });
}

function loadQuestion() {
    document.getElementById('qFeedback').classList.add('hidden');
    
    const q = currentQuizQuestions[currentQuestionIndex];
    document.getElementById('qProgress').textContent = `Question ${currentQuestionIndex + 1} of ${currentQuizQuestions.length}`;
    document.getElementById('qTopic').textContent = `Topic: ${q.topic}`;
    document.getElementById('qText').textContent = q.question;
    
    const optionsContainer = document.getElementById('qOptions');
    optionsContainer.innerHTML = '';
    
    q.options.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'quiz-option';
        btn.textContent = opt;
        btn.addEventListener('click', () => selectAnswer(btn, opt, q.answer));
        optionsContainer.appendChild(btn);
    });
}

function selectAnswer(selectedBtn, chosenOpt, correctAns) {
    // Disable all options
    const options = document.querySelectorAll('.quiz-option');
    options.forEach(optBtn => {
        optBtn.disabled = true;
        if (optBtn.textContent === correctAns) {
            optBtn.classList.add('correct');
        }
    });

    const feedback = document.getElementById('qFeedback');
    const status = document.getElementById('feedbackStatus');
    const expl = document.getElementById('feedbackExplanation');
    const q = currentQuizQuestions[currentQuestionIndex];
    
    feedback.classList.remove('hidden');
    
    if (chosenOpt === correctAns) {
        selectedBtn.classList.add('correct');
        status.innerHTML = `<i class="fa-solid fa-circle-check"></i> Correct!`;
        status.className = "feedback-status correct";
        quizScore++;
    } else {
        selectedBtn.classList.add('incorrect');
        status.innerHTML = `<i class="fa-solid fa-circle-xmark"></i> Incorrect`;
        status.className = "feedback-status incorrect";
    }
    
    expl.textContent = q.explanation || "No explanation available.";
}

function nextQuestion() {
    currentQuestionIndex++;
    if (currentQuestionIndex < currentQuizQuestions.length) {
        loadQuestion();
    } else {
        endQuiz();
    }
}

function endQuiz() {
    clearInterval(quizTimerInterval);
    document.getElementById('quizActiveScreen').classList.add('hidden');
    document.getElementById('quizEndScreen').classList.remove('hidden');
    
    document.getElementById('endSubject').textContent = academicState.activeSubject;
    document.getElementById('endScore').textContent = `${quizScore}/${currentQuizQuestions.length}`;
    
    const pct = Math.round((quizScore / currentQuizQuestions.length) * 100);
    document.getElementById('endPercent').textContent = `(${pct}%)`;
}

function finishQuiz() {
    // Log score to overall stats
    academicState.quizScores.totalQuestions += currentQuizQuestions.length;
    academicState.quizScores.correctAnswers += quizScore;
    
    // Increment study streak as a reward
    academicState.streak += 1;
    
    saveState();
    updateProgressUI();
    resetQuizView();
}

// ================= ADVANCED CALCULATOR LOGIC =================
let calcExpression = "";
let currentInput = "0";

function pushToken(tok) {
    const exprDiv = document.getElementById('calcExpr');
    const resDiv = document.getElementById('calcRes');
    
    if (calcExpression === "Error" || calcExpression === "NaN" || calcExpression === "Infinity") {
        calcExpression = "";
    }
    
    // Format presentation of multiplication/division for screen
    calcExpression += tok;
    exprDiv.textContent = calcExpression;
}

function clearCalculator() {
    calcExpression = "";
    document.getElementById('calcExpr').textContent = "";
    document.getElementById('calcRes').textContent = "0";
}

function backspaceCalculator() {
    if (calcExpression.length > 0) {
        calcExpression = calcExpression.slice(0, -1);
        document.getElementById('calcExpr').textContent = calcExpression;
    }
}

function evaluateExpression() {
    const exprDiv = document.getElementById('calcExpr');
    const resDiv = document.getElementById('calcRes');
    
    if (!calcExpression) return;
    
    try {
        // Evaluate using safe math replacement
        let result = evaluateExprString(calcExpression);
        
        if (isNaN(result) || result === undefined) {
            resDiv.textContent = "Error";
        } else {
            // Round floating points to 8 decimals to avoid floating point issues
            if (typeof result === 'number' && !Number.isInteger(result)) {
                result = parseFloat(result.toFixed(8));
            }
            resDiv.textContent = result;
            
            // Save to history
            saveCalculatorHistory(calcExpression, result);
        }
    } catch (err) {
        console.error("Calculator Error:", err);
        resDiv.textContent = "Error";
    }
}

function evaluateExprString(expr) {
    // Replace visual tokens with JS Math object calls
    let parsed = expr
        .replace(/×/g, '*')
        .replace(/÷/g, '/')
        .replace(/\^/g, '**')
        .replace(/pi/g, 'Math.PI')
        .replace(/\be\b/g, 'Math.E')
        .replace(/sin\(/g, 'Math.sin(')
        .replace(/cos\(/g, 'Math.cos(')
        .replace(/tan\(/g, 'Math.tan(')
        .replace(/log\(/g, 'Math.log10(')
        .replace(/ln\(/g, 'Math.log(')
        .replace(/sqrt\(/g, 'Math.sqrt(');
    
    // Automatically match bracket count
    let openBrackets = (parsed.match(/\(/g) || []).length;
    let closeBrackets = (parsed.match(/\)/g) || []).length;
    while (openBrackets > closeBrackets) {
        parsed += ')';
        closeBrackets++;
    }
    
    // Evaluate in safe function context
    let evaluated = new Function(`return ${parsed}`)();
    return evaluated;
}

// History Management
function saveCalculatorHistory(expr, res) {
    let history = JSON.parse(localStorage.getItem('scholarsync_calc_history') || '[]');
    history.unshift({ expr, res });
    
    // Keep max 10 records
    if (history.length > 10) history.pop();
    
    localStorage.setItem('scholarsync_calc_history', JSON.stringify(history));
    renderCalculatorHistory(history);
}

function initCalculatorHistory() {
    let history = JSON.parse(localStorage.getItem('scholarsync_calc_history') || '[]');
    renderCalculatorHistory(history);
}

function renderCalculatorHistory(history) {
    const list = document.getElementById('calcHistoryList');
    list.innerHTML = '';
    
    if (history.length === 0) {
        list.innerHTML = '<li class="history-empty">No calculations yet</li>';
        return;
    }
    
    history.forEach(item => {
        const li = document.createElement('li');
        li.className = 'history-item';
        li.innerHTML = `
            <span class="history-expr">${item.expr}</span>
            <span class="history-res">${item.res}</span>
        `;
        li.addEventListener('click', () => {
            // Load expression and result back
            calcExpression = item.expr;
            document.getElementById('calcExpr').textContent = calcExpression;
            document.getElementById('calcRes').textContent = item.res;
        });
        list.appendChild(li);
    });
}
