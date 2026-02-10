/**
 * Dynamic Theme Manager
 * Switches themes based on current time: Light (day), Dark (night)
 */

class ThemeManager {
    constructor() {
        this.themes = {
            light: {
                '--bg': 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 50%, #f8fafc 100%)',
                '--surface': 'rgba(255, 255, 255, 0.9)',
                '--surface-light': 'rgba(248, 250, 252, 0.8)',
                '--primary': '#3b82f6',
                '--primary-glow': 'rgba(59, 130, 246, 0.1)',
                '--secondary': '#10b981',
                '--text-main': '#1e293b',
                '--text-dim': '#64748b',
                '--border': 'rgba(59, 130, 246, 0.08)',
                '--shadow': '0 4px 12px rgba(59, 130, 246, 0.06)',
                '--shadow-hover': '0 8px 24px rgba(59, 130, 246, 0.1)'
            },
            dark: {
                '--bg': 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%)',
                '--surface': 'rgba(30, 41, 59, 0.95)',
                '--surface-light': 'rgba(51, 65, 85, 0.9)',
                '--primary': '#60a5fa',
                '--primary-glow': 'rgba(96, 165, 250, 0.2)',
                '--secondary': '#34d399',
                '--text-main': '#f1f5f9',
                '--text-dim': '#cbd5e1',
                '--border': 'rgba(96, 165, 250, 0.2)',
                '--shadow': '0 8px 16px rgba(0, 0, 0, 0.4)',
                '--shadow-hover': '0 12px 24px rgba(0, 0, 0, 0.5)'
            }
        };
    }

    getCurrentTheme() {
        const hour = new Date().getHours();
        if (hour >= 6 && hour < 18) return 'light';
        return 'dark';
    }

    applyTheme(themeName) {
        const theme = this.themes[themeName];
        if (!theme) return;

        const root = document.documentElement;
        Object.keys(theme).forEach(prop => {
            root.style.setProperty(prop, theme[prop]);
        });

        // Update body background for admin pages
        if (document.body.classList.contains('bg-admin') ||
            document.body.classList.contains('bg-admin-dashboard')) {
            document.body.style.backgroundColor = theme['--bg'];
        }

        // Add special effects for dark theme
        if (themeName === 'dark') {
            document.body.classList.add('dark-theme-effects');
            this.createStars();
        } else {
            document.body.classList.remove('dark-theme-effects');
            this.removeStars();
        }

        // Store current theme
        localStorage.setItem('currentTheme', themeName);
    }

    init() {
        const savedTheme = localStorage.getItem('currentTheme');
        const currentTheme = savedTheme || this.getCurrentTheme();
        this.applyTheme(currentTheme);

        // Update theme display if element exists
        this.updateThemeDisplay(currentTheme);

        // Auto-switch theme every hour
        setInterval(() => {
            const newTheme = this.getCurrentTheme();
            if (newTheme !== localStorage.getItem('currentTheme')) {
                this.applyTheme(newTheme);
                this.updateThemeDisplay(newTheme);
            }
        }, 3600000); // 1 hour
    }

    updateThemeDisplay(theme) {
        const themeElement = document.getElementById('current-theme');
        if (themeElement) {
            themeElement.textContent = theme.charAt(0).toUpperCase() + theme.slice(1);
        }

        // Update main page theme display
        const mainThemeElement = document.getElementById('current-theme-main');
        if (mainThemeElement) {
            mainThemeElement.textContent = theme.charAt(0).toUpperCase() + theme.slice(1);
        }
    }

    createStars() {
        // Remove existing stars
        this.removeStars();

        // Create star container
        const starContainer = document.createElement('div');
        starContainer.id = 'star-container';
        starContainer.style.position = 'fixed';
        starContainer.style.top = '0';
        starContainer.style.left = '0';
        starContainer.style.width = '100%';
        starContainer.style.height = '100%';
        starContainer.style.pointerEvents = 'none';
        starContainer.style.zIndex = '-1';

        // Create stars
        for (let i = 0; i < 50; i++) {
            const star = document.createElement('div');
            star.className = 'star';
            star.style.position = 'absolute';
            star.style.left = Math.random() * 100 + '%';
            star.style.top = Math.random() * 100 + '%';
            star.style.width = Math.random() * 3 + 1 + 'px';
            star.style.height = star.style.width;
            star.style.background = 'white';
            star.style.borderRadius = '50%';
            star.style.opacity = Math.random() * 0.8 + 0.2;
            star.style.animation = `twinkle ${Math.random() * 3 + 2}s infinite alternate`;

            starContainer.appendChild(star);
        }

        document.body.appendChild(starContainer);
    }

    removeStars() {
        const existingStars = document.getElementById('star-container');
        if (existingStars) {
            existingStars.remove();
        }
    }
}

// Initialize theme manager immediately or when DOM is ready
(function() {
    const themeManager = new ThemeManager();

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            themeManager.init();
        });
    } else {
        themeManager.init();
    }
})();
