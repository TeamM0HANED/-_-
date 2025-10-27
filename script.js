// Global Variables
let questions = [];
let currentQuestionIndex = 0;
let userAnswers = [];
let currentSubject = null;
let quizStarted = false;

// Fetch questions from JSON file
async function loadQuestions() {
    try {
        const response = await fetch('questions.json');
        const data = await response.json();
        questions = data;
    } catch (error) {
        console.error('خطأ في تحميل الأسئلة:', error);
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    loadQuestions();
    initializeEventListeners();
    loadStats();
    applyDarkModePreference();
});

// Initialize event listeners
function initializeEventListeners() {
    // Navigation links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', handleNavigation);
    });

    // Subject cards
    document.querySelectorAll('.subject-card').forEach(card => {
        card.addEventListener('click', function() {
            const subject = this.dataset.subject;
            startQuiz(subject);
        });
    });

    // Subject buttons in home section
    document.querySelectorAll('.subject-card .btn').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            const subject = this.closest('.subject-card').dataset.subject;
            startQuiz(subject);
        });
    });

    // Quiz navigation buttons
    document.getElementById('nextBtn').addEventListener('click', nextQuestion);
    document.getElementById('prevBtn').addEventListener('click', previousQuestion);

    // Results buttons
    document.getElementById('retryBtn').addEventListener('click', function() {
        startQuiz(currentSubject);
    });

    document.getElementById('homeBtn').addEventListener('click', function() {
        showSection('home');
    });

    // Dark mode toggle
    document.getElementById('darkModeToggle').addEventListener('click', toggleDarkMode);
}

// Handle navigation
function handleNavigation(e) {
    e.preventDefault();
    const section = this.dataset.section;
    
    // Remove active class from all links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    
    // Add active class to clicked link
    this.classList.add('active');
    
    // Show the corresponding section
    if (section === 'quran' || section === 'fiqh' || section === 'hadith' || section === 'tawheed') {
        startQuiz(section);
    } else {
        showSection(section);
    }
}

// Show specific section
function showSection(sectionId) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Show selected section
    document.getElementById(sectionId).classList.add('active');
}

// Start quiz for a specific subject
function startQuiz(subject) {
    currentSubject = subject;
    quizStarted = true;
    currentQuestionIndex = 0;
    userAnswers = [];
    
    // Get questions for the subject
    const subjectQuestions = questions[subject];
    if (!subjectQuestions) return;
    
    // Show quiz section
    showSection('quiz');
    
    // Update title
    const titleMap = {
        'quran': '📖 اختبار القرآن الكريم',
        'fiqh': '⚖️ اختبار الفقه',
        'hadith': '📚 اختبار الحديث الشريف',
        'tawheed': '✨ اختبار التوحيد'
    };
    
    document.getElementById('quizTitle').textContent = titleMap[subject] || 'الاختبار';
    document.getElementById('totalQuestions').textContent = subjectQuestions.length;
    
    // Initialize user answers array
    userAnswers = new Array(subjectQuestions.length).fill(null);
    
    // Display first question
    displayQuestion();
}

// Display current question
function displayQuestion() {
    const subjectQuestions = questions[currentSubject];
    const question = subjectQuestions[currentQuestionIndex];
    
    if (!question) return;
    
    // Update progress
    document.getElementById('currentQuestion').textContent = currentQuestionIndex + 1;
    const progress = ((currentQuestionIndex + 1) / subjectQuestions.length) * 100;
    document.getElementById('progressFill').style.width = progress + '%';
    
    // Display question
    document.getElementById('questionText').textContent = question.question;
    
    // Display options
    const optionsContainer = document.getElementById('optionsContainer');
    optionsContainer.innerHTML = '';
    
    question.options.forEach((option, index) => {
        const optionDiv = document.createElement('div');
        optionDiv.className = 'option';
        if (userAnswers[currentQuestionIndex] === index) {
            optionDiv.classList.add('selected');
        }
        optionDiv.textContent = option;
        optionDiv.addEventListener('click', function() {
            selectOption(index);
        });
        optionsContainer.appendChild(optionDiv);
    });
    
    // Update button visibility
    document.getElementById('prevBtn').style.display = currentQuestionIndex > 0 ? 'block' : 'none';
    document.getElementById('nextBtn').textContent = currentQuestionIndex === subjectQuestions.length - 1 ? 'إنهاء الاختبار' : 'التالي';
}

// Select an option
function selectOption(index) {
    userAnswers[currentQuestionIndex] = index;
    
    // Update UI
    document.querySelectorAll('.option').forEach((option, i) => {
        option.classList.remove('selected');
        if (i === index) {
            option.classList.add('selected');
        }
    });
}

// Next question
function nextQuestion() {
    const subjectQuestions = questions[currentSubject];
    
    if (currentQuestionIndex === subjectQuestions.length - 1) {
        // End quiz and show results
        calculateAndShowResults();
        return;
    }
    
    if (userAnswers[currentQuestionIndex] === null) {
        alert('الرجاء اختيار إجابة قبل المتابعة');
        return;
    }
    
    currentQuestionIndex++;
    displayQuestion();
}

// Previous question
function previousQuestion() {
    if (currentQuestionIndex > 0) {
        currentQuestionIndex--;
        displayQuestion();
    }
}

// Calculate and show results
function calculateAndShowResults() {
    const subjectQuestions = questions[currentSubject];
    
    // Check if all questions are answered
    if (userAnswers.some(answer => answer === null)) {
        alert('الرجاء الإجابة على جميع الأسئلة');
        return;
    }
    
    // Calculate correct answers
    let correctCount = 0;
    userAnswers.forEach((answer, index) => {
        if (answer === subjectQuestions[index].correct) {
            correctCount++;
        }
    });
    
    // Calculate percentage
    const percentage = Math.round((correctCount / subjectQuestions.length) * 100);
    const wrongCount = subjectQuestions.length - correctCount;
    
    // Save to localStorage
    const stats = {
        subject: currentSubject,
        date: new Date().toLocaleString('ar-EG'),
        score: percentage,
        correct: correctCount,
        total: subjectQuestions.length
    };
    
    localStorage.setItem('lastQuizStats', JSON.stringify(stats));
    let attemptCount = parseInt(localStorage.getItem('attemptCount') || '0');
    localStorage.setItem('attemptCount', attemptCount + 1);
    
    // Display results
    displayResults(correctCount, wrongCount, percentage, subjectQuestions);
}

// Display results
function displayResults(correctCount, wrongCount, percentage, subjectQuestions) {
    // Update result elements
    document.getElementById('scorePercentage').textContent = percentage + '%';
    document.getElementById('correctCount').textContent = correctCount;
    document.getElementById('wrongCount').textContent = wrongCount;
    
    // Set message and emoji based on percentage
    let message = '';
    let description = '';
    let emoji = '';
    
    if (percentage >= 80) {
        message = '✅ ممتاز، زادك الله علمًا!';
        description = 'أداء ممتاز جداً! استمر في الاجتهاد والتحصيل العلمي.';
        emoji = '😊';
    } else if (percentage >= 60) {
        message = '👍 جيد جدًا!';
        description = 'أداء جيد، لكن يمكنك تحسينه أكثر بالمراجعة والدراسة.';
        emoji = '😌';
    } else {
        message = '⚠️ حاول مرة أخرى!';
        description = 'لا تيأس، جرب مرة أخرى وراجع الدروس جيداً.';
        emoji = '💪';
    }
    
    document.getElementById('resultMessage').textContent = message;
    document.getElementById('resultDescription').textContent = description;
    
    // Create review section
    createReviewSection(subjectQuestions);
    
    // Show results section
    showSection('results');
}

// Create review section
function createReviewSection(subjectQuestions) {
    const reviewSection = document.getElementById('reviewSection');
    reviewSection.innerHTML = '';
    
    // Add title
    const title = document.createElement('h3');
    title.textContent = 'مراجعة الإجابات';
    title.style.marginTop = '2rem';
    title.style.marginBottom = '1rem';
    title.style.color = 'var(--secondary-color)';
    title.style.textAlign = 'right';
    reviewSection.appendChild(title);
    
    // Add each question review
    subjectQuestions.forEach((question, index) => {
        const userAnswer = userAnswers[index];
        const isCorrect = userAnswer === question.correct;
        
        const reviewItem = document.createElement('div');
        reviewItem.className = 'review-item ' + (isCorrect ? 'correct' : 'incorrect');
        
        const questionText = document.createElement('div');
        questionText.className = 'review-question';
        questionText.textContent = (index + 1) + '. ' + question.question;
        reviewItem.appendChild(questionText);
        
        const answerDiv = document.createElement('div');
        answerDiv.className = 'review-answer';
        
        if (!isCorrect) {
            const userAnswerText = document.createElement('div');
            userAnswerText.style.marginBottom = '0.5rem';
            userAnswerText.innerHTML = '<span class="answer-label">إجابتك:</span>' + question.options[userAnswer];
            answerDiv.appendChild(userAnswerText);
        }
        
        const correctAnswerText = document.createElement('div');
        correctAnswerText.innerHTML = '<span class="answer-label">' + (isCorrect ? '✅ إجابتك صحيحة' : '✓ الإجابة الصحيحة') + ':</span>' + question.options[question.correct];
        answerDiv.appendChild(correctAnswerText);
        
        reviewItem.appendChild(answerDiv);
        reviewSection.appendChild(reviewItem);
    });
}

// Load and display stats
function loadStats() {
    const stats = localStorage.getItem('lastQuizStats');
    const attemptCount = localStorage.getItem('attemptCount') || '0';
    
    if (stats) {
        const parsedStats = JSON.parse(stats);
        document.getElementById('lastScore').textContent = parsedStats.score + '%';
    }
    
    document.getElementById('attemptCount').textContent = attemptCount;
}

// Toggle dark mode
function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    
    // Save preference
    const isDarkMode = document.body.classList.contains('dark-mode');
    localStorage.setItem('darkMode', isDarkMode);
    
    // Update button emoji
    const button = document.getElementById('darkModeToggle');
    button.textContent = isDarkMode ? '☀️' : '🌙';
}

// Apply dark mode preference on load
function applyDarkModePreference() {
    const isDarkMode = localStorage.getItem('darkMode') === 'true';
    if (isDarkMode) {
        document.body.classList.add('dark-mode');
        document.getElementById('darkModeToggle').textContent = '☀️';
    }
}

// Keyboard navigation
document.addEventListener('keydown', function(event) {
    if (!quizStarted) return;
    
    if (event.key === 'ArrowRight' && currentQuestionIndex > 0) {
        previousQuestion();
    } else if (event.key === 'ArrowLeft') {
        nextQuestion();
    }
});
