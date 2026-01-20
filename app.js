// Codeforces API Configuration
const CF_API = {
    key: 'f2811012cb6e6d2a62aa8788404fb246d49f4183',
    secret: 'fac0e38648b9d8b04f42f8dc5b1ad03a517bef4c',
    baseUrl: 'https://codeforces.com/api'
};

// State
let problemsDatabase = {};
let currentSheet = 'A';
let currentFilter = 'all';
let userHandle = '';
let solvedProblems = new Set();
let searchQuery = '';
let problemTagsCache = {}; // Cache for problem tags
let showTags = true; // Tags visibility state

// DOM Elements (will be initialized after DOM loads)
let cfHandleInput;
let loadProfileBtn;
let profileInfo;
let userName;
let userRank;
let userAvatar;
let solvedCount;
let progressPercent;
let sheetTabs;
let filterBtns;
let searchInput;
let problemsTableBody;
let loadingSpinner;
let emptyState;
let currentSheetTitle;
let problemCountEl;
let toast;
let themeToggle;
let toggleTagsBtn;
let toggleTagsText;

// Initialize
async function init() {
    console.log('=== INIT STARTED ===');
    console.log('1. Initializing DOM elements...');

    // Initialize DOM elements
    cfHandleInput = document.getElementById('cfHandle');
    loadProfileBtn = document.getElementById('loadProfile');
    profileInfo = document.getElementById('profileInfo');
    userName = document.getElementById('userName');
    userRank = document.getElementById('userRank');
    userAvatar = document.getElementById('userAvatar');
    solvedCount = document.getElementById('solvedCount');
    progressPercent = document.getElementById('progressPercent');
    sheetTabs = document.querySelectorAll('.sheet-tab');
    filterBtns = document.querySelectorAll('.filter-btn');
    searchInput = document.getElementById('searchProblem');
    problemsTableBody = document.getElementById('problemsTableBody');
    loadingSpinner = document.getElementById('loadingSpinner');
    emptyState = document.getElementById('emptyState');
    currentSheetTitle = document.getElementById('currentSheet');
    problemCountEl = document.getElementById('problemCount');
    toast = document.getElementById('toast');
    themeToggle = document.getElementById('themeToggle');
    toggleTagsBtn = document.getElementById('toggleTags');
    toggleTagsText = document.getElementById('toggleTagsText');

    console.log('2. DOM elements initialized');
    console.log('   - loadProfileBtn:', loadProfileBtn);
    console.log('   - themeToggle:', themeToggle);
    console.log('   - sheetTabs count:', sheetTabs.length);

    console.log('3. Loading problems database...');
    showLoading(true);
    await loadProblemsDatabase();
    showLoading(false);

    console.log('4. Rendering problems...');
    renderProblems();

    console.log('5. Setting up event listeners...');
    setupEventListeners();

    console.log('6. Loading saved handle...');
    loadSavedHandle();

    console.log('7. Loading theme preference...');
    loadThemePreference();

    console.log('8. Loading tags visibility preference...');
    loadTagsPreference();

    console.log('=== INIT COMPLETED ===');
}

// Load Problems Database
async function loadProblemsDatabase() {
    try {
        const response = await fetch('problems_database.json');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        problemsDatabase = await response.json();
        console.log('Loaded problems database:', problemsDatabase);
        console.log('Total sheets:', Object.keys(problemsDatabase).length);
    } catch (error) {
        console.error('Error loading problems database:', error);
        showToast('Error loading problems database: ' + error.message, 'error');
        emptyState.classList.remove('hidden');
    }
}

// Setup Event Listeners
function setupEventListeners() {
    console.log('Setting up event listeners...');
    console.log('loadProfileBtn:', loadProfileBtn);
    console.log('themeToggle:', themeToggle);
    console.log('sheetTabs:', sheetTabs);

    if (!loadProfileBtn) {
        console.error('loadProfileBtn not found!');
        return;
    }

    loadProfileBtn.addEventListener('click', loadUserProfile);
    cfHandleInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') loadUserProfile();
    });

    sheetTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            sheetTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentSheet = tab.dataset.sheet;
            renderProblems();
        });
    });

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderProblems();
        });
    });

    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase();
        renderProblems();
    });

    themeToggle.addEventListener('click', toggleTheme);

    if (toggleTagsBtn) {
        toggleTagsBtn.addEventListener('click', toggleTagsVisibility);
    }

    console.log('Event listeners set up successfully!');
}

// Load User Profile from Codeforces API
async function loadUserProfile() {
    const handle = cfHandleInput.value.trim();

    if (!handle) {
        showToast('Please enter a Codeforces handle', 'error');
        return;
    }

    showLoading(true);
    loadProfileBtn.disabled = true;
    loadProfileBtn.textContent = 'Loading...';

    try {
        // Fetch user info
        const userResponse = await fetch(`${CF_API.baseUrl}/user.info?handles=${handle}`);
        const userData = await userResponse.json();

        if (userData.status !== 'OK') {
            throw new Error(userData.comment || 'Failed to load user profile');
        }

        const user = userData.result[0];

        // Fetch user submissions
        const submissionsResponse = await fetch(`${CF_API.baseUrl}/user.status?handle=${handle}`);
        const submissionsData = await submissionsResponse.json();

        if (submissionsData.status !== 'OK') {
            throw new Error('Failed to load submissions');
        }

        // Process solved problems
        solvedProblems.clear();
        submissionsData.result.forEach(submission => {
            if (submission.verdict === 'OK') {
                const problemKey = `${submission.problem.contestId}${submission.problem.index}`;
                solvedProblems.add(problemKey);
            }
        });

        // Update UI
        userHandle = handle;
        updateProfileUI(user);
        localStorage.setItem('cfHandle', handle);

        showToast(`Loaded ${solvedProblems.size} solved problems for ${handle}`, 'success');
        renderProblems();

    } catch (error) {
        console.error('Error loading profile:', error);
        showToast(error.message || 'Failed to load profile', 'error');
    } finally {
        showLoading(false);
        loadProfileBtn.disabled = false;
        loadProfileBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M17 17L13 13M15 8C15 11.866 11.866 15 8 15C4.13401 15 1 11.866 1 8C1 4.13401 4.13401 1 8 1C11.866 1 15 4.13401 15 8Z" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
            Load Profile
        `;
    }
}

// Update Profile UI
function updateProfileUI(user) {
    profileInfo.classList.remove('hidden');
    userName.textContent = user.handle;
    userRank.textContent = user.rank ? user.rank.charAt(0).toUpperCase() + user.rank.slice(1) : 'Unrated';

    // Set rating
    const userRatingEl = document.getElementById('userRating');
    const userMaxRatingEl = document.getElementById('userMaxRating');
    if (userRatingEl) {
        userRatingEl.textContent = user.rating || '-';
    }
    if (userMaxRatingEl) {
        userMaxRatingEl.textContent = user.maxRating || '-';
    }

    // Set avatar from CF API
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

    // Update stats
    updateStats();
}

// Update Stats
function updateStats() {
    const currentProblems = problemsDatabase[currentSheet] || [];
    const solved = currentProblems.filter(p =>
        solvedProblems.has(`${p.contestId}${p.index}`)
    ).length;
    const total = currentProblems.length;
    const percent = total > 0 ? Math.round((solved / total) * 100) : 0;

    solvedCount.textContent = `${solved}/${total}`;
    progressPercent.textContent = `${percent}%`;
}

// Render Problems
function renderProblems() {
    console.log('renderProblems called');
    console.log('Current sheet:', currentSheet);
    console.log('Problems database keys:', Object.keys(problemsDatabase));

    const problems = problemsDatabase[currentSheet] || [];
    console.log('Problems for current sheet:', problems.length);

    // Update header
    const sheetNames = {
        'A': 'Sheet A - Beginner',
        'B': 'Sheet B - Easy',
        'C1': 'Sheet C1 - Medium',
        'C2': 'Sheet C2 - Medium+',
        'D1': 'Sheet D1 - Hard',
        'D2': 'Sheet D2 - Hard+',
        'D3': 'Sheet D3 - Expert'
    };
    currentSheetTitle.textContent = sheetNames[currentSheet] || `Sheet ${currentSheet}`;

    // Filter problems
    let filteredProblems = problems.filter(problem => {
        const problemKey = `${problem.contestId}${problem.index}`;
        const isSolved = solvedProblems.has(problemKey);

        // Filter by status
        if (currentFilter === 'solved' && !isSolved) return false;
        if (currentFilter === 'unsolved' && isSolved) return false;

        // Filter by search query
        if (searchQuery && !problem.name.toLowerCase().includes(searchQuery)) {
            return false;
        }

        return true;
    });

    console.log('Filtered problems:', filteredProblems.length);

    problemCountEl.textContent = `${filteredProblems.length} problem${filteredProblems.length !== 1 ? 's' : ''}`;

    // Render table
    if (filteredProblems.length === 0) {
        problemsTableBody.innerHTML = '';
        emptyState.classList.remove('hidden');
        console.log('No problems to display - showing empty state');
    } else {
        emptyState.classList.add('hidden');
        console.log('Rendering', filteredProblems.length, 'problems');
        problemsTableBody.innerHTML = filteredProblems.map((problem, index) => {
            const problemKey = `${problem.contestId}${problem.index}`;
            const isSolved = solvedProblems.has(problemKey);
            const problemUrl = `https://codeforces.com/problemset/problem/${problem.contestId}/${problem.index}`;

            return `
                <tr>
                    <td class="col-number">${index + 1}</td>
                    <td class="col-name">
                        <span class="problem-name">${problem.name}</span>
                    </td>
                    <td class="col-code">
                        <span class="problem-code">${problem.code}</span>
                    </td>
                    <td class="col-category">
                        ${problem.tags && problem.tags.length > 0
                    ? problem.tags.slice(0, 3).map(tag => `<span class="tag">${tag}</span>`).join('')
                    : '<span class="text-tertiary">-</span>'}
                    </td>
                    <td class="col-status">
                        ${isSolved ?
                    '<span class="status-badge status-solved">Solved</span>' :
                    '<span class="status-badge status-unsolved">-</span>'
                }
                    </td>
                    <td class="col-action">
                        <button class="btn-solve" onclick="window.open('${problemUrl}', '_blank')">
                            Solve
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    // Apply tags visibility state after rendering
    if (!showTags) {
        const tagsColumns = document.querySelectorAll('.col-category');
        tagsColumns.forEach(col => {
            col.style.display = 'none';
        });
    }

    // Update stats if user is loaded
    if (userHandle) {
        updateStats();
    }
}

// Show Loading
function showLoading(show) {
    if (show) {
        loadingSpinner.classList.remove('hidden');
        problemsTableBody.innerHTML = '';
        emptyState.classList.add('hidden');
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
        // Don't auto-load profile, let user click button
        // setTimeout(() => loadUserProfile(), 500);
    }
}

// Toggle Tags Visibility
function toggleTagsVisibility() {
    showTags = !showTags;
    const tagsColumns = document.querySelectorAll('.col-category');
    const tagsCells = document.querySelectorAll('.col-category');

    tagsColumns.forEach(col => {
        col.style.display = showTags ? '' : 'none';
    });

    toggleTagsText.textContent = showTags ? 'Hide Tags' : 'Show Tags';
    localStorage.setItem('showTags', showTags);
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

function loadTagsPreference() {
    const savedShowTags = localStorage.getItem('showTags');
    if (savedShowTags !== null) {
        showTags = savedShowTags === 'true';
        if (!showTags && toggleTagsBtn) {
            toggleTagsVisibility();
        }
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', init);
