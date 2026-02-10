const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
    // App Information
    appName: {
        type: String,
        default: 'E-Presensi XII-I'
    },
    schoolName: {
        type: String,
        default: 'SMK Kesehatan 1'
    },
    className: {
        type: String,
        default: 'XII - I Kesehatan 1'
    },

    // Email Configuration
    emailHost: {
        type: String,
        default: ''
    },
    emailPort: {
        type: Number,
        default: 587
    },
    emailSecure: {
        type: Boolean,
        default: false
    },
    emailUser: {
        type: String,
        default: ''
    },
    emailPass: {
        type: String,
        default: ''
    },
    emailFrom: {
        type: String,
        default: ''
    },

    // Attendance Settings
    attendanceStartTime: {
        type: String,
        default: '07:00'
    },
    attendanceEndTime: {
        type: String,
        default: '08:00'
    },
    lateThreshold: {
        type: Number,
        default: 15 // minutes
    },

    // System Settings
    notificationEnabled: {
        type: Boolean,
        default: true
    },
    autoBackup: {
        type: Boolean,
        default: false
    },
    backupFrequency: {
        type: String,
        enum: ['daily', 'weekly', 'monthly'],
        default: 'weekly'
    },
    maxFileSize: {
        type: Number,
        default: 5 // MB
    }
}, {
    timestamps: true
});

// Ensure only one settings document exists
settingsSchema.pre('save', async function(next) {
    if (this.isNew) {
        const existingSettings = await this.constructor.findOne();
        if (existingSettings) {
            throw new Error('Settings document already exists. Use update instead.');
        }
    }
    next();
});

module.exports = mongoose.model('Settings', settingsSchema);
