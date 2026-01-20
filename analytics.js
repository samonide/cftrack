// Codeforces API Configuration
const CF_API = {
    baseUrl: 'https://codeforces.com/api'
};

// State
let userHandle = '';
let charts = {};

// DOM Elements
let cfHandleInput;
let loadAnalyticsBtn;
let profileInfo;
let userName;
let userRank;
let userAvatar;
let userRating;
let maxRating;
let totalSolved;
let contestCount;
let analyticsContent;
let loadingSpinner;
let toast;
let themeToggle;

// Initialize
function init() {
    console.log('Analytics page initializing...');

    // Initialize DOM elements
    cfHandleInput = document.getElementById('cfHandle');
    loadAnalyticsBtn = document.getElementById('loadAnalytics');
    profileInfo = document.getElementById('profileInfo');
    userName = document.getElementById('userName');
    userRank = document.getElementById('userRank');
    userAvatar = document.getElementById('userAvatar');
    userRating = document.getElementById('userRating');
    maxRating = document.getElementById('maxRating');
    totalSolved = document.getElementById('totalSolved');
    contestCount = document.getElementById('contestCount');
    analyticsContent = document.getElementById('analyticsContent');
    loadingSpinner = document.getElementById('loadingSpinner');
    toast = document.getElementById('toast');
    themeToggle = document.getElementById('themeToggle');

    setupEventListeners();
    loadSavedHandle();
    loadThemePreference();

    console.log('Analytics page initialized');
}

// Setup Event Listeners
function setupEventListeners() {
    loadAnalyticsBtn.addEventListener('click', loadAnalytics);
    cfHandleInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') loadAnalytics();
    });
    themeToggle.addEventListener('click', toggleTheme);
}

// Load Analytics
async function loadAnalytics() {
    const handle = cfHandleInput.value.trim();

    if (!handle) {
        showToast('Please enter a Codeforces handle', 'error');
        return;
    }

    showLoading(true);
    loadAnalyticsBtn.disabled = true;
    loadAnalyticsBtn.textContent = 'Loading...';

    try {
        // Fetch user info
        const userResponse = await fetch(`${CF_API.baseUrl}/user.info?handles=${handle}`);
        const userData = await userResponse.json();

        if (userData.status !== 'OK') {
            throw new Error(userData.comment || 'Failed to load user profile');
        }

        const user = userData.result[0];

        // Fetch user submissions
        const submissionsResponse = await fetch(`${CF_API.baseUrl}/user.status?handle=${handle}&from=1&count=10000`);
        const submissionsData = await submissionsResponse.json();

        if (submissionsData.status !== 'OK') {
            throw new Error('Failed to load submissions');
        }

        // Fetch contest data
        const ratingResponse = await fetch(`${CF_API.baseUrl}/user.rating?handle=${handle}`);
        const ratingData = await ratingResponse.json();

        const contests = ratingData.status === 'OK' ? ratingData.result : [];

        // Update UI
        userHandle = handle;
        updateProfileUI(user, submissionsData.result, contests);
        localStorage.setItem('cfHandle', handle);

        showToast(`Loaded analytics for ${handle}`, 'success');

        // Generate analytics
        generateAnalytics(submissionsData.result, contests);

    } catch (error) {
        console.error('Error loading analytics:', error);
        showToast(error.message || 'Failed to load analytics', 'error');
    } finally {
        showLoading(false);
        loadAnalyticsBtn.disabled = false;
        loadAnalyticsBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M2 10H18M2 5H18M2 15H18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
            Load Analytics
        `;
    }
}

// Update Profile UI
function updateProfileUI(user, submissions, contests) {
    profileInfo.classList.remove('hidden');
    userName.textContent = user.handle;
    userRank.textContent = user.rank ? user.rank.charAt(0).toUpperCase() + user.rank.slice(1) : 'Unrated';

    // Set avatar
    if (user.titlePhoto) {
        userAvatar.src = user.titlePhoto.startsWith('//') ? 'https:' + user.titlePhoto : user.titlePhoto;
    } else if (user.avatar) {
        userAvatar.src = user.avatar.startsWith('//') ? 'https:' + user.avatar : user.avatar;
    } else {
        userAvatar.src = `https://ui-avatars.com/api/?name=${user.handle}&background=6366f1&color=fff&size=80`;
    }
    userAvatar.alt = user.handle;
    userAvatar.onerror = function () {
        this.src = `https://ui-avatars.com/api/?name=${user.handle}&background=6366f1&color=fff&size=80`;
    };

    // Set stats
    userRating.textContent = user.rating || 0;
    maxRating.textContent = user.maxRating || 0;
    contestCount.textContent = contests.length;

    // Calculate unique solved problems
    const solvedProblems = new Set();
    submissions.forEach(sub => {
        if (sub.verdict === 'OK') {
            solvedProblems.add(`${sub.problem.contestId}-${sub.problem.index}`);
        }
    });
    totalSolved.textContent = solvedProblems.size;
}

// Generate Analytics
function generateAnalytics(submissions, contests) {
    console.log('Generating analytics with', submissions.length, 'submissions');
    analyticsContent.classList.remove('hidden');

    // Clear existing charts
    Object.values(charts).forEach(chart => chart.destroy());
    charts = {};

    console.log('Chart.js available:', typeof Chart !== 'undefined');
    generateRatingChart(submissions);

    // Problems by Tags
    generateTagsChart(submissions);

    // Verdict Distribution
    generateVerdictChart(submissions);

    // Language Usage
    generateLanguageChart(submissions);

    // Activity Heatmap
    generateActivityChart(submissions);

    // Recent Activity
    generateRecentActivity(submissions);
}

// Generate Rating Chart
function generateRatingChart(submissions) {
    console.log('Generating rating chart...');
    const ratingMap = {};
    const solvedProblems = new Set();

    submissions.forEach(sub => {
        if (sub.verdict === 'OK' && sub.problem.rating) {
            const key = `${sub.problem.contestId}-${sub.problem.index}`;
            if (!solvedProblems.has(key)) {
                solvedProblems.add(key);
                const rating = sub.problem.rating;
                ratingMap[rating] = (ratingMap[rating] || 0) + 1;
            }
        }
    });

    const sortedRatings = Object.keys(ratingMap).sort((a, b) => a - b);
    const data = sortedRatings.map(r => ratingMap[r]);

    const ctx = document.getElementById('ratingChart');
    if (!ctx) {
        console.error('Rating chart canvas not found!');
        return;
    }
    console.log('Creating rating chart with', sortedRatings.length, 'data points');
    charts.rating = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: sortedRatings,
            datasets: [{
                label: 'Problems Solved',
                data: data,
                backgroundColor: 'rgba(99, 102, 241, 0.7)',
                borderColor: 'rgba(99, 102, 241, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
}

// Generate Tags Chart
function generateTagsChart(submissions) {
    const tagsMap = {};
    const solvedProblems = new Set();

    submissions.forEach(sub => {
        if (sub.verdict === 'OK' && sub.problem.tags) {
            const key = `${sub.problem.contestId}-${sub.problem.index}`;
            if (!solvedProblems.has(key)) {
                solvedProblems.add(key);
                sub.problem.tags.forEach(tag => {
                    tagsMap[tag] = (tagsMap[tag] || 0) + 1;
                });
            }
        }
    });

    const sortedTags = Object.entries(tagsMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);

    const ctx = document.getElementById('tagsChart');
    charts.tags = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: sortedTags.map(t => t[0]),
            datasets: [{
                data: sortedTags.map(t => t[1]),
                backgroundColor: [
                    'rgba(99, 102, 241, 0.7)',
                    'rgba(16, 185, 129, 0.7)',
                    'rgba(245, 158, 11, 0.7)',
                    'rgba(239, 68, 68, 0.7)',
                    'rgba(124, 58, 237, 0.7)',
                    'rgba(236, 72, 153, 0.7)',
                    'rgba(14, 165, 233, 0.7)',
                    'rgba(34, 197, 94, 0.7)',
                    'rgba(251, 146, 60, 0.7)',
                    'rgba(168, 85, 247, 0.7)'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right'
                }
            }
        }
    });
}

// Generate Verdict Chart
function generateVerdictChart(submissions) {
    const verdictMap = {};

    submissions.forEach(sub => {
        const verdict = sub.verdict;
        verdictMap[verdict] = (verdictMap[verdict] || 0) + 1;
    });

    const ctx = document.getElementById('verdictChart');
    charts.verdict = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: Object.keys(verdictMap),
            datasets: [{
                data: Object.values(verdictMap),
                backgroundColor: [
                    'rgba(16, 185, 129, 0.7)',
                    'rgba(239, 68, 68, 0.7)',
                    'rgba(245, 158, 11, 0.7)',
                    'rgba(99, 102, 241, 0.7)',
                    'rgba(124, 58, 237, 0.7)'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right'
                }
            }
        }
    });
}

// Generate Language Chart
function generateLanguageChart(submissions) {
    const languageMap = {};

    submissions.forEach(sub => {
        if (sub.verdict === 'OK') {
            const lang = sub.programmingLanguage;
            languageMap[lang] = (languageMap[lang] || 0) + 1;
        }
    });

    const sortedLanguages = Object.entries(languageMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8);

    const ctx = document.getElementById('languageChart');
    charts.language = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: sortedLanguages.map(l => l[0]),
            datasets: [{
                label: 'Submissions',
                data: sortedLanguages.map(l => l[1]),
                backgroundColor: 'rgba(16, 185, 129, 0.7)',
                borderColor: 'rgba(16, 185, 129, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            indexAxis: 'y',
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: { beginAtZero: true }
            }
        }
    });
}

// Generate Activity Chart
function generateActivityChart(submissions) {
    const last90Days = new Date();
    last90Days.setDate(last90Days.getDate() - 90);

    const activityMap = {};

    submissions.forEach(sub => {
        const date = new Date(sub.creationTimeSeconds * 1000);
        if (date >= last90Days) {
            const dateStr = date.toISOString().split('T')[0];
            activityMap[dateStr] = (activityMap[dateStr] || 0) + 1;
        }
    });

    const dates = [];
    const counts = [];

    for (let i = 90; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        dates.push(dateStr);
        counts.push(activityMap[dateStr] || 0);
    }

    const ctx = document.getElementById('activityChart');
    charts.activity = new Chart(ctx, {
        type: 'line',
        data: {
            labels: dates,
            datasets: [{
                label: 'Submissions',
                data: counts,
                fill: true,
                backgroundColor: 'rgba(99, 102, 241, 0.2)',
                borderColor: 'rgba(99, 102, 241, 1)',
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    display: false
                },
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

// Generate Recent Activity
function generateRecentActivity(submissions) {
    const recentActivity = document.getElementById('recentActivity');
    const recent = submissions.slice(0, 20);

    recentActivity.innerHTML = recent.map(sub => {
        const date = new Date(sub.creationTimeSeconds * 1000);
        const timeAgo = getTimeAgo(date);
        const verdict = sub.verdict;
        const verdictClass = verdict === 'OK' ? 'success' : 'error';

        return `
            <div class="activity-item">
                <div class="activity-problem">
                    <a href="https://codeforces.com/problemset/problem/${sub.problem.contestId}/${sub.problem.index}" 
                       target="_blank" class="problem-link">
                        ${sub.problem.name}
                    </a>
                    <span class="problem-code">${sub.problem.contestId}${sub.problem.index}</span>
                </div>
                <div class="activity-meta">
                    <span class="verdict-badge ${verdictClass}">${verdict}</span>
                    <span class="activity-time">${timeAgo}</span>
                    <span class="activity-lang">${sub.programmingLanguage}</span>
                </div>
            </div>
        `;
    }).join('');
}

// Helper: Get time ago
function getTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);

    const intervals = {
        year: 31536000,
        month: 2592000,
        week: 604800,
        day: 86400,
        hour: 3600,
        minute: 60
    };

    for (const [unit, secondsInUnit] of Object.entries(intervals)) {
        const interval = Math.floor(seconds / secondsInUnit);
        if (interval >= 1) {
            return `${interval} ${unit}${interval > 1 ? 's' : ''} ago`;
        }
    }

    return 'just now';
}

// Show Loading
function showLoading(show) {
    if (show) {
        loadingSpinner.classList.remove('hidden');
        analyticsContent.classList.add('hidden');
    } else {
        loadingSpinner.classList.add('hidden');
    }
}

// Show Toast
function showToast(message, type = 'info') {
    toast.textContent = message;
    toast.className = `toast ${type}`;
    toast.classList.remove('hidden');

    setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
}

// Load Saved Handle
function loadSavedHandle() {
    const savedHandle = localStorage.getItem('cfHandle');
    if (savedHandle) {
        cfHandleInput.value = savedHandle;
        // Auto-load analytics for saved handle
        console.log('Auto-loading analytics for saved handle:', savedHandle);
        setTimeout(() => loadAnalytics(), 500);
    }
}

// Theme Management
function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
}

function loadThemePreference() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-mode');
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', init);
