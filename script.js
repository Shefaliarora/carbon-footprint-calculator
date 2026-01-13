// Configuration for AWS API
const API_CONFIG = {
    // Replace this with your actual API Gateway endpoint after deployment
    endpoint: 'https://your-api-id.execute-api.us-east-1.amazonaws.com/dev/carbon-footprint',
    // Set to false to use local storage only (for testing without AWS)
    useAWS: false
};

// Updated habit scoring system for the new questions
const HABIT_SCORES = {
    transport: {
        'car': { score: 5, label: 'Car Commute', impact: 'Very High' },
        'bike': { score: 1, label: 'Bike Commute', impact: 'Very Low' },
        'public': { score: 2, label: 'Public Transport', impact: 'Low' },
        'walking': { score: 1, label: 'Walking', impact: 'Very Low' }
    },
    energy: {
        'yes-frequently': { score: 5, label: 'Frequent AC/Heating Use', impact: 'Very High' },
        'yes-sometimes': { score: 3, label: 'Occasional AC/Heating Use', impact: 'Medium' },
        'rarely': { score: 2, label: 'Rare AC/Heating Use', impact: 'Low' },
        'no': { score: 1, label: 'No AC/Heating Use', impact: 'Very Low' }
    },
    food: {
        'often': { score: 5, label: 'Frequent Meat/Packaged Food', impact: 'Very High' },
        'sometimes': { score: 3, label: 'Occasional Meat/Packaged Food', impact: 'Medium' },
        'rarely': { score: 1, label: 'Rare Meat/Packaged Food', impact: 'Very Low' }
    },
    lifestyle: {
        'yes-frequently': { score: 5, label: 'Frequent Disposable Products', impact: 'Very High' },
        'sometimes': { score: 3, label: 'Occasional Disposable Products', impact: 'Medium' },
        'rarely': { score: 2, label: 'Rare Disposable Products', impact: 'Low' },
        'never': { score: 1, label: 'No Disposable Products', impact: 'Very Low' }
    }
};

// Updated suggestions based on the new questions
const SUGGESTIONS_BY_HABIT = {
    transport: {
        'car': [
            { title: 'Try carpooling or ridesharing', description: 'Share rides with colleagues or use rideshare apps to reduce emissions', impact: 'High' },
            { title: 'Use public transport once a week', description: 'Start small by replacing one car trip per week with public transport', impact: 'High' },
            { title: 'Walk or bike for short trips', description: 'For trips under 2 miles, consider walking or cycling', impact: 'Medium' },
            { title: 'Work from home when possible', description: 'Remote work eliminates commute emissions entirely', impact: 'High' }
        ]
    },
    energy: {
        'yes-frequently': [
            { title: 'Adjust thermostat by 2-3 degrees', description: 'Small temperature changes can reduce energy use by 10-15%', impact: 'High' },
            { title: 'Use fans instead of AC when possible', description: 'Ceiling or portable fans use much less energy than air conditioning', impact: 'Medium' },
            { title: 'Improve home insulation', description: 'Better insulation reduces the need for heating and cooling', impact: 'High' },
            { title: 'Use programmable thermostat', description: 'Automatically adjust temperature when you\'re away from home', impact: 'Medium' }
        ],
        'yes-sometimes': [
            { title: 'Use natural ventilation first', description: 'Open windows and use cross-ventilation before turning on AC', impact: 'Medium' },
            { title: 'Maintain your HVAC system', description: 'Clean filters and regular maintenance improve efficiency', impact: 'Low' }
        ]
    },
    food: {
        'often': [
            { title: 'Try "Meatless Monday"', description: 'Start with one plant-based day per week', impact: 'High' },
            { title: 'Choose chicken over beef', description: 'Poultry has a significantly lower carbon footprint than red meat', impact: 'High' },
            { title: 'Cook more meals at home', description: 'Home cooking reduces packaging waste and is often healthier', impact: 'Medium' },
            { title: 'Buy in bulk to reduce packaging', description: 'Bulk purchases mean less individual packaging waste', impact: 'Medium' }
        ],
        'sometimes': [
            { title: 'Choose local and seasonal produce', description: 'Local foods have lower transportation emissions', impact: 'Low' },
            { title: 'Reduce food waste', description: 'Plan meals and use leftovers to minimize waste', impact: 'Medium' }
        ]
    },
    lifestyle: {
        'yes-frequently': [
            { title: 'Invest in reusable alternatives', description: 'Get a reusable water bottle, coffee cup, and shopping bags', impact: 'High' },
            { title: 'Choose refillable products', description: 'Look for products that can be refilled rather than replaced', impact: 'Medium' },
            { title: 'Buy quality items that last longer', description: 'Invest in durable goods over cheap disposables', impact: 'High' },
            { title: 'Refuse single-use items when possible', description: 'Say no to plastic straws, utensils, and bags when you don\'t need them', impact: 'Medium' }
        ],
        'sometimes': [
            { title: 'Plan ahead to avoid disposables', description: 'Bring your own containers and utensils when going out', impact: 'Medium' },
            { title: 'Choose products with minimal packaging', description: 'Look for items with less or recyclable packaging', impact: 'Low' }
        ]
    }
};

class HabitAssessment {
    constructor() {
        this.initializeEventListeners();
        this.loadStoredData();
    }

    initializeEventListeners() {
        const calculateBtn = document.getElementById('calculate-btn');
        calculateBtn.addEventListener('click', () => this.assessHabits());

        // Add change listeners to radio buttons for visual feedback
        const radioButtons = document.querySelectorAll('input[type="radio"]');
        radioButtons.forEach(radio => {
            radio.addEventListener('change', () => this.updateButtonState());
        });
    }

    loadStoredData() {
        // Initialize local storage for data collection if it doesn't exist
        if (!localStorage.getItem('carbonFootprintData')) {
            localStorage.setItem('carbonFootprintData', JSON.stringify({
                responses: [],
                statistics: {
                    totalResponses: 0,
                    transportModes: {},
                    energyUsage: {},
                    foodHabits: {},
                    lifestyleChoices: {}
                }
            }));
        }
    }

    collectUserData(habits, assessment) {
        const consentCheckbox = document.getElementById('consent-checkbox');
        
        if (!consentCheckbox.checked) {
            return; // User didn't consent to data collection
        }

        const userData = {
            timestamp: new Date().toISOString(),
            responses: habits,
            assessment: {
                level: assessment.level,
                totalScore: assessment.totalScore,
                percentage: assessment.percentage
            },
            sessionId: this.generateSessionId()
        };

        // Store data locally
        this.storeDataLocally(userData);
        
        // Send to AWS DynamoDB if enabled
        this.sendDataToServer(userData);
        
        console.log('User data collected:', userData);
    }

    generateSessionId() {
        return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    storeDataLocally(userData) {
        try {
            const storedData = JSON.parse(localStorage.getItem('carbonFootprintData'));
            
            // Add new response
            storedData.responses.push(userData);
            
            // Update statistics
            storedData.statistics.totalResponses++;
            
            // Update category statistics
            Object.keys(userData.responses).forEach(category => {
                const value = userData.responses[category];
                if (!storedData.statistics[this.getCategoryStatsKey(category)][value]) {
                    storedData.statistics[this.getCategoryStatsKey(category)][value] = 0;
                }
                storedData.statistics[this.getCategoryStatsKey(category)][value]++;
            });
            
            // Keep only last 100 responses to manage storage size
            if (storedData.responses.length > 100) {
                storedData.responses = storedData.responses.slice(-100);
            }
            
            localStorage.setItem('carbonFootprintData', JSON.stringify(storedData));
            
        } catch (error) {
            console.error('Error storing data locally:', error);
        }
    }

    getCategoryStatsKey(category) {
        const keyMap = {
            transport: 'transportModes',
            energy: 'energyUsage',
            food: 'foodHabits',
            lifestyle: 'lifestyleChoices'
        };
        return keyMap[category] || category;
    }

    // Simulated server data sending (replace with actual API call)
    async sendDataToServer(userData) {
        if (!API_CONFIG.useAWS) {
            console.log('AWS integration disabled. Data stored locally only.');
            return;
        }

        try {
            console.log('Sending data to AWS DynamoDB...', userData);
            
            const response = await fetch(API_CONFIG.endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(userData)
            });
            
            if (response.ok) {
                const result = await response.json();
                console.log('Data successfully sent to DynamoDB:', result);
                
                // Show success message to user
                this.showNotification('✅ Data saved to cloud database', 'success');
            } else {
                const error = await response.json();
                console.error('Failed to send data to DynamoDB:', error);
                this.showNotification('⚠️ Cloud save failed, data stored locally', 'warning');
            }
        } catch (error) {
            console.error('Error sending data to DynamoDB:', error);
            this.showNotification('⚠️ Cloud save failed, data stored locally', 'warning');
            // Fallback: data is still stored locally
        }
    }

    // Load community statistics from AWS
    async loadCommunityStatsFromAWS() {
        if (!API_CONFIG.useAWS) {
            return null;
        }

        try {
            const response = await fetch(`${API_CONFIG.endpoint}?action=statistics`);
            
            if (response.ok) {
                const stats = await response.json();
                console.log('Community stats loaded from AWS:', stats);
                return stats;
            } else {
                console.error('Failed to load community stats from AWS');
                return null;
            }
        } catch (error) {
            console.error('Error loading community stats from AWS:', error);
            return null;
        }
    }

    // Export data from AWS
    async exportDataFromAWS(options = {}) {
        if (!API_CONFIG.useAWS) {
            console.log('AWS integration disabled. Exporting local data only.');
            this.exportData();
            return;
        }

        try {
            const params = new URLSearchParams({
                action: 'export',
                limit: options.limit || '1000',
                ...(options.startDate && { startDate: options.startDate }),
                ...(options.endDate && { endDate: options.endDate })
            });

            const response = await fetch(`${API_CONFIG.endpoint}?${params}`);
            
            if (response.ok) {
                const data = await response.json();
                
                // Create and download file
                const dataStr = JSON.stringify(data, null, 2);
                const dataBlob = new Blob([dataStr], {type: 'application/json'});
                
                const link = document.createElement('a');
                link.href = URL.createObjectURL(dataBlob);
                link.download = `carbon-footprint-aws-export-${new Date().toISOString().split('T')[0]}.json`;
                link.click();
                
                this.showNotification('✅ AWS data exported successfully', 'success');
            } else {
                console.error('Failed to export data from AWS');
                this.showNotification('❌ AWS export failed', 'error');
            }
        } catch (error) {
            console.error('Error exporting data from AWS:', error);
            this.showNotification('❌ AWS export failed', 'error');
        }
    }

    // Show notification to user
    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        // Add to page
        document.body.appendChild(notification);
        
        // Auto remove after 3 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 3000);
    }

    async displayCommunityStats() {
        try {
            // Try to load stats from AWS first, fallback to local storage
            let stats = null;
            
            if (API_CONFIG.useAWS) {
                stats = await this.loadCommunityStatsFromAWS();
            }
            
            // Fallback to local storage if AWS is not available
            if (!stats) {
                const storedData = JSON.parse(localStorage.getItem('carbonFootprintData'));
                stats = storedData.statistics;
            }
            
            if (stats && stats.totalResponses > 0) {
                const dataSummary = document.getElementById('data-summary');
                const statsGrid = document.getElementById('stats-grid');
                
                // Calculate most common choices
                const mostCommonTransport = this.getMostCommon(stats.transportModes);
                const mostCommonEnergy = this.getMostCommon(stats.energyUsage);
                
                statsGrid.innerHTML = `
                    <div class="stat-item">
                        <span class="stat-value">${stats.totalResponses}</span>
                        <div class="stat-label">Total Assessments</div>
                    </div>
                    <div class="stat-item">
                        <span class="stat-value">${mostCommonTransport.label}</span>
                        <div class="stat-label">Most Common Transport</div>
                    </div>
                    <div class="stat-item">
                        <span class="stat-value">${mostCommonEnergy.label}</span>
                        <div class="stat-label">Most Common Energy Use</div>
                    </div>
                    <div class="stat-item">
                        <span class="stat-value">${stats.averageScore || this.calculateAverageScore()}%</span>
                        <div class="stat-label">Average Impact Score</div>
                    </div>
                `;
                
                // Add data source indicator
                const sourceIndicator = document.createElement('p');
                sourceIndicator.className = 'data-source';
                sourceIndicator.textContent = API_CONFIG.useAWS ? '📊 Data from cloud database' : '💾 Data from local storage';
                dataSummary.appendChild(sourceIndicator);
                
                dataSummary.style.display = 'block';
            }
        } catch (error) {
            console.error('Error displaying community stats:', error);
        }
    }

    getMostCommon(categoryData) {
        let maxCount = 0;
        let mostCommon = 'N/A';
        
        Object.entries(categoryData).forEach(([key, count]) => {
            if (count > maxCount) {
                maxCount = count;
                mostCommon = key;
            }
        });
        
        // Convert key to readable label
        const labels = {
            car: 'Car',
            bike: 'Bike',
            public: 'Public Transport',
            walking: 'Walking',
            'yes-frequently': 'High Use',
            'yes-sometimes': 'Medium Use',
            rarely: 'Low Use',
            no: 'No Use'
        };
        
        return {
            key: mostCommon,
            label: labels[mostCommon] || mostCommon,
            count: maxCount
        };
    }

    calculateAverageScore() {
        try {
            const storedData = JSON.parse(localStorage.getItem('carbonFootprintData'));
            const responses = storedData.responses;
            
            if (responses.length === 0) return 0;
            
            const totalPercentage = responses.reduce((sum, response) => {
                return sum + (response.assessment.percentage || 0);
            }, 0);
            
            return Math.round(totalPercentage / responses.length);
        } catch (error) {
            return 0;
        }
    }

    exportData() {
        try {
            const storedData = JSON.parse(localStorage.getItem('carbonFootprintData'));
            const dataStr = JSON.stringify(storedData, null, 2);
            const dataBlob = new Blob([dataStr], {type: 'application/json'});
            
            const link = document.createElement('a');
            link.href = URL.createObjectURL(dataBlob);
            link.download = 'carbon_footprint_data.json';
            link.click();
        } catch (error) {
            console.error('Error exporting data:', error);
        }
    }

    clearData() {
        if (confirm('Are you sure you want to clear all collected data? This action cannot be undone.')) {
            localStorage.removeItem('carbonFootprintData');
            this.loadStoredData(); // Reinitialize with empty data
            alert('All data has been cleared.');
            
            // Hide community stats if displayed
            const dataSummary = document.getElementById('data-summary');
            dataSummary.style.display = 'none';
        }
    }

    showDataSummary() {
        try {
            const storedData = JSON.parse(localStorage.getItem('carbonFootprintData'));
            const summaryDetails = document.getElementById('data-summary-details');
            
            const summary = {
                totalResponses: storedData.statistics.totalResponses,
                dataCollectionStarted: storedData.responses.length > 0 ? storedData.responses[0].timestamp : 'No data',
                lastResponse: storedData.responses.length > 0 ? storedData.responses[storedData.responses.length - 1].timestamp : 'No data',
                categoryBreakdown: {
                    transport: storedData.statistics.transportModes,
                    energy: storedData.statistics.energyUsage,
                    food: storedData.statistics.foodHabits,
                    lifestyle: storedData.statistics.lifestyleChoices
                }
            };
            
            summaryDetails.innerHTML = `<pre>${JSON.stringify(summary, null, 2)}</pre>`;
        } catch (error) {
            console.error('Error showing data summary:', error);
            document.getElementById('data-summary-details').innerHTML = 'Error loading data summary.';
        }
    }

    updateButtonState() {
        const allCategories = ['transport', 'energy', 'food', 'lifestyle'];
        const selectedCategories = allCategories.filter(category => 
            document.querySelector(`input[name="${category}"]:checked`)
        );
        
        const calculateBtn = document.getElementById('calculate-btn');
        if (selectedCategories.length === allCategories.length) {
            calculateBtn.style.opacity = '1';
            calculateBtn.style.cursor = 'pointer';
        } else {
            calculateBtn.style.opacity = '0.7';
        }
    }

    getSelectedHabits() {
        const habits = {};
        const categories = ['transport', 'energy', 'food', 'lifestyle'];
        
        categories.forEach(category => {
            const selected = document.querySelector(`input[name="${category}"]:checked`);
            if (selected) {
                habits[category] = selected.value;
            }
        });
        
        return habits;
    }

    calculateFootprintLevel(habits) {
        let totalScore = 0;
        let maxScore = 0;
        const categoryScores = {};

        Object.keys(habits).forEach(category => {
            const habitValue = habits[category];
            const score = HABIT_SCORES[category][habitValue].score;
            categoryScores[category] = {
                score: score,
                label: HABIT_SCORES[category][habitValue].label,
                impact: HABIT_SCORES[category][habitValue].impact
            };
            totalScore += score;
            maxScore += 5; // Maximum score per category
        });

        const percentage = (totalScore / maxScore) * 100;
        
        let level, description, levelClass;
        if (percentage <= 40) {
            level = '🌟 Low Impact';
            levelClass = 'level-low';
            description = 'Great job! Your daily habits have a relatively low carbon footprint. You\'re already making environmentally conscious choices.';
        } else if (percentage <= 70) {
            level = '⚖️ Medium Impact';
            levelClass = 'level-medium';
            description = 'You\'re doing okay, but there\'s room for improvement. A few simple changes could significantly reduce your environmental impact.';
        } else {
            level = '🔥 High Impact';
            levelClass = 'level-high';
            description = 'Your current habits have a high carbon footprint, but don\'t worry! Small changes can make a big difference, and every step counts.';
        }

        return {
            level,
            levelClass,
            description,
            categoryScores,
            totalScore,
            percentage
        };
    }

    generatePersonalizedSuggestions(habits, categoryScores) {
        const suggestions = [];
        
        // Find the highest impact categories
        const sortedCategories = Object.entries(categoryScores)
            .sort((a, b) => b[1].score - a[1].score)
            .slice(0, 2); // Focus on top 2 impact areas

        sortedCategories.forEach(([category, data]) => {
            const habitValue = habits[category];
            const categorySuggestions = SUGGESTIONS_BY_HABIT[category]?.[habitValue] || [];
            
            categorySuggestions.forEach(suggestion => {
                suggestions.push({
                    ...suggestion,
                    category: category
                });
            });
        });

        // Add some general suggestions if we don't have enough specific ones
        if (suggestions.length < 3) {
            const generalSuggestions = [
                { title: 'Start small', description: 'Pick one habit to change this week', impact: 'Medium', category: 'general' },
                { title: 'Track your progress', description: 'Notice the positive changes you make', impact: 'Low', category: 'general' }
            ];
            suggestions.push(...generalSuggestions);
        }

        return suggestions.slice(0, 4); // Limit to 4 suggestions
    }

    displayResults(assessment, habits) {
        const resultsSection = document.getElementById('results-section');
        const footprintLevel = document.getElementById('footprint-level');
        const footprintDescription = document.getElementById('footprint-description');
        const impactList = document.getElementById('impact-list');
        const suggestionsListEl = document.getElementById('suggestions-list');
        const encouragementEl = document.getElementById('encouragement');

        // Show results section
        resultsSection.style.display = 'block';

        // Display assessment level
        footprintLevel.textContent = assessment.level;
        footprintLevel.className = `footprint-level ${assessment.levelClass}`;
        
        footprintDescription.textContent = assessment.description;

        // Display impact areas
        const highImpactAreas = Object.entries(assessment.categoryScores)
            .filter(([_, data]) => data.score >= 4)
            .sort((a, b) => b[1].score - a[1].score);

        if (highImpactAreas.length > 0) {
            impactList.innerHTML = highImpactAreas.map(([category, data]) => `
                <div class="impact-item">
                    <span class="impact-icon">${this.getCategoryIcon(category)}</span>
                    <span class="impact-text">${data.label} - ${data.impact} Impact</span>
                </div>
            `).join('');
        } else {
            document.getElementById('impact-areas').style.display = 'none';
        }

        // Display suggestions
        const suggestions = this.generatePersonalizedSuggestions(habits, assessment.categoryScores);
        suggestionsListEl.innerHTML = suggestions.map(suggestion => `
            <div class="suggestion-item">
                <div class="suggestion-title">${suggestion.title}</div>
                <div class="suggestion-description">${suggestion.description}</div>
                <div class="suggestion-impact">💚 Impact: ${suggestion.impact}</div>
            </div>
        `).join('');

        // Display encouragement
        const encouragementMessages = [
            "Remember, every small change makes a difference! 🌱",
            "You're taking the first step toward a more sustainable lifestyle! 🌍",
            "Small actions, when multiplied by millions of people, can transform the world! ✨"
        ];
        
        const randomMessage = encouragementMessages[Math.floor(Math.random() * encouragementMessages.length)];
        encouragementEl.innerHTML = `
            <div class="encouragement-text">${randomMessage}</div>
            <div class="encouragement-tip">Start with just one change and build from there.</div>
        `;

        // Scroll to results
        resultsSection.scrollIntoView({ behavior: 'smooth' });
    }

    getCategoryIcon(category) {
        const icons = {
            transport: '🚗',
            energy: '⚡',
            food: '🍽️',
            lifestyle: '🛍️'
        };
        return icons[category] || '📊';
    }

    assessHabits() {
        const habits = this.getSelectedHabits();
        
        // Check if all categories are selected
        const requiredCategories = ['transport', 'energy', 'food', 'lifestyle'];
        const missingCategories = requiredCategories.filter(cat => !habits[cat]);
        
        if (missingCategories.length > 0) {
            alert('Please answer all questions to get your assessment.');
            return;
        }

        const assessment = this.calculateFootprintLevel(habits);
        
        // Collect user data before displaying results
        this.collectUserData(habits, assessment);
        
        this.displayResults(assessment, habits);
        
        // Display community statistics
        setTimeout(() => {
            this.displayCommunityStats();
        }, 1000);
    }
}

// Initialize the assessment when the page loads
let habitAssessment;
document.addEventListener('DOMContentLoaded', () => {
    habitAssessment = new HabitAssessment();
    
    // Update AWS status indicator
    updateAWSStatusIndicator();
});

function updateAWSStatusIndicator() {
    const indicator = document.getElementById('aws-status-indicator');
    const statusText = document.getElementById('aws-status-text');
    
    if (API_CONFIG.useAWS) {
        indicator.className = 'status-indicator status-enabled';
        statusText.textContent = 'AWS Integration: Enabled';
    } else {
        indicator.className = 'status-indicator status-disabled';
        statusText.textContent = 'AWS Integration: Disabled (Local Storage Only)';
    }
}

// Social sharing functions
function shareOnTwitter() {
    const text = "I just calculated my carbon footprint! 🌱 Check out this simple assessment tool and see how you can reduce your environmental impact.";
    const url = window.location.href;
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
    window.open(twitterUrl, '_blank');
}

function shareOnFacebook() {
    const url = window.location.href;
    const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
    window.open(facebookUrl, '_blank');
}

function copyLink() {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
        habitAssessment.showNotification('✅ Link copied to clipboard!', 'success');
    }).catch(() => {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = url;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        habitAssessment.showNotification('✅ Link copied to clipboard!', 'success');
    });
}

function shareViaEmail() {
    const subject = "Check out this Carbon Footprint Calculator! 🌱";
    const body = `Hi!\n\nI found this great carbon footprint calculator that helps you understand your environmental impact with just 4 simple questions.\n\nCheck it out: ${window.location.href}\n\nIt gives personalized suggestions on how to reduce your carbon footprint. Pretty cool!\n\nBest regards`;
    const emailUrl = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = emailUrl;
}