// Enhanced Science Explorer PWA with Image Integration
let currentPageIndex = 0;
const totalPages = 12;
let deferredPrompt;

const pages = [
    'cover-front', 'page1', 'page2', 'page3', 'page4', 'page5',
    'page6', 'page7', 'page8', 'page9', 'page10', 'page11', 'cover-back'
];

// Streak System Variables
let currentStreak = 0;
let lastVisitDate = null;
let notificationPermission = false;

// Mobile detection
const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

// PWA Installation
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    showInstallPrompt();
});

// Initialize everything when DOM loads
document.addEventListener('DOMContentLoaded', function() {
    initializeBook();
    initializeStreakSystem();
    setupPWA();
    setupOfflineDetection();
    loadProgress();
    
    // Mobile-specific setups
    setupMobileOptimizations();
    setupMobileSwipe();
    setupMobileNavigation();
    
    // Check for missed days every hour
    setInterval(checkMissedDays, 60 * 60 * 1000);
    
    // Add CSS variable for mobile height
    updateViewportHeight();
});

// ================= STREAK SYSTEM ================= //
function initializeStreakSystem() {
    loadStreakData();
    checkDailyVisit();
    setupNotificationCheck();
    updateStreakDisplay();
}

function loadStreakData() {
    try {
        const savedStreak = localStorage.getItem('scienceStreak');
        const savedLastVisit = localStorage.getItem('scienceLastVisit');
        
        if (savedStreak) {
            currentStreak = parseInt(savedStreak);
        }
        
        if (savedLastVisit) {
            lastVisitDate = new Date(savedLastVisit);
        }
    } catch (e) {
        console.log('Error loading streak data');
    }
}

function checkDailyVisit() {
    const today = new Date();
    const todayString = today.toDateString();
    
    if (!lastVisitDate) {
        currentStreak = 1;
        showStreakCelebration("Welcome! Day 1 of your science journey! 🎉");
    } else {
        const lastVisitString = lastVisitDate.toDateString();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayString = yesterday.toDateString();
        
        if (todayString === lastVisitString) {
            console.log("Already visited today");
        } else if (lastVisitString === yesterdayString) {
            currentStreak++;
            showStreakCelebration(`Amazing! ${currentStreak} day streak! 🔥`);
        } else {
            currentStreak = 1;
            showStreakCelebration("Welcome back! New streak started! 💫");
        }
    }
    
    lastVisitDate = today;
    saveStreakData();
    updateStreakDisplay();
}

function saveStreakData() {
    try {
        localStorage.setItem('scienceStreak', currentStreak.toString());
        localStorage.setItem('scienceLastVisit', lastVisitDate.toString());
    } catch (e) {
        console.log('Error saving streak data');
    }
}

function updateStreakDisplay() {
    const streakCount = document.getElementById('streakCount');
    const floatingStreak = document.getElementById('floatingStreakCount');
    const streakMessage = document.getElementById('streakMessage');
    
    if (streakCount) streakCount.textContent = currentStreak;
    if (floatingStreak) floatingStreak.textContent = currentStreak;
    
    if (streakMessage) {
        if (currentStreak === 1) {
            streakMessage.textContent = "Start your science journey! 🚀";
        } else if (currentStreak < 3) {
            streakMessage.textContent = "Great start! Keep going! 💪";
        } else if (currentStreak < 7) {
            streakMessage.textContent = "Building momentum! 🔥";
        } else if (currentStreak < 14) {
            streakMessage.textContent = "Science superstar! 🌟";
        } else if (currentStreak < 30) {
            streakMessage.textContent = "Incredible dedication! 🎯";
        } else {
            streakMessage.textContent = "Legendary scientist! 🏆";
        }
    }
    
    updateStreakCalendar();
}

function updateStreakCalendar() {
    const calendar = document.getElementById('streakCalendar');
    if (!calendar) return;
    
    calendar.innerHTML = '';
    
    for (let i = 29; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        
        const dayElement = document.createElement('div');
        dayElement.className = 'streak-day';
        dayElement.textContent = date.getDate();
        
        const visited = wasDateVisited(date);
        const isToday = i === 0;
        
        if (visited) {
            dayElement.classList.add('active');
        } else {
            dayElement.classList.add('inactive');
        }
        
        if (isToday) {
            dayElement.classList.add('today');
        }
        
        calendar.appendChild(dayElement);
    }
}

function wasDateVisited(date) {
    if (!lastVisitDate) return false;
    
    const checkDateString = date.toDateString();
    const lastVisitString = lastVisitDate.toDateString();
    
    if (checkDateString === lastVisitString) return true;
    
    const daysDiff = Math.floor((lastVisitDate - date) / (1000 * 60 * 60 * 24));
    return daysDiff >= 0 && daysDiff < currentStreak;
}

function showStreakCelebration(message) {
    console.log(message);
    
    const floatingBtn = document.querySelector('.streak-floating-btn');
    if (floatingBtn) {
        floatingBtn.classList.add('streak-celebration');
        setTimeout(() => {
            floatingBtn.classList.remove('streak-celebration');
        }, 500);
    }
    
    if (notificationPermission) {
        showNotification("Science Explorer", message);
    }
}

// Streak Modal Functions
function openStreakModal() {
    document.getElementById('streakModal').style.display = 'block';
    updateStreakDisplay();
    
    if (isMobile) {
        document.body.style.overflow = 'hidden';
    }
}

function closeStreakModal() {
    document.getElementById('streakModal').style.display = 'none';
    
    if (isMobile) {
        document.body.style.overflow = '';
    }
}

document.addEventListener('click', function(event) {
    const modal = document.getElementById('streakModal');
    if (event.target === modal) {
        closeStreakModal();
    }
});

// Notification System
function setupNotificationCheck() {
    if ('Notification' in window) {
        notificationPermission = Notification.permission === 'granted';
        scheduleDailyReminder();
    }
}

function enableNotifications() {
    if (!('Notification' in window)) {
        alert('Notifications not supported in your browser');
        return;
    }
    
    if (Notification.permission === 'denied') {
        alert('Please enable notifications in your browser settings');
        return;
    }
    
    Notification.requestPermission().then(permission => {
        notificationPermission = permission === 'granted';
        if (notificationPermission) {
            showNotification("Science Explorer", "🔔 Daily reminders enabled! We'll notify you to continue your streak!");
            scheduleDailyReminder();
            updateStreakDisplay();
        }
    });
}

function showNotification(title, message) {
    if (!notificationPermission) return;
    
    const options = {
        body: message,
        icon: './icons/icon-192.png',
        badge: './icons/icon-192.png',
        tag: 'science-reminder',
        requireInteraction: true,
        actions: [
            {
                action: 'open',
                title: 'Read Now'
            },
            {
                action: 'later', 
                title: 'Remind Later'
            }
        ]
    };
    
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready.then(registration => {
            registration.showNotification(title, options);
        });
    } else {
        new Notification(title, options);
    }
}

function scheduleDailyReminder() {
    if (!notificationPermission) return;
    
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready.then(registration => {
            registration.getNotifications({ tag: 'daily-reminder' }).then(notifications => {
                notifications.forEach(notification => notification.close());
            });
        });
    }
    
    const now = new Date();
    const reminderTime = new Date();
    reminderTime.setHours(19, 0, 0, 0);
    
    if (now > reminderTime) {
        reminderTime.setDate(reminderTime.getDate() + 1);
    }
    
    const timeUntilReminder = reminderTime - now;
    
    setTimeout(() => {
        if (currentStreak > 0) {
            showNotification(
                "Science Explorer Reminder", 
                `Don't break your ${currentStreak}-day streak! Continue learning science today! 📚`
            );
        }
        scheduleDailyReminder();
    }, timeUntilReminder);
}

function checkMissedDays() {
    if (!lastVisitDate) return;
    
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const lastVisitString = lastVisitDate.toDateString();
    const yesterdayString = yesterday.toDateString();
    
    if (lastVisitString < yesterdayString && currentStreak > 0) {
        showNotification(
            "Science Explorer", 
            `You're about to lose your ${currentStreak}-day streak! Come back and learn! 🔥`
        );
    }
}

// ================= BOOK NAVIGATION ================= //
function updateViewportHeight() {
    let vh = window.innerHeight * 0.01;
    document.documentElement.style.setProperty('--vh', `${vh}px`);
    document.documentElement.style.setProperty('--mobile-height', window.innerHeight + 'px');
}

function initializeBook() {
    console.log('📚 Initializing Science Explorer...');
    
    document.querySelectorAll('.page').forEach(page => {
        page.style.display = 'none';
        page.classList.remove('active');
    });
    
    const cover = document.getElementById('cover-front');
    if (cover) {
        cover.style.display = 'flex';
        setTimeout(() => {
            cover.classList.add('active');
        }, 50);
    }
    
    currentPageIndex = 0;
    updatePageIndicator();
    updateControls();
    
    console.log('✅ Book initialized successfully with', totalPages, 'pages');
}

function showPage(pageIndex) {
    if (pageIndex < 0 || pageIndex >= totalPages) return;
    
    console.log(`Showing page ${pageIndex}`);
    
    document.querySelectorAll('.page').forEach(page => {
        page.style.display = 'none';
        page.classList.remove('active');
    });
    
    const targetPage = document.getElementById(pages[pageIndex]);
    if (targetPage) {
        targetPage.style.display = 'flex';
        setTimeout(() => {
            targetPage.classList.add('active');
        }, 50);
    }
    
    currentPageIndex = pageIndex;
    updatePageIndicator();
    updateControls();
    playPageFlipSound();
    saveProgress();
}

function flipToPage(pageIndex) {
    if (pageIndex >= 0 && pageIndex < totalPages) {
        showPage(pageIndex);
    }
}

function nextPage() {
    if (currentPageIndex < totalPages - 1) {
        showPage(currentPageIndex + 1);
    } else {
        showPage(0);
    }
}

function previousPage() {
    if (currentPageIndex > 0) {
        showPage(currentPageIndex - 1);
    }
}

function updatePageIndicator() {
    const currentPageElement = document.getElementById('current-page');
    if (currentPageElement) {
        currentPageElement.textContent = currentPageIndex + 1;
    }
}

function updateControls() {
    const prevBtn = document.querySelector('.prev-btn');
    const nextBtn = document.querySelector('.next-btn');
    
    if (prevBtn) {
        prevBtn.disabled = currentPageIndex === 0;
        prevBtn.style.opacity = prevBtn.disabled ? '0.5' : '1';
        prevBtn.style.cursor = prevBtn.disabled ? 'not-allowed' : 'pointer';
    }
    
    if (nextBtn) {
        nextBtn.disabled = currentPageIndex === totalPages - 1;
        nextBtn.style.opacity = nextBtn.disabled ? '0.5' : '1';
        nextBtn.style.cursor = nextBtn.disabled ? 'not-allowed' : 'pointer';
    }
}

function playPageFlipSound() {
    try {
        if (typeof AudioContext !== 'undefined' || typeof webkitAudioContext !== 'undefined') {
            const audioContext = new (AudioContext || webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(120, audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
            
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.2);
        }
    } catch (e) {
        // Silently fail if audio context isn't supported
    }
}

// Progress saving
function saveProgress() {
    try {
        localStorage.setItem('scienceBookLastPage', currentPageIndex);
        localStorage.setItem('scienceBookLastVisit', Date.now());
    } catch (e) {
        console.log('Storage not available');
    }
}

function loadProgress() {
    try {
        const savedPage = localStorage.getItem('scienceBookLastPage');
        const lastVisit = localStorage.getItem('scienceBookLastVisit');
        
        if (savedPage !== null) {
            const pageIndex = parseInt(savedPage);
            if (pageIndex >= 0 && pageIndex < totalPages) {
                const timeDiff = Date.now() - parseInt(lastVisit);
                if (timeDiff < 3600000) {
                    setTimeout(() => {
                        if (confirm('Continue from where you left off?')) {
                            flipToPage(pageIndex);
                        }
                    }, 1000);
                }
            }
        }
    } catch (e) {
        console.log('Storage not available');
    }
}

// ================= MOBILE OPTIMIZATIONS ================= //
function setupMobileOptimizations() {
    let lastTouchEnd = 0;
    document.addEventListener('touchend', function (event) {
        const now = (new Date()).getTime();
        if (now - lastTouchEnd <= 300) {
            event.preventDefault();
        }
        lastTouchEnd = now;
    }, false);
    
    document.addEventListener('touchstart', function(e) {
        if (e.target.classList.contains('control-btn') || 
            e.target.classList.contains('content-item') ||
            e.target.classList.contains('start-btn') ||
            e.target.classList.contains('streak-btn') ||
            e.target.classList.contains('science-category-cover') ||
            e.target.classList.contains('back-to-cover-btn') ||
            e.target.classList.contains('streak-floating-btn') ||
            e.target.closest('.control-btn') ||
            e.target.closest('.content-item') ||
            e.target.closest('.start-btn') ||
            e.target.closest('.streak-btn') ||
            e.target.closest('.science-category-cover') ||
            e.target.closest('.back-to-cover-btn') ||
            e.target.closest('.streak-floating-btn')) {
            
            const element = e.target.classList.contains('control-btn') || 
                           e.target.classList.contains('content-item') ||
                           e.target.classList.contains('start-btn') ||
                           e.target.classList.contains('streak-btn') ||
                           e.target.classList.contains('science-category-cover') ||
                           e.target.classList.contains('back-to-cover-btn') ||
                           e.target.classList.contains('streak-floating-btn') ? 
                           e.target : 
                           e.target.closest('.control-btn, .content-item, .start-btn, .streak-btn, .science-category-cover, .back-to-cover-btn, .streak-floating-btn');
            
            if (element) {
                element.style.transform = 'scale(0.95)';
                element.style.transition = 'transform 0.1s ease';
            }
        }
    });
    
    document.addEventListener('touchend', function(e) {
        document.querySelectorAll('.control-btn, .content-item, .start-btn, .streak-btn, .science-category-cover, .back-to-cover-btn, .streak-floating-btn').forEach(button => {
            button.style.transform = '';
            button.style.transition = 'transform 0.3s ease';
        });
    });
    
    window.addEventListener('resize', updateViewportHeight);
    window.addEventListener('orientationchange', function() {
        setTimeout(updateViewportHeight, 100);
    });
}

function setupMobileSwipe() {
    let touchStartX = 0;
    let touchStartY = 0;
    const swipeThreshold = 50;
    const verticalThreshold = 30;
    let isSwiping = false;

    document.addEventListener('touchstart', function(event) {
        touchStartX = event.changedTouches[0].screenX;
        touchStartY = event.changedTouches[0].screenY;
        isSwiping = true;
    });

    document.addEventListener('touchmove', function(event) {
        if (!isSwiping) return;
        
        const touchCurrentX = event.changedTouches[0].screenX;
        const touchCurrentY = event.changedTouches[0].screenY;
        const deltaX = touchCurrentX - touchStartX;
        const deltaY = touchCurrentY - touchStartY;
        
        if (Math.abs(deltaY) > verticalThreshold) {
            isSwiping = false;
        }
    });

    document.addEventListener('touchend', function(event) {
        if (!isSwiping) return;
        
        const touchEndX = event.changedTouches[0].screenX;
        const touchEndY = event.changedTouches[0].screenY;
        const deltaX = touchEndX - touchStartX;
        const deltaY = touchEndY - touchStartY;

        if (Math.abs(deltaX) > swipeThreshold && Math.abs(deltaY) < verticalThreshold) {
            if (deltaX < 0) {
                nextPage();
            } else {
                previousPage();
            }
        }
        
        isSwiping = false;
    });
}

function setupMobileNavigation() {
    if (isMobile) {
        document.querySelectorAll('.control-btn, .content-item, .start-btn, .streak-btn, .science-category-cover, .back-to-cover-btn, .streak-floating-btn, .install-btn').forEach(button => {
            const computedStyle = window.getComputedStyle(button);
            const minHeight = parseInt(computedStyle.minHeight);
            if (minHeight < 44) {
                button.style.minHeight = '44px';
            }
        });
    }
    
    function adjustBookSize() {
        const book = document.querySelector('.book');
        if (!book) return;
        
        if (window.innerWidth <= 768) {
            const isLandscape = window.innerWidth > window.innerHeight;
            if (isLandscape) {
                book.style.height = 'min(85vh, 350px)';
            } else {
                book.style.height = 'min(70vh, 500px)';
            }
        } else {
            book.style.height = 'min(500px, 70vh)';
        }
    }
    
    adjustBookSize();
    window.addEventListener('resize', adjustBookSize);
    window.addEventListener('orientationchange', function() {
        setTimeout(adjustBookSize, 100);
    });
}

// ================= PWA FUNCTIONALITY ================= //
function showInstallPrompt() {
    const installPrompt = document.getElementById('installPrompt');
    const statusElement = document.getElementById('statusText');
    
    if (deferredPrompt && !isAppInstalled()) {
        installPrompt.style.display = 'block';
        statusElement.textContent = '📱 Install Available';
        
        setTimeout(() => {
            closeInstallPrompt();
        }, 10000);
    }
}

function closeInstallPrompt() {
    document.getElementById('installPrompt').style.display = 'none';
}

async function installApp() {
    if (!deferredPrompt) return;
    
    try {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        
        if (outcome === 'accepted') {
            document.getElementById('statusText').textContent = '📱 App Installed';
            closeInstallPrompt();
            deferredPrompt = null;
        }
    } catch (error) {
        console.log('Installation failed:', error);
    }
}

function isAppInstalled() {
    return window.matchMedia('(display-mode: standalone)').matches ||
           window.navigator.standalone ||
           document.referrer.includes('android-app://');
}

function setupPWA() {
    if (isAppInstalled()) {
        document.getElementById('statusText').textContent = '📱 App Mode';
    }
    
    document.addEventListener('dragstart', (e) => e.preventDefault());
}

function setupOfflineDetection() {
    const statusElement = document.getElementById('statusText');
    
    function updateOnlineStatus() {
        if (navigator.onLine) {
            statusElement.style.background = '';
            statusElement.textContent = isAppInstalled() ? '📱 App Mode' : '🌐 Online';
        } else {
            statusElement.textContent = '📴 Offline Mode';
            statusElement.style.background = '#666';
        }
    }
    
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    updateOnlineStatus();
}

// ================= ENHANCED INTERACTIONS ================= //
document.addEventListener('keydown', function(event) {
    if (['ArrowRight', 'ArrowLeft', ' ', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
    }
    
    if (event.key === 'ArrowRight' || event.key === ' ') {
        nextPage();
    } else if (event.key === 'ArrowLeft') {
        previousPage();
    } else if (event.key === 'Home') {
        flipToPage(0);
    } else if (event.key === 'End') {
        flipToPage(totalPages - 1);
    } else if (event.key === 'Escape') {
        closeInstallPrompt();
        closeStreakModal();
    }
});

document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.start-btn, .control-btn, .content-item, .streak-btn, .science-category-cover, .back-to-cover-btn, .streak-floating-btn, .install-btn').forEach(button => {
        button.addEventListener('click', function(e) {
            createRippleEffect(this, e);
        });
    });
});

function createRippleEffect(element, event) {
    if (!isMobile) return;
    
    const ripple = document.createElement('span');
    const rect = element.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = event.clientX - rect.left - size / 2;
    const y = event.clientY - rect.top - size / 2;
    
    ripple.style.cssText = `
        position: absolute;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.6);
        transform: scale(0);
        animation: ripple 0.6s linear;
        width: ${size}px;
        height: ${size}px;
        left: ${x}px;
        top: ${y}px;
        pointer-events: none;
    `;
    
    element.style.position = 'relative';
    element.style.overflow = 'hidden';
    element.appendChild(ripple);
    
    setTimeout(() => {
        ripple.remove();
    }, 600);
}

if (!document.querySelector('style[data-ripple]') && isMobile) {
    const style = document.createElement('style');
    style.setAttribute('data-ripple', 'true');
    style.textContent = `
        @keyframes ripple {
            to {
                transform: scale(4);
                opacity: 0;
            }
        }
    `;
    document.head.appendChild(style);
}

let mouseMoveTimeout;
if (!isMobile) {
    document.addEventListener('mousemove', function(e) {
        clearTimeout(mouseMoveTimeout);
        
        const book = document.querySelector('.book');
        const xAxis = (window.innerWidth / 2 - e.pageX) / 25;
        const yAxis = (window.innerHeight / 2 - e.pageY) / 25;
        
        book.style.transform = `rotateY(${xAxis}deg) rotateX(${yAxis}deg)`;
        book.style.transition = 'transform 0.1s ease';
        
        mouseMoveTimeout = setTimeout(() => {
            book.style.transition = 'transform 0.5s ease';
            book.style.transform = 'rotateY(0deg) rotateX(0deg)';
        }, 100);
    });
}

window.addEventListener('beforeunload', saveProgress);

// Export functions for global access
window.flipToPage = flipToPage;
window.nextPage = nextPage;
window.previousPage = previousPage;
window.installApp = installApp;
window.closeInstallPrompt = closeInstallPrompt;
window.openStreakModal = openStreakModal;
window.closeStreakModal = closeStreakModal;
window.enableNotifications = enableNotifications;

// Mobile performance optimization
if (isMobile) {
    const style = document.createElement('style');
    style.textContent = `
        @media (max-width: 768px) {
            .floating-icon, .science-icon, .category-visual {
                animation-duration: 4s !important;
            }
            .page {
                transition-duration: 0.4s !important;
            }
        }
    `;
    document.head.appendChild(style);
}