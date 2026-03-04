    // Sound Effects Configuration
    const SOUND_CONFIG = {
        DEFAULT_CLICK: 'https://audio.jukehost.co.uk/SOrgXYyuSDba9zvEdeTW8RrOGMrYd9y0',
        PROFILE_MODAL_OPEN: 'https://audio.jukehost.co.uk/AKcNCrYACkyVBmd1A6Yl18de4lO4ckMZ',
        PROFILE_MODAL_CLOSE: 'https://audio.jukehost.co.uk/Whky4jETI3TKg8sshzRAoE7znGQoqWV0',
        ALERT_MODAL_OPEN: 'https://audio.jukehost.co.uk/hKORFoyigdJil5uXgqXC8DoOKK9u1KdA',
        ALERT_MODAL_CLOSE: 'https://audio.jukehost.co.uk/93zIHUwOUTFF1mpNMJlB1c647rqFsgEg',
        INVEST_SECTION_OPEN: 'https://audio.jukehost.co.uk/659gZZTytCEItAHY2fOIzGDxqzQf5PwD',
        RECORDS_SECTION_OPEN: 'https://audio.jukehost.co.uk/RayjQIfdEGJ1I4SeNWpf1XGEyPh2HEAK',
        MAILS_SECTION_OPEN: 'https://audio.jukehost.co.uk/6VoAoaim0XsYVl1TQM136abCXWthL7dk',
        PROMOTION_SECTION_OPEN: 'https://audio.jukehost.co.uk/Bc0IKlhTbwau1HzwHzw1LmzcGA8Y3QzG',
        MAILS_CLICK: 'https://audio.jukehost.co.uk/ev8tWw7FtuqIh7UZacocfiWqukpyxgeV',
        COPY_BUTTON_CLICK: 'https://audio.jukehost.co.uk/nuhT5yrf53OgzfVG8D5LRhPRRgAKsXdy',
        ABOUT_REFERRAL_INFO_CLICK: 'https://audio.jukehost.co.uk/AKcNCrYACkyVBmd1A6Yl18de4lO4ckMZ',
        SHARE_BUTTON_CLICK: 'https://audio.jukehost.co.uk/iesUw39VFPfvOT8lwXXPOEoroBTClVXL',
        ABOUT_REFERRAL_INFO_CLOSE: 'https://audio.jukehost.co.uk/Whky4jETI3TKg8sshzRAoE7znGQoqWV0',
        ALREADY_INVEST_BUTTON_CLICK: 'https://audio.jukehost.co.uk/nXoAlWSNkkR8yTfwBykh0t60YytiqG8w',
        REFERRAL_SUCCESS_MODAL_OPEN: 'https://audio.jukehost.co.uk/AKcNCrYACkyVBmd1A6Yl18de4lO4ckMZ',
        REFERRAL_SUCCESS_MODAL_CLOSE: 'https://audio.jukehost.co.uk/Whky4jETI3TKg8sshzRAoE7znGQoqWV0'
    };

    // Sound Effects Pool System
    class SoundPool {
        constructor() {
            this.pools = {};
            this.maxInstances = 1;
            this.volume = 0.8;
            this.enabled = true;
            this.initPools();
        }
        
        initPools() {
            for (const [key, url] of Object.entries(SOUND_CONFIG)) {
                this.pools[key] = [];
                for (let i = 0; i < this.maxInstances; i++) {
                    const audio = new Audio(url);
                    audio.volume = this.volume;
                    audio.preload = 'auto';
                    this.pools[key].push(audio);
                }
            }
        }
        
        play(soundKey) {
            if (!this.enabled || !this.pools[soundKey]) return;
            
            const audioPool = this.pools[soundKey];
            let availableAudio = null;
            
            for (const audio of audioPool) {
                if (audio.paused || audio.ended) {
                    availableAudio = audio;
                    break;
                }
            }
            
            if (!availableAudio && audioPool.length > 0) {
                availableAudio = audioPool[0];
            }
            
            if (availableAudio) {
                availableAudio.currentTime = 0;
                availableAudio.play().catch(e => console.log('Audio play failed:', e));
            }
        }
        
        setVolume(volume) {
            this.volume = Math.max(0, Math.min(1, volume));
            for (const pool of Object.values(this.pools)) {
                for (const audio of pool) {
                    audio.volume = this.volume;
                }
            }
        }
        
        toggle(enabled) {
            this.enabled = enabled;
        }
    }
    
    // Global sound pool instance
    const soundPool = new SoundPool();
    
    // Firebase configuration (single configuration)
    const firebaseConfig = {
        apiKey: "AIzaSyD0Ne46PQqmvUnsq89GUJlKfLpWvsHmtbk",
        authDomain: "kimi-win-90b82.firebaseapp.com",
        databaseURL: "https://kimi-win-90b82-default-rtdb.asia-southeast1.firebasedatabase.app",
        projectId: "kimi-win-90b82",
        storageBucket: "kimi-win-90b82.appspot.com",
        messagingSenderId: "889222798634",
        appId: "1:889222798634:web:86770b996003152f19d253"
    };
    
    // Initialize Firebase (only once)
    if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
    const db = firebase.database();
    const auth = firebase.auth();
    
    // Enhanced Transaction ID Generator with 15-digit display IDs
    class TransactionIDGenerator {
        constructor() {
            this.incomeSerial = 1;
            this.outgoingSerial = 1;
            this.loadSerialNumbers();
            this.recentTransactionIds = new Set();
            this.migrationDone = localStorage.getItem('migration_v3_done') === 'true';
        }
        
        loadSerialNumbers() {
            const storedIncome = localStorage.getItem('transaction_income_serial');
            const storedOutgoing = localStorage.getItem('transaction_outgoing_serial');
            
            if (storedIncome) this.incomeSerial = parseInt(storedIncome);
            if (storedOutgoing) this.outgoingSerial = parseInt(storedOutgoing);
        }
        
        saveSerialNumbers() {
            localStorage.setItem('transaction_income_serial', this.incomeSerial.toString());
            localStorage.setItem('transaction_outgoing_serial', this.outgoingSerial.toString());
        }
        
        generateSecureUUID() {
            // Generate a secure UUID for internal use
            return 'TRX-' + crypto.randomUUID();
        }
        
        generate15DigitDisplayId() {
            // Generate 15-digit display ID: YYMMDDHHMMSS + random 3 digits
            const now = new Date();
            const year = now.getFullYear().toString().slice(-2);
            const month = (now.getMonth() + 1).toString().padStart(2, '0');
            const day = now.getDate().toString().padStart(2, '0');
            const hours = now.getHours().toString().padStart(2, '0');
            const minutes = now.getMinutes().toString().padStart(2, '0');
            const seconds = now.getSeconds().toString().padStart(2, '0');
            
            // Timestamp part (12 digits)
            const timestampPart = year + month + day + hours + minutes + seconds;
            
            // Random part (3 digits)
            const array = new Uint32Array(1);
            window.crypto.getRandomValues(array);
            const randomPart = (array[0] % 1000).toString().padStart(3, '0');
            
            // Combine to make 15 digits
            return timestampPart + randomPart;
        }
        
        generate15DigitForOldRecord() {
            // Generate 15-digit ID for migration of old records
            const array = new Uint32Array(2);
            window.crypto.getRandomValues(array);
            const randomNum = (array[0] * array[1]) % 1000000000000000;
            return randomNum.toString().padStart(15, '0');
        }
        
        generateTransactionPair(isIncome = true) {
            // Generate both internal UUID and display ID
            const internalUUID = this.generateSecureUUID();
            const displayID = this.generate15DigitDisplayId();
            
            return {
                internalId: internalUUID,
                displayId: displayID,
                isIncome: isIncome
            };
        }
        
        addRecentTransaction(transactionId) {
            this.recentTransactionIds.add(transactionId);
            // Clean up after 30 seconds
            setTimeout(() => {
                this.recentTransactionIds.delete(transactionId);
            }, 30000);
        }
        
        isRecentTransaction(transactionId) {
            return this.recentTransactionIds.has(transactionId);
        }
        
        markMigrationDone() {
            this.migrationDone = true;
            localStorage.setItem('migration_v3_done', 'true');
        }
        
        isMigrationDone() {
            return this.migrationDone;
        }
    }
    
    // App state
    let state = {
        balance: 0,
        uid: null,
        authed: false,
        investments: [],
        transactions: [],
        transactionRecords: [],
        redeemTransactions: [],
        plans: [],
        redeemCodes: [],
        usedRedeemCodes: [],
        profileData: null,
        unreadNotifications: 0,
        // Promotion data
        referralCode: null,
        referralEarnings: 0,
        totalReferrals: 0,
        hasUsedReferral: false,
        referredVia: null,
        referralHistory: {},
        referrals: {},
        // New referral notification state
        hasNewReferralNotification: false,
        lastViewedReferralTimestamp: 0,
        // Toast queue
        toastQueue: [],
        // Daily return investments
        dailyReturnInvestments: [],
        // Transaction ID Generator
        transactionIDGen: new TransactionIDGenerator(),
        // New: Track redeem code processing to prevent duplicates
        isRedeemingCode: false,
        // NEW: Track referral processing to prevent duplicates
        isProcessingReferral: false,
        // Migration tracking
        migrationInProgress: false
    };
    
    // Profile pictures
    const PROFILE_PICTURES = [
        'https://cdn-icons-png.flaticon.com/512/9203/9203764.png',
        'https://cdn-icons-png.flaticon.com/512/219/219986.png',
        'https://cdn-icons-png.flaticon.com/512/149/149071.png',
        'https://cdn-icons-png.flaticon.com/512/147/147144.png',
        'https://cdn-icons-png.flaticon.com/512/3135/3135715.png',
        'https://cdn-icons-png.flaticon.com/512/4140/4140047.png',
        'https://cdn-icons-png.flaticon.com/512/4140/4140048.png',
        'https://cdn-icons-png.flaticon.com/512/4333/4333609.png',
        'https://cdn-icons-png.flaticon.com/512/924/924874.png',
        'https://cdn-icons-png.flaticon.com/512/924/924875.png'
    ];
    
    // Modals for promotion section
    let rewardModal, referralRedeemedModal;
    
    // Toast debounce variables
    let lastToastTime = 0;
    let toastDebounceTimer = null;
    let activeToastIds = new Set();
    
    // ====================== UTILITY FUNCTIONS ====================== //
    function formatCurrency(amount) {
        return amount.toFixed(2);
    }
    
    function formatDate(timestamp) {
        if (!timestamp) return "N/A";
        const date = new Date(timestamp);
        return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
    }
    
    function displayAlert(alertElementId, message, isError = true) {
        const alertBox = document.getElementById(alertElementId);
        if (alertBox) {
            alertBox.textContent = message;
            alertBox.classList.remove('d-none', 'alert-success', 'alert-danger');
            alertBox.classList.add(isError ? 'alert-danger' : 'alert-success');
            setTimeout(() => {
                alertBox.classList.add('d-none');
            }, 5000);
        }
    }
    
    function getAppLinkWithReferral() {
        return appSettings.downloadLink + (state.referralCode ? `?ref=${state.referralCode}` : '');
    }
    
    // ====================== TOAST NOTIFICATION SYSTEM ====================== //
    function showToast(message, type = 'success', duration = 3000) {
        const now = Date.now();
        const DEBOUNCE_TIME = 500;
        
        if (toastDebounceTimer) {
            clearTimeout(toastDebounceTimer);
            toastDebounceTimer = null;
        }
        
        const toastContainer = document.getElementById('toastContainer');
        if (toastContainer) {
            const existingToasts = toastContainer.querySelectorAll('.toast.show');
            for (const toast of existingToasts) {
                const toastText = toast.querySelector('.toast-content span')?.textContent;
                if (toastText === message) {
                    return;
                }
            }
        }
        
        if (now - lastToastTime < DEBOUNCE_TIME) {
            toastDebounceTimer = setTimeout(() => {
                showToast(message, type, duration);
            }, DEBOUNCE_TIME - (now - lastToastTime));
            return;
        }
        
        lastToastTime = now;
        
        if (!toastContainer) return;
        
        const toastId = 'toast-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
        activeToastIds.add(toastId);
        
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.id = toastId;
        toast.dataset.message = message;
        
        toast.innerHTML = `
            <div class="toast-content">
                <span>${message}</span>
            </div>
        `;
        
        toastContainer.appendChild(toast);
        
        setTimeout(() => {
            toast.classList.add('show');
        }, 10);
        
        setTimeout(() => {
            toast.classList.remove('show');
            toast.classList.add('hide');
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
                activeToastIds.delete(toastId);
            }, 500);
        }, duration);
        
        return toast;
    }
    
    // ====================== UNIVERSAL REFERRAL SUCCESS MODAL ====================== //
    function showReferralSuccessModal() {
        const modal = document.getElementById('referralSuccessModal');
        if (modal) {
            modal.style.display = 'flex';
            soundPool.play('REFERRAL_SUCCESS_MODAL_OPEN');
        }
    }
    
    function closeReferralSuccessModal() {
        const modal = document.getElementById('referralSuccessModal');
        if (modal) {
            modal.style.display = 'none';
            soundPool.play('REFERRAL_SUCCESS_MODAL_CLOSE');
        }
    }
    
    // ====================== CORE AUTHENTICATION ====================== //
    function checkAuthState() {
        auth.onAuthStateChanged((user) => {
            if (user) {
                state.uid = user.uid;
                state.authed = true;
                subscribeBalance();
                loadAllData();
                // Run migration after data is loaded
                setTimeout(() => {
                    runGlobalMigration();
                }, 3000);
            } else {
                window.location.href = 'index.html';
            }
        });
    }
    
    function isAuthenticated() {
        const uid = localStorage.getItem('uid');
        if (uid) {
            state.uid = uid;
            state.authed = true;
            subscribeBalance();
            loadAllData();
            // Run migration after data is loaded
            setTimeout(() => {
                runGlobalMigration();
            }, 3000);
            return true;
        } else {
            window.location.href = 'index.html';
            return false;
        }
    }
    
    function getUserData() {
        const user = auth.currentUser;
        if (!user) return null;
        return {
            uid: user.uid,
            email: user.email || "guestuser",
            createdAt: Date.now(),
            lastSeen: Date.now()
        };
    }
    
    // ====================== DATA LOADING ====================== //
    function loadAllData() {
        loadProfileData();
        loadInvestmentHistory();
        loadTransactionHistory();
        loadRedeemTransactionHistory();
        loadPlans();
        loadRedeemCodes();
        loadUsedRedeemCodes();
        loadPromotionData();
        loadNotifications();
        loadDailyReturnInvestments();
        loadTransactionRecords();
    }
    
    // Firebase listeners management
    let firebaseListeners = [];
    
    function subscribeBalance() {
        if (!state.authed) return;
        
        const existingListener = firebaseListeners.find(l => l.type === 'balance');
        if (existingListener) {
            db.ref(existingListener.path).off('value', existingListener.callback);
            firebaseListeners = firebaseListeners.filter(l => l !== existingListener);
        }
        
        const callback = snapshot => {
            const userData = snapshot.val();
            if (userData) {
                state.balance = Number(userData.totalBalance || 0);
                state.referralEarnings = Number(userData.referralEarnings || 0);
                updateDisplay();
            }
        };
        
        db.ref(`appusers/${state.uid}`).on('value', callback);
        firebaseListeners.push({ type: 'balance', path: `appusers/${state.uid}`, callback });
    }
    
    function loadPromotionData() {
        if (!state.authed) return;
        
        const existingListener = firebaseListeners.find(l => l.type === 'promotion');
        if (existingListener) {
            db.ref(existingListener.path).off('value', existingListener.callback);
            firebaseListeners = firebaseListeners.filter(l => l !== existingListener);
        }
        
        const callback = snapshot => {
            const userData = snapshot.val();
            if (userData) {
                state.referralCode = userData.referralCode || null;
                state.referralEarnings = userData.referralEarnings || 0;
                state.totalReferrals = userData.totalReferrals || 0;
                if (state.totalReferrals === 0 && userData.Referrals) {
                    state.totalReferrals = Object.keys(userData.Referrals).length;
                }
                state.hasUsedReferral = userData.hasUsedReferral || false;
                state.referredVia = userData.referredVia || null;
                state.referralHistory = userData.history || {};
                state.referrals = userData.Referrals || {};
                
                refreshPromotionUI();
                checkForPendingRewards();
                checkForNewReferrals();
                updateTotalReferralsCount();
            }
        };
        
        db.ref(`appusers/${state.uid}`).on('value', callback);
        firebaseListeners.push({ type: 'promotion', path: `appusers/${state.uid}`, callback });
    }
    
    // ====================== ENHANCED TRANSACTION RECORDS SYSTEM ====================== //
    function loadTransactionRecords() {
        if (!state.authed) return;
        
        const existingListener = firebaseListeners.find(l => l.type === 'transactionRecords');
        if (existingListener) {
            db.ref(existingListener.path).off('value', existingListener.callback);
            firebaseListeners = firebaseListeners.filter(l => l !== existingListener);
        }
        
        const callback = snapshot => {
            const data = snapshot.val();
            state.transactionRecords = [];
            
            if (data) {
                Object.keys(data).forEach(key => {
                    const record = data[key];
                    record.id = key;
                    state.transactionRecords.push(record);
                });
                
                // Remove duplicate transaction records based on advanced matching
                removeDuplicateTransactionRecordsAdvanced();
                
                state.transactionRecords.sort((a, b) => b.timestamp - a.timestamp);
                updateTransactionRecordsDisplay();
            }
        };
        
        db.ref(`appusers/${state.uid}/transactionRecords`).on('value', callback);
        firebaseListeners.push({ type: 'transactionRecords', path: `appusers/${state.uid}/transactionRecords`, callback });
    }
    
    // ADVANCED Function to remove duplicate transaction records (6 out of 7 match)
    function removeDuplicateTransactionRecordsAdvanced() {
        if (!state.authed || state.transactionRecords.length === 0) return;
        
        const uniqueRecords = [];
        const seenKeys = new Set();
        const duplicateIds = [];
        
        // Group records by similarity
        for (let i = 0; i < state.transactionRecords.length; i++) {
            const record = state.transactionRecords[i];
            if (!record) continue;
            
            let isDuplicate = false;
            let duplicateKey = null;
            
            // Check against all unique records
            for (const uniqueRecord of uniqueRecords) {
                let matchCount = 0;
                const totalFields = 7;
                
                // Check each field for match
                if (record.type === uniqueRecord.type) matchCount++;
                if (record.transactionId === uniqueRecord.transactionId) matchCount++;
                if (Math.abs(record.amount - uniqueRecord.amount) < 0.01) matchCount++;
                if (record.description === uniqueRecord.description) matchCount++;
                if (record.transactionName === uniqueRecord.transactionName) matchCount++;
                // Check timestamp within 10 seconds window
                if (Math.abs(record.timestamp - uniqueRecord.timestamp) < 10000) matchCount++;
                if (Math.abs(record.balanceAfter - uniqueRecord.balanceAfter) < 0.01) matchCount++;
                
                // If 6 out of 7 fields match, consider it duplicate
                if (matchCount >= 5) {
                    isDuplicate = true;
                    duplicateKey = uniqueRecord.id;
                    break;
                }
            }
            
            if (!isDuplicate) {
                uniqueRecords.push(record);
                seenKeys.add(record.id);
            } else {
                duplicateIds.push(record.id);
            }
        }
        
        // Remove duplicates from Firebase if found
        if (duplicateIds.length > 0) {
            console.log(`Found ${duplicateIds.length} duplicate transaction records to remove`);
            const batch = {};
            duplicateIds.forEach(recordId => {
                batch[`appusers/${state.uid}/transactionRecords/${recordId}`] = null;
            });
            
            db.ref().update(batch)
                .then(() => {
                    console.log(`Removed ${duplicateIds.length} duplicate records`);
                    if (duplicateIds.length > 0) {
                        showToast(`Cleaned up ${duplicateIds.length} duplicate transactions`, 'info', 3000);
                    }
                })
                .catch(error => console.error('Error removing duplicate records:', error));
        }
        
        // Update state with unique records
        if (duplicateIds.length > 0) {
            state.transactionRecords = uniqueRecords;
        }
    }
    
    // GLOBAL MIGRATION FUNCTION - Removes duplicates from entire database
    async function runGlobalMigration() {
        if (!state.authed || state.migrationInProgress || state.transactionIDGen.isMigrationDone()) return;
        
        state.migrationInProgress = true;
        showToast('Running system optimization...', 'info', 5000);
        
        try {
            // Step 1: Get all transaction records
            const snapshot = await db.ref(`appusers/${state.uid}/transactionRecords`).once('value');
            const allRecords = snapshot.val();
            
            if (!allRecords) {
                state.transactionIDGen.markMigrationDone();
                state.migrationInProgress = false;
                return;
            }
            
            const recordsMap = new Map();
            const duplicateKeys = [];
            
            // Convert to array for processing
            const recordsArray = Object.entries(allRecords).map(([key, record]) => ({
                key,
                ...record
            }));
            
            // Step 2: Identify duplicates using advanced matching (6 out of 7)
            for (let i = 0; i < recordsArray.length; i++) {
                const record1 = recordsArray[i];
                let isDuplicate = false;
                
                for (let j = i + 1; j < recordsArray.length; j++) {
                    const record2 = recordsArray[j];
                    
                    let matchCount = 0;
                    const totalFields = 7;
                    
                    // Check each field for match
                    if (record1.type === record2.type) matchCount++;
                    if (record1.transactionId === record2.transactionId) matchCount++;
                    if (Math.abs(record1.amount - record2.amount) < 0.01) matchCount++;
                    if (record1.description === record2.description) matchCount++;
                    if (record1.transactionName === record2.transactionName) matchCount++;
                    // Check timestamp within 10 seconds window
                    if (Math.abs(record1.timestamp - record2.timestamp) < 10000) matchCount++;
                    if (Math.abs(record1.balanceAfter - record2.balanceAfter) < 0.01) matchCount++;
                    
                    // If 6 out of 7 fields match, mark as duplicate
                    if (matchCount >= 6) {
                        // Keep the one with earlier timestamp or lower key
                        const keepKey = record1.timestamp <= record2.timestamp ? record2.key : record1.key;
                        duplicateKeys.push(keepKey);
                        isDuplicate = true;
                        break;
                    }
                }
                
                // Step 3: Migrate old records to new format (add displayId if missing)
                if (!record1.displayId) {
                    const displayId = state.transactionIDGen.generate15DigitForOldRecord();
                    await db.ref(`appusers/${state.uid}/transactionRecords/${record1.key}/displayId`).set(displayId);
                    
                    // Add internalId if missing
                    if (!record1.internalId) {
                        const internalId = state.transactionIDGen.generateSecureUUID();
                        await db.ref(`appusers/${state.uid}/transactionRecords/${record1.key}/internalId`).set(internalId);
                    }
                }
            }
            
            // Step 4: Remove duplicates in batch
            if (duplicateKeys.length > 0) {
                const batch = {};
                duplicateKeys.forEach(key => {
                    batch[`appusers/${state.uid}/transactionRecords/${key}`] = null;
                });
                
                await db.ref().update(batch);
                console.log(`Migration: Removed ${duplicateKeys.length} duplicate records`);
            }
            
            // Step 5: Mark migration as done
            state.transactionIDGen.markMigrationDone();
            showToast('System optimization completed!', 'success', 3000);
            
        } catch (error) {
            console.error('Migration error:', error);
            showToast('Migration failed, will retry later', 'error', 3000);
        } finally {
            state.migrationInProgress = false;
        }
    }
    
    // NEW: Enhanced saveTransactionRecord function with 15-digit display IDs
    function saveTransactionRecord(type, amount, balanceAfter, description, transactionName, isIncome = true) {
        if (!state.authed) return Promise.resolve();
        
        // Generate transaction pair (internal UUID + 15-digit display ID)
        const trxPair = state.transactionIDGen.generateTransactionPair(isIncome);
        const internalId = trxPair.internalId;
        const displayId = trxPair.displayId;
        
        const timestamp = Date.now();
        const transactionRecord = {
            // Internal UUID (hidden from users)
            internalId: internalId,
            
            // 15-digit Display ID (shown to users)
            displayId: displayId,
            
            // Legacy transactionId for compatibility (contains both)
            transactionId: `${displayId}-${internalId}`,
            
            // Transaction details
            type: type,
            amount: amount,
            description: description,
            transactionName: transactionName,
            timestamp: timestamp,
            balanceAfter: balanceAfter,
            isIncome: isIncome,
            transactionType: isIncome ? 'added' : 'deducted',
            
            // Metadata
            version: '3.0',
            format: '15-digit-display'
        };
        
        // Check for duplicates before saving
        return db.ref(`appusers/${state.uid}/transactionRecords`).once('value').then(snapshot => {
            const existingRecords = snapshot.val() || {};
            let isDuplicate = false;
            let duplicateKey = null;
            
            // Advanced duplicate detection (6 out of 7 match)
            Object.keys(existingRecords).forEach(key => {
                const record = existingRecords[key];
                
                let matchCount = 0;
                const totalFields = 7;
                
                // Check each field for match
                if (record.type === type) matchCount++;
                if (Math.abs(record.amount - amount) < 0.01) matchCount++;
                if (record.description === description) matchCount++;
                if (record.transactionName === transactionName) matchCount++;
                // Check timestamp within 10 seconds window
                if (Math.abs(record.timestamp - timestamp) < 10000) matchCount++;
                if (Math.abs(record.balanceAfter - balanceAfter) < 0.01) matchCount++;
                // Check if displayId exists and matches
                if (record.displayId === displayId) matchCount++;
                
                // If 6 out of 7 fields match, consider it duplicate
                if (matchCount >= 6) {
                    isDuplicate = true;
                    duplicateKey = key;
                }
            });
            
            if (!isDuplicate) {
                // Mark transaction ID as recently used
                state.transactionIDGen.addRecentTransaction(internalId);
                
                // Save the transaction
                return db.ref(`appusers/${state.uid}/transactionRecords`).push(transactionRecord)
                    .then(ref => {
                        console.log('Transaction saved:', { internalId, displayId });
                        return { ref, displayId, internalId };
                    });
            } else {
                console.log('Duplicate transaction detected, skipping:', displayId);
                return Promise.resolve();
            }
        }).catch(error => {
            console.error('Error checking for duplicate transactions:', error);
            // Fallback: Save anyway to prevent data loss
            state.transactionIDGen.addRecentTransaction(internalId);
            return db.ref(`appusers/${state.uid}/transactionRecords`).push(transactionRecord);
        });
    }
    
    function updateTransactionRecordsDisplay() {
        const historyContainer = document.getElementById('historyEntries');
        if (!historyContainer) return;
        
        historyContainer.innerHTML = '';
        
        if (state.transactionRecords.length === 0) {
            historyContainer.innerHTML = '<div class="nohistory-item">No transaction records yet</div>';
            return;
        }
        
        // Sort by timestamp (newest first)
        const sortedRecords = [...state.transactionRecords].sort((a, b) => b.timestamp - a.timestamp);
        
        // Remove any potential duplicates in the display
        const displayedRecords = [];
        const seenDisplayIds = new Set();
        
        sortedRecords.forEach(record => {
            // Use displayId for display, fallback to first 15 chars of transactionId
            const displayId = record.displayId || 
                             (record.transactionId && record.transactionId.substring(0, 15)) || 
                             'N/A';
            
            if (!seenDisplayIds.has(displayId)) {
                seenDisplayIds.add(displayId);
                displayedRecords.push({...record, displayId: displayId});
            }
        });
        
        displayedRecords.forEach(record => {
            const transactionItem = document.createElement('div');
            transactionItem.className = 'transaction-item';
            
            const amountClass = record.isIncome ? 'transaction-positive' : 'transaction-negative';
            const amountSign = record.isIncome ? '+' : '-';
            const transactionTypeText = record.isIncome ? 'Added' : 'deducted';
            
            let transactionName = record.transactionName || record.description || 'Transaction';
            
            // Map transaction types to proper names
            if (record.type === 'referral_earned') {
                transactionName = 'Affiliate Rebate';
            } else if (record.type === 'referral_reward') {
                transactionName = 'Referral Reward';
            } else if (record.type === 'redeem') {
                transactionName = 'Redeem Rewards';
            } else if (record.type === 'investment') {
                transactionName = record.description || 'Investment';
            } else if (record.type === 'return') {
                transactionName = 'Investment Return';
            } else if (record.type === 'daily_return') {
                transactionName = 'Daily Return';
            }
            
            // Get the full transaction ID for copying (includes UUID)
            const fullTransactionId = record.transactionId || record.internalId || record.displayId || 'N/A';
            
            // Format display ID nicely (15 digits)
            const displayId = record.displayId || 
                            (record.transactionId && record.transactionId.substring(0, 15)) || 
                            'N/A';
            
            // Format as XXX-XXXXX-XXXXXX for better readability
            const formattedDisplayId = displayId.length === 15 ? 
                `${displayId.slice(0, 3)}-${displayId.slice(3, 8)}-${displayId.slice(8, 15)}` : 
                displayId;
            
            transactionItem.innerHTML = `
                <div class="transaction-header">
                    <div class="transaction-type">${transactionName}</div>
                    <div class="transaction-amount ${amountClass}">${amountSign}₹${Math.abs(record.amount).toFixed(2)}</div>
                </div>
                <div class="transaction-details">
                    <div>${record.description || ''}</div>
                    <div>Type: ${transactionTypeText}</div>
                </div>
                <div class="transaction-id-container">
                    <span class="display-id">${formattedDisplayId}</span>
                    <button class="copy-transaction-id" onclick="copyTransactionId('${fullTransactionId}')" 
                            title="Copy full transaction ID (includes security code)">
                        <i class="fas fa-copy"></i>
                    </button>
                    <div class="transaction-date">${formatIndianTimestamp(record.timestamp)}</div>
                </div>
            `;
            
            historyContainer.appendChild(transactionItem);
        });
    }
    
    function copyTransactionId(fullTransactionId) {
        navigator.clipboard.writeText(fullTransactionId).then(() => {
            showToast('Full Transaction ID copied!', 'success');
            soundPool.play('COPY_BUTTON_CLICK');
        }).catch(err => {
            showToast('Failed to copy', 'error');
        });
    }
    
    // ====================== PERIODIC DUPLICATE CLEANUP ====================== //
    function scheduleDuplicateCleanup() {
        // Run cleanup every 5 minutes
        setInterval(() => {
            if (state.authed && state.transactionRecords.length > 0) {
                removeDuplicateTransactionRecordsAdvanced();
            }
        }, 300000);
        
        // Also run cleanup when history section is opened
        const historyNav = document.querySelector('.nav-item[data-section="history"]');
        if (historyNav) {
            historyNav.addEventListener('click', () => {
                setTimeout(() => {
                    removeDuplicateTransactionRecordsAdvanced();
                }, 1000);
            });
        }
    }
    
    // ====================== REFERRAL COUNTING SYSTEM ====================== //
    function updateTotalReferralsCount() {
        if (!state.authed) return;
        
        let uniqueReferrals = new Set();
        
        // Count from referral history
        for (const key in state.referralHistory) {
            const entry = state.referralHistory[key];
            if (entry.type === 'referral_earned') {
                uniqueReferrals.add(entry.from);
            }
        }
        
        // Count from referrals object
        for (const key in state.referrals) {
            uniqueReferrals.add(key);
        }
        
        const actualCount = uniqueReferrals.size;
        
        // Update Firebase if count is different
        if (actualCount !== state.totalReferrals) {
            state.totalReferrals = actualCount;
            db.ref(`appusers/${state.uid}/totalReferrals`).set(actualCount);
        }
        
        // Update UI
        const activeReferralsElement = document.getElementById('active-referrals');
        if (activeReferralsElement) {
            activeReferralsElement.textContent = actualCount;
        }
    }
    
    // ====================== NEW DAILY RETURN INVESTMENT SYSTEM ====================== //
    function loadDailyReturnInvestments() {
        if (!state.authed) return;
        
        const existingListener = firebaseListeners.find(l => l.type === 'dailyReturnInvestments');
        if (existingListener) {
            db.ref(existingListener.path).off('value', existingListener.callback);
            firebaseListeners = firebaseListeners.filter(l => l !== existingListener);
        }
        
        const callback = snapshot => {
            const data = snapshot.val();
            state.dailyReturnInvestments = [];
            
            if (data) {
                Object.keys(data).forEach(key => {
                    const investment = data[key];
                    investment.id = key;
                    state.dailyReturnInvestments.push(investment);
                });
                
                checkDailyReturns();
                updateInvestmentButtons();
            }
        };
        
        db.ref(`appusers/${state.uid}/dailyReturnInvestments`).on('value', callback);
        firebaseListeners.push({ type: 'dailyReturnInvestments', path: `appusers/${state.uid}/dailyReturnInvestments`, callback });
    }
    
    function updateInvestmentButtons() {
        state.plans.forEach(plan => {
            const planCard = document.getElementById(`plan-card-${plan.id}`);
            if (!planCard) return;
            
            const investButton = planCard.querySelector('.invest-btn');
            const claimButton = planCard.querySelector('.claim-returns-btn');
            const isDailyReturnPlan = plan.dailyReturnAmount || plan.dailyReturn || plan.totalDays || plan.days;
            
            if (!isDailyReturnPlan) return;
            
            // Check for active investment in this plan
            const activeInvestment = state.dailyReturnInvestments.find(inv => 
                inv.planId === plan.id && inv.status === 'active' && inv.remainingDays > 0
            );
            
            if (activeInvestment) {
                // Hide invest button, show claim button
                if (investButton) investButton.style.display = 'none';
                
                // Create claim button if it doesn't exist
                if (!claimButton) {
                    const newClaimButton = document.createElement('button');
                    newClaimButton.className = 'claim-returns-btn';
                    newClaimButton.textContent = 'Claim Returns';
                    newClaimButton.onclick = () => claimDailyReturn(activeInvestment.id, plan.id);
                    
                    // Check if returns are matured
                    const now = Date.now();
                    const today = new Date(now);
                    const todayStr = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
                    const lastReturnDate = activeInvestment.lastReturnDate || 0;
                    const lastReturnDay = new Date(lastReturnDate);
                    const lastReturnDayStr = lastReturnDate ? 
                        `${lastReturnDay.getFullYear()}-${lastReturnDay.getMonth() + 1}-${lastReturnDay.getDate()}` : '';
                    
                    if (lastReturnDayStr !== todayStr && activeInvestment.remainingDays > 0) {
                        newClaimButton.disabled = false;
                        newClaimButton.classList.add('enabled');
                    } else {
                        newClaimButton.disabled = true;
                        newClaimButton.classList.remove('enabled');
                    }
                    
                    // Add daily return info section
                    let dailyReturnSection = planCard.querySelector('.daily-return-section');
                    if (!dailyReturnSection) {
                        dailyReturnSection = document.createElement('div');
                        dailyReturnSection.className = 'daily-return-section';
                        
                        const dailyReturnAmount = parseFloat(plan.dailyReturnAmount || plan.dailyReturn || 0);
                        const totalDays = parseInt(plan.totalDays || plan.days || 0);
                        const daysCompleted = totalDays - activeInvestment.remainingDays;
                        const progressPercentage = (daysCompleted / totalDays) * 100;
                        
                        dailyReturnSection.innerHTML = `
                            <div class="daily-return-info">
                                <span>Daily Return: ₹${dailyReturnAmount.toFixed(2)}</span>
                                <span>Days: ${daysCompleted}/${totalDays}</span>
                            </div>
                            <div class="return-progress">
                                <div class="return-progress-bar" style="width: ${progressPercentage}%"></div>
                            </div>
                        `;
                        
                        planCard.insertBefore(dailyReturnSection, planCard.querySelector('.investment-status'));
                    }
                    
                    planCard.insertBefore(newClaimButton, dailyReturnSection.nextSibling);
                } else {
                    // Update existing claim button
                    const now = Date.now();
                    const today = new Date(now);
                    const todayStr = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
                    const lastReturnDate = activeInvestment.lastReturnDate || 0;
                    const lastReturnDay = new Date(lastReturnDate);
                    const lastReturnDayStr = lastReturnDate ? 
                        `${lastReturnDay.getFullYear()}-${lastReturnDay.getMonth() + 1}-${lastReturnDay.getDate()}` : '';
                    
                    if (lastReturnDayStr !== todayStr && activeInvestment.remainingDays > 0) {
                        claimButton.disabled = false;
                        claimButton.classList.add('enabled');
                        claimButton.textContent = 'Claim Returns';
                    } else if (activeInvestment.remainingDays <= 0) {
                        claimButton.disabled = true;
                        claimButton.classList.remove('enabled');
                        claimButton.textContent = 'All Returns Claimed';
                    } else {
                        claimButton.disabled = true;
                        claimButton.classList.remove('enabled');
                        claimButton.textContent = 'Claim Returns';
                    }
                }
            } else {
                // No active investment, show invest button
                if (investButton) {
                    investButton.style.display = 'flex';
                    const currentStocks = plan.currentStocks || 0;
                    const totalStocks = parseInt(plan.planstocks) || 0;
                    const availableStocks = totalStocks - currentStocks;
                    
                    if (availableStocks <= 0) {
                        investButton.disabled = true;
                        investButton.textContent = 'Out of Stock';
                    } else {
                        investButton.disabled = false;
                        investButton.textContent = 'Invest Now';
                    }
                }
                
                // Remove claim button if it exists
                if (claimButton) {
                    claimButton.remove();
                }
                
                // Remove daily return section
                const dailyReturnSection = planCard.querySelector('.daily-return-section');
                if (dailyReturnSection) {
                    dailyReturnSection.remove();
                }
            }
        });
    }
    
    function checkDailyReturns() {
        if (!state.authed || !state.dailyReturnInvestments.length) return;
        
        const now = Date.now();
        const today = new Date(now);
        const todayStr = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
        
        state.dailyReturnInvestments.forEach(investment => {
            if (investment.status === 'active') {
                const lastReturnDate = investment.lastReturnDate || 0;
                const lastReturnDay = new Date(lastReturnDate);
                const lastReturnDayStr = lastReturnDate ? 
                    `${lastReturnDay.getFullYear()}-${lastReturnDay.getMonth() + 1}-${lastReturnDay.getDate()}` : '';
                
                if (lastReturnDayStr !== todayStr && investment.remainingDays > 0) {
                    updateInvestmentButtons();
                }
            }
        });
    }
    
    function claimDailyReturn(investmentId, planId) {
        if (!state.authed) {
            window.location.href = 'index.html';
            return;
        }
        
        soundPool.play('DEFAULT_CLICK');
        
        const investment = state.dailyReturnInvestments.find(inv => inv.id === investmentId);
        const plan = state.plans.find(p => p.id === planId);
        
        if (!investment || !plan) {
            showToast('Investment not found', 'error');
            return;
        }
        
        if (investment.remainingDays <= 0) {
            showToast('All returns have been claimed', 'warning');
            return;
        }
        
        const dailyReturnAmount = parseFloat(plan.dailyReturnAmount || plan.dailyReturn || 0);
        const now = Date.now();
        const today = new Date(now);
        const todayStr = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
        const lastReturnDate = investment.lastReturnDate || 0;
        const lastReturnDay = new Date(lastReturnDate);
        const lastReturnDayStr = lastReturnDate ? 
            `${lastReturnDay.getFullYear()}-${lastReturnDay.getMonth() + 1}-${lastReturnDay.getDate()}` : '';
        
        if (lastReturnDayStr === todayStr) {
            showToast('Today\'s return already claimed', 'warning');
            return;
        }
        
        showLoading();
        
        const updates = {};
        updates[`appusers/${state.uid}/dailyReturnInvestments/${investmentId}/remainingDays`] = investment.remainingDays - 1;
        updates[`appusers/${state.uid}/dailyReturnInvestments/${investmentId}/lastReturnDate`] = now;
        updates[`appusers/${state.uid}/dailyReturnInvestments/${investmentId}/lastReturnAmount`] = dailyReturnAmount;
        updates[`appusers/${state.uid}/dailyReturnInvestments/${investmentId}/totalReturnsReceived`] = (investment.totalReturnsReceived || 0) + dailyReturnAmount;
        
        if (investment.remainingDays - 1 <= 0) {
            updates[`appusers/${state.uid}/dailyReturnInvestments/${investmentId}/status`] = 'completed';
            updates[`appusers/${state.uid}/dailyReturnInvestments/${investmentId}/completionDate`] = now;
        }
        
        db.ref('appusers/' + state.uid).transaction(user => {
            if (!user) return user;
            
            let bal = Number(user.totalBalance || 0);
            let nextBalance = bal + dailyReturnAmount;
            user.totalBalance = nextBalance;
            
            return user;
        }).then(() => {
            return db.ref().update(updates);
        }).then(() => {
            saveTransactionRecord('daily_return', dailyReturnAmount, state.balance + dailyReturnAmount, 
                `Daily Return - ${plan.plantitle} (Day ${plan.totalDays - (investment.remainingDays - 1)}/${plan.totalDays})`,
                'Daily Return', true);
            
            hideLoading();
            showToast(`₹${dailyReturnAmount.toFixed(2)} added to balance!`, 'success');
            
            investment.remainingDays -= 1;
            investment.lastReturnDate = now;
            investment.totalReturnsReceived = (investment.totalReturnsReceived || 0) + dailyReturnAmount;
            
            if (investment.remainingDays <= 0) {
                investment.status = 'completed';
                investment.completionDate = now;
            }
            
            updateInvestmentButtons();
            
        }).catch(error => {
            hideLoading();
            showToast('Failed to claim return', 'error');
            console.error('Error claiming daily return:', error);
        });
    }
    
    function saveDailyReturnInvestment(planId, planName, amount, dailyReturnAmount, totalDays) {
        if (!state.authed) return;
        
        const investment = {
            type: 'daily_return',
            planId: planId,
            planName: planName,
            amount: amount,
            dailyReturnAmount: dailyReturnAmount,
            totalDays: totalDays,
            remainingDays: totalDays,
            status: 'active',
            startDate: Date.now(),
            lastReturnDate: 0,
            totalReturnsReceived: 0
        };
        
        return db.ref(`appusers/${state.uid}/dailyReturnInvestments`).push(investment);
    }
    
    // ====================== NEW REFERRAL NOTIFICATION SYSTEM ====================== //
    function checkForNewReferrals() {
        const lastViewedKey = `lastViewedReferral_${state.uid}`;
        state.lastViewedReferralTimestamp = parseInt(localStorage.getItem(lastViewedKey)) || 0;
        
        let latestReferralTimestamp = 0;
        let hasNewReferral = false;
        
        for (const key in state.referralHistory) {
            const entry = state.referralHistory[key];
            if (entry.type === 'referral_earned') {
                if (entry.timestamp > state.lastViewedReferralTimestamp) {
                    latestReferralTimestamp = Math.max(latestReferralTimestamp, entry.timestamp);
                    hasNewReferral = true;
                }
            }
        }
        
        for (const key in state.referrals) {
            const referral = state.referrals[key];
            if (referral.timestamp > state.lastViewedReferralTimestamp) {
                latestReferralTimestamp = Math.max(latestReferralTimestamp, referral.timestamp);
                hasNewReferral = true;
            }
        }
        
        state.hasNewReferralNotification = hasNewReferral;
        updateReferralNotificationDot();
        
        const promotionSection = document.getElementById('promotion');
        if (promotionSection && promotionSection.classList.contains('active')) {
            markReferralNotificationAsViewed();
        }
    }
    
    function updateReferralNotificationDot() {
        const referralDot = document.getElementById('referralNotificationDot');
        if (referralDot) {
            if (state.hasNewReferralNotification) {
                referralDot.classList.remove('hidden');
            } else {
                referralDot.classList.add('hidden');
            }
        }
    }
    
    function markReferralNotificationAsViewed() {
        if (!state.uid) return;
        
        const lastViewedKey = `lastViewedReferral_${state.uid}`;
        state.lastViewedReferralTimestamp = Date.now();
        localStorage.setItem(lastViewedKey, state.lastViewedReferralTimestamp.toString());
        
        state.hasNewReferralNotification = false;
        updateReferralNotificationDot();
    }
    
    // ====================== PROMOTION FUNCTIONS ====================== //
    function refreshPromotionUI() {
        if (!state.uid) return;
        
        const availableBalance = document.getElementById('available-balance');
        const totalEarnings = document.getElementById('total-earnings');
        const activeReferrals = document.getElementById('active-referrals');
        const userReferralCode = document.getElementById('user-referral-code');
        const appLink = document.getElementById('app-link');
        
        if (availableBalance) availableBalance.textContent = formatCurrency(state.balance);
        if (totalEarnings) totalEarnings.textContent = formatCurrency(state.referralEarnings);
        if (activeReferrals) activeReferrals.textContent = state.totalReferrals;
        if (userReferralCode) userReferralCode.textContent = state.referralCode || 'Not generated';
        if (appLink) appLink.value = getAppLinkWithReferral();
        
        updateReferralHistoryTable();
    }
    
    function checkForPendingRewards() {
        let hasNewRewards = false;
        let rewardCount = 0;
        let processedKeys = [];
        
        for (const key in state.referralHistory) {
            const entry = state.referralHistory[key];
            if (entry.type === 'referral_earned' && !entry.notified) {
                hasNewRewards = true;
                rewardCount++;
                processedKeys.push(key);
                
                db.ref(`appusers/${state.uid}/history/${key}/notified`).set(true);
            }
        }
        
        if (hasNewRewards) {
            processedKeys.forEach(key => {
                if (state.referralHistory[key]) {
                    state.referralHistory[key].notified = true;
                }
            });
            
            showToast(`You earned referral reward${rewardCount > 1 ? 's' : ''}! Total: ₹${rewardCount * appSettings.referralReward}`, 'success');
            showReferralSuccessModal();
        }
    }
    
    // App settings
    const appSettings = {
        referralReward: 25,
        downloadLink: "https://kamaaikendra.github.io/Kimi-2026/"
    };
    
    // ====================== PROMOTION UI & SHARING ====================== //
    let currentPage = 1;
    const itemsPerPage = 100;
    
    function updateReferralHistoryTable(page = 1) {
        const tableBody = document.getElementById('referral-history-table-body');
        const paginationContainer = document.getElementById('referral-history-pagination');
        currentPage = page;
        
        if (!tableBody) return;
        
        let tableData = [];
        let processedIds = new Set();
        
        // Process referral earnings (remove duplicates)
        for (const [key, entry] of Object.entries(state.referralHistory || {})) {
            if (entry.type === 'referral_earned' && !processedIds.has(entry.from)) {
                const referralData = state.referrals[entry.from] || {};
                tableData.push({
                    uid: entry.from,
                    joinDate: entry.timestamp,
                    amount: entry.amount,
                    mode: 'referred',
                    status: 'active',
                    nameEmail: referralData.email || 'N/A'
                });
                processedIds.add(entry.from);
            }
        }
        
        // Process referral used
        if (state.hasUsedReferral && state.referredVia) {
            const usedEntry = Object.values(state.referralHistory || {}).find(entry => 
                entry.type === 'referral_used');
            if (usedEntry && !processedIds.has('used')) {
                tableData.push({
                    uid: 'N/A',
                    joinDate: usedEntry.timestamp || Date.now(),
                    amount: appSettings.referralReward,
                    mode: state.referredVia,
                    status: 'completed',
                    nameEmail: getUserData().email || 'N/A'
                });
                processedIds.add('used');
            }
        }
        
        // Process current referrals (remove duplicates)
        for (const [userId, referral] of Object.entries(state.referrals || {})) {
            if (!processedIds.has(userId)) {
                tableData.push({
                    uid: userId,
                    joinDate: referral.timestamp,
                    amount: referral.earned || 0,
                    mode: 'referred',
                    status: referral.status || 'active',
                    nameEmail: referral.email || 'N/A'
                });
                processedIds.add(userId);
            }
        }
        
        tableData.sort((a, b) => b.joinDate - a.joinDate);
        
        if (tableData.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center py-3 text-white-50">
                        <i class="fas fa-history fa-2x mb-2"></i>
                        <p>No referral activity yet</p>
                    </td>
                </tr>
            `;
            if (paginationContainer) paginationContainer.innerHTML = '';
            return;
        }
        
        const startIdx = (page - 1) * itemsPerPage;
        const paginatedData = tableData.slice(startIdx, startIdx + itemsPerPage);
        
        let tableContent = '';
        
        paginatedData.forEach((item, index) => {
            const rowNumber = startIdx + index + 1;
            const shortUid = item.uid.length > 8 ? item.uid.substring(0, 8) + '...' : item.uid;
            
            tableContent += `
                <tr>
                    <td>${shortUid}</td>
                    <td>${formatDate(item.joinDate)}</td>
                    <td>₹${item.amount}</td>
                    <td>
                        <span class="${item.mode === 'referred' ? 'mode-referred' : 'mode-code'}">
                            ${item.mode === 'referred' ? 'Referred' : item.mode}
                        </span>
                    </td>
                    <td>
                        <span class="status-badge ${item.status === 'active' ? 'status-active' : 
                            item.status === 'pending' ? 'status-pending' : 'status-completed'}">
                            ${item.status}
                        </span>
                    </td>
                    <td>${item.nameEmail}</td>
                </tr>
            `;
        });
        
        tableBody.innerHTML = tableContent;
        
        if (paginationContainer && tableData.length > itemsPerPage) {
            const totalPages = Math.ceil(tableData.length / itemsPerPage);
            let paginationContent = '';
            
            if (page > 1) {
                paginationContent += `<button class="pagination-btn" onclick="updateReferralHistoryTable(${page - 1})">
                    <i class="fas fa-chevron-left"></i>
                </button>`;
            }
            
            paginationContent += `<span class="mx-3 text-white">Page ${page} of ${totalPages}</span>`;
            
            if (page < totalPages) {
                paginationContent += `<button class="pagination-btn" onclick="updateReferralHistoryTable(${page + 1})">
                    <i class="fas fa-chevron-right"></i>
                </button>`;
            }
            
            paginationContainer.innerHTML = paginationContent;
        } else if (paginationContainer) {
            paginationContainer.innerHTML = '';
        }
    }
    
    // ====================== SHARING FUNCTIONS (UPDATED) ====================== //
    function shareOnPlatformPromo(platform) {
        const shareMessage = `Join me using my referral code ${state.referralCode} and earn ₹${appSettings.referralReward}! Download the app here: ${getAppLinkWithReferral()}`;
        let shareUrl = '';
        
        switch (platform) {
            case 'whatsapp':
                shareUrl = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;
                break;
            case 'facebook':
                shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(getAppLinkWithReferral())}"e=${encodeURIComponent(shareMessage)}`;
                break;
            case 'twitter':
                shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareMessage)}`;
                break;
            case 'instagram':
                copyToClipboard(shareMessage, null);
                showToast('Link copied to clipboard! Paste it in Instagram', 'success');
                hideShareModal();
                return;
            case 'telegram':
                shareUrl = `https://t.me/share/url?url=${encodeURIComponent(getAppLinkWithReferral())}&text=${encodeURIComponent(shareMessage)}`;
                break;
            case 'email':
                shareUrl = `mailto:?subject=Join me and earn ₹${appSettings.referralReward}&body=${encodeURIComponent(shareMessage)}`;
                break;
            default:
                copyToClipboard(shareMessage, null);
                showToast('Copied Successfully', 'success');
                hideShareModal();
                return;
        }
        
        if (shareUrl) {
            window.open(shareUrl, '_blank');
        }
        hideShareModal();
    }
    
    async function copyToClipboard(text, buttonId) {
        try {
            await navigator.clipboard.writeText(text);
            showToast('Copied Successfully', 'success');
            
            if (buttonId) {
                const button = document.getElementById(buttonId);
                if (button) {
                    soundPool.play('COPY_BUTTON_CLICK');
                    const originalText = button.innerHTML;
                    button.innerHTML = '<i class="fas fa-check"></i> Copied';
                    setTimeout(() => {
                        button.innerHTML = originalText;
                    }, 2000);
                }
            } else {
                soundPool.play('COPY_BUTTON_CLICK');
            }
        } catch (err) {
            console.error('Failed to copy:', err);
            showToast('Failed to Copy', 'error');
        }
    }
    
    function showShareModal() {
        const shareModal = document.getElementById('shareModalPromo');
        if (shareModal) shareModal.classList.add('active');
    }
    
    function hideShareModal() {
        const shareModal = document.getElementById('shareModalPromo');
        if (shareModal) shareModal.classList.remove('active');
    }
    
    // ====================== PROFILE FUNCTIONS ====================== //
    function loadProfileData() {
        if (!state.authed) return;
        
        db.ref(`appusers/${state.uid}/profile`).once('value').then(snapshot => {
            const firebaseProfile = snapshot.val();
            
            if (firebaseProfile && firebaseProfile.name) {
                state.profileData = firebaseProfile;
                updateProfileButtonImage();
            } else {
                const savedProfile = localStorage.getItem(`profile_${state.uid}`);
                
                if (savedProfile) {
                    const legacyProfile = JSON.parse(savedProfile);
                    state.profileData = {
                        name: legacyProfile.name || '',
                        profilePic: legacyProfile.profilePic || PROFILE_PICTURES[0],
                        selectedPicIndex: legacyProfile.selectedPicIndex || 0
                    };
                    saveProfileToFirebase();
                } else {
                    setTimeout(() => {
                        if (!state.profileData || !state.profileData.name) {
                            showNameEntryPopup();
                        }
                    }, 1000);
                    
                    state.profileData = {
                        name: '',
                        profilePic: PROFILE_PICTURES[0],
                        selectedPicIndex: 0
                    };
                }
            }
            
            updateProfileButtonImage();
        });
    }
    
    function saveProfileToFirebase() {
        if (!state.authed || !state.profileData) return;
        
        return db.ref(`appusers/${state.uid}/profile`).set(state.profileData);
    }
    
    function updateProfileButtonImage() {
        if (state.profileData && state.profileData.profilePic) {
            const profileButton = document.getElementById('profileButton');
            if (profileButton) {
                profileButton.style.backgroundImage = `url('${state.profileData.profilePic}')`;
                profileButton.style.backgroundSize = '100% 100%';
            }
        }
    }
    
    function showNameEntryPopup() {
        document.getElementById('nameEntryOverlay').style.display = 'flex';
    }
    
    function saveUserName() {
        const name = document.getElementById('nameInput').value.trim();
        
        if (!name) {
            showPopup('Error', 'Please enter your name');
            soundPool.play('ALERT_MODAL_OPEN');
            return;
        }
        
        if (name.length < 2) {
            showPopup('Error', 'Name must be at least 2 characters long');
            soundPool.play('ALERT_MODAL_OPEN');
            return;
        }
        
        if (!state.profileData) {
            state.profileData = {
                name: name,
                profilePic: PROFILE_PICTURES[0],
                selectedPicIndex: 0
            };
        } else {
            state.profileData.name = name;
        }
        
        saveProfileToFirebase().then(() => {
            document.getElementById('nameEntryOverlay').style.display = 'none';
            updateProfileButtonImage();
            showPopup('Success', 'Welcome to kamaai Kendra!');
            soundPool.play('ALERT_MODAL_OPEN');
        }).catch(error => {
            showPopup('Error', 'Failed to save name. Please try again.');
            soundPool.play('ALERT_MODAL_OPEN');
            console.error('Error saving name:', error);
        });
    }
    
    function showProfileModal() {
        if (!state.authed) {
            window.location.href = 'index.html';
            return;
        }
        
        soundPool.play('');
        
        document.getElementById('profileName').value = state.profileData.name || '';
        document.getElementById('currentProfilePic').src = state.profileData.profilePic || PROFILE_PICTURES[0];
        
        const profilePicGrid = document.getElementById('profilePicGrid');
        profilePicGrid.innerHTML = '';
        
        PROFILE_PICTURES.forEach((picUrl, index) => {
            const img = document.createElement('img');
            img.src = picUrl;
            img.alt = `Profile Pic ${index + 1}`;
            img.className = 'profile-pic-option';
            
            if (state.profileData.profilePic === picUrl || 
                (!state.profileData.profilePic && index === 0)) {
                img.classList.add('selected');
            }
            
            img.onclick = () => selectProfilePicture(picUrl, index);
            profilePicGrid.appendChild(img);
        });
        
        document.getElementById('profileModalOverlay').style.display = 'flex';
        soundPool.play('PROFILE_MODAL_OPEN');
    }
    
    function closeProfileModal() {
        document.getElementById('profileModalOverlay').style.display = 'none';
        soundPool.play('PROFILE_MODAL_CLOSE');
    }
    
    function selectProfilePicture(picUrl, index) {
        soundPool.play('DEFAULT_CLICK');
        
        document.querySelectorAll('.profile-pic-option').forEach(img => {
            img.classList.remove('selected');
        });
        
        event.target.classList.add('selected');
        document.getElementById('currentProfilePic').src = picUrl;
        
        state.profileData.profilePic = picUrl;
        state.profileData.selectedPicIndex = index;
    }
    
    function openLocalGallery() {
        soundPool.play('DEFAULT_CLICK');
        document.getElementById('localGalleryInput').click();
    }
    
    function handleGalleryImage(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        if (!file.type.startsWith('image/')) {
            showPopup('Error', 'Please select an image file');
            soundPool.play('ALERT_MODAL_OPEN');
            return;
        }
        
        if (file.size > 2 * 1024 * 1024) {
            showPopup('Error', 'Image size should be less than 2MB');
            soundPool.play('ALERT_MODAL_OPEN');
            return;
        }
        
        const reader = new FileReader();
        
        reader.onload = function(e) {
            const localImageUrl = e.target.result;
            document.getElementById('currentProfilePic').src = localImageUrl;
            
            state.profileData.profilePic = localImageUrl;
            state.profileData.selectedPicIndex = -1;
            
            document.querySelectorAll('.profile-pic-option').forEach(img => {
                img.classList.remove('selected');
            });
            
            showPopup('Success', 'Local image selected. Click Save Changes to apply.');
            soundPool.play('ALERT_MODAL_OPEN');
        };
        
        reader.readAsDataURL(file);
    }
    
    function saveProfile() {
        if (!state.authed) {
            window.location.href = 'index.html';
            return;
        }
        
        soundPool.play('DEFAULT_CLICK');
        
        const name = document.getElementById('profileName').value.trim();
        
        if (!name) {
            showPopup('Error', 'Please enter your name');
            soundPool.play('ALERT_MODAL_OPEN');
            return;
        }
        
        state.profileData.name = name;
        
        showLoading();
        saveProfileToFirebase().then(() => {
            hideLoading();
            updateProfileButtonImage();
            closeProfileModal();
            showPopup('Success', 'Profile updated successfully!');
            soundPool.play('ALERT_MODAL_OPEN');
        }).catch(error => {
            hideLoading();
            showPopup('Error', 'Failed to save profile. Please try again.');
            soundPool.play('ALERT_MODAL_OPEN');
            console.error('Error saving profile:', error);
        });
    }
    
    // ====================== INVESTMENT FUNCTIONS ====================== //
    function loadPlans() {
        if (!state.authed) return;
        
        const existingListener = firebaseListeners.find(l => l.type === 'plans');
        if (existingListener) {
            db.ref(existingListener.path).off('value', existingListener.callback);
            firebaseListeners = firebaseListeners.filter(l => l !== existingListener);
        }
        
        const callback = snapshot => {
            const data = snapshot.val();
            state.plans = [];
            
            if (data) {
                Object.keys(data).forEach(key => {
                    const plan = data[key];
                    plan.id = key;
                    state.plans.push(plan);
                });
                
                renderPlans();
            }
        };
        
        db.ref('plans').on('value', callback);
        firebaseListeners.push({ type: 'plans', path: 'plans', callback });
    }
    
    function renderPlans() {
        const plansContainer = document.getElementById('plansContainer');
        plansContainer.innerHTML = '';
        
        state.plans.forEach(plan => {
            const planCard = document.createElement('div');
            planCard.className = 'plan-card';
            planCard.id = `plan-card-${plan.id}`;
            
            const currentStocks = plan.currentStocks || 0;
            const totalStocks = parseInt(plan.planstocks) || 0;
            const availableStocks = totalStocks - currentStocks;
            
            const isDailyReturnPlan = plan.dailyReturnAmount || plan.dailyReturn || plan.totalDays || plan.days;
            const dailyReturnAmount = parseFloat(plan.dailyReturnAmount || plan.dailyReturn || 0);
            const totalDays = parseInt(plan.totalDays || plan.days || 0);
            const totalReturn = dailyReturnAmount * totalDays;
            
            planCard.innerHTML = `
                <div class="plan-header">
                    <div class="plan-name">${plan.plantitle || 'Plan'}</div>
                    <div class="plan-badge">${plan.planbadge || 'New'}</div>
                </div>
                <div class="plan-details">
                    <div class="plan-row">
                        <span class="plan-label">Investment:</span>
                        <span class="plan-value">₹${plan.investmentamount || '0'}</span>
                    </div>
                    ${isDailyReturnPlan ? `
                        <div class="plan-row">
                            <span class="plan-label">Daily Return:</span>
                            <span class="plan-value">₹${dailyReturnAmount.toFixed(2)}</span>
                        </div>
                        <div class="plan-row">
                            <span class="plan-label">Total Days:</span>
                            <span class="plan-value">${totalDays} days</span>
                        </div>
                        <div class="plan-row">
                            <span class="plan-label">Total Return:</span>
                            <span class="plan-value">₹${totalReturn.toFixed(2)}</span>
                        </div>
                    ` : `
                        <div class="plan-row">
                            <span class="plan-label">Return:</span>
                            <span class="plan-value">₹${plan.returnamount || '0'}</span>
                        </div>
                        <div class="plan-row">
                            <span class="plan-label">Duration:</span>
                            <span class="plan-value">${plan.planduration || '0 days'}</span>
                        </div>
                    `}
                </div>
                <div class="stocks-info">
                    <span class="stock-info">
                    <span class="stock-labelavailable">Stocks Available</span>
                    <span class="stock-valueavailable">${availableStocks}</span>
                    </span>
                    <span class="stock-info">
                    <span class="stock-labelsold">Stocks sold</span>
                    <span class="stock-valuesold">${currentStocks}</span>
                    </span>
                </div>
                <button class="invest-btn" id="invest-${plan.id}" 
                    ${!availableStocks ? 'disabled' : ''} 
                    onclick="handleInvestClick('${plan.id}')">
                    ${!availableStocks ? 'Out of Stock' : 'Invest Now'}
                </button>
                <div class="investment-status" id="status-${plan.id}" style="display: none;">
                </div>
            `;
            
            plansContainer.appendChild(planCard);
        });
        
        updateInvestmentButtons();
    }
    
    function handleInvestClick(planId) {
        const button = document.getElementById(`invest-${planId}`);
        if (button.disabled) {
            if (button.textContent === 'Already Invested' || button.textContent === 'Active Investment') {
                soundPool.play('ALREADY_INVEST_BUTTON_CLICK');
            } else {
                soundPool.play('DEFAULT_CLICK');
            }
            return;
        }
        
        if (!state.authed) {
            window.location.href = 'index.html';
            return;
        }
        
        soundPool.play('DEFAULT_CLICK');
        investInPlan(planId);
    }
    
    function loadRedeemCodes() {
        if (!state.authed) return;
        
        const existingListener = firebaseListeners.find(l => l.type === 'redeemCodes');
        if (existingListener) {
            db.ref(existingListener.path).off('value', existingListener.callback);
            firebaseListeners = firebaseListeners.filter(l => l !== existingListener);
        }
        
        const callback = snapshot => {
            const data = snapshot.val();
            state.redeemCodes = [];
            
            if (data) {
                Object.keys(data).forEach(key => {
                    const code = data[key];
                    code.id = key;
                    state.redeemCodes.push(code);
                });
            }
        };
        
        db.ref('redeemcodes').on('value', callback);
        firebaseListeners.push({ type: 'redeemCodes', path: 'redeemcodes', callback });
    }
    
    function loadUsedRedeemCodes() {
        if (!state.authed) return;
        
        const existingListener = firebaseListeners.find(l => l.type === 'usedRedeemCodes');
        if (existingListener) {
            db.ref(existingListener.path).off('value', existingListener.callback);
            firebaseListeners = firebaseListeners.filter(l => l !== existingListener);
        }
        
        const callback = snapshot => {
            const data = snapshot.val();
            state.usedRedeemCodes = [];
            
            if (data) {
                Object.keys(data).forEach(key => {
                    state.usedRedeemCodes.push(data[key]);
                });
            }
        };
        
        db.ref(`appusers/${state.uid}/usedRedeemCodes`).on('value', callback);
        firebaseListeners.push({ type: 'usedRedeemCodes', path: `appusers/${state.uid}/usedRedeemCodes`, callback });
    }
    
    // ====================== SEARCH FUNCTIONALITY ====================== //
    function setupSearchFunctionality() {
        const searchInput = document.getElementById('planSearchInput');
        const searchButton = document.getElementById('searchButton');
        
        if (searchInput && searchButton) {
            searchButton.addEventListener('click', performSearch);
            
            searchInput.addEventListener('keypress', function(e) {
                if (e.key === 'Enter') {
                    performSearch();
                }
            });
            
            searchInput.addEventListener('input', function() {
                if (!this.value.trim()) {
                    clearSearch();
                }
            });
        }
    }
    
    function performSearch() {
        const searchTerm = document.getElementById('planSearchInput').value.trim().toLowerCase();
        
        if (!searchTerm) {
            clearSearch();
            return;
        }
        
        clearSearch();
        
        let hasMatches = false;
        
        state.plans.forEach(plan => {
            const planCard = document.getElementById(`plan-card-${plan.id}`);
            if (planCard) {
                const matches = 
                    (plan.plantitle && plan.plantitle.toLowerCase().includes(searchTerm)) ||
                    (plan.planbadge && plan.planbadge.toLowerCase().includes(searchTerm)) ||
                    (plan.id && plan.id.toLowerCase().includes(searchTerm)) ||
                    (plan.planduration && plan.planduration.toLowerCase().includes(searchTerm)) ||
                    (plan.investmentamount && plan.investmentamount.toString().includes(searchTerm)) ||
                    (plan.returnamount && plan.returnamount.toString().includes(searchTerm)) ||
                    (plan.dailyReturnAmount && plan.dailyReturnAmount.toString().includes(searchTerm)) ||
                    (plan.totalDays && plan.totalDays.toString().includes(searchTerm));
                
                if (matches) {
                    hasMatches = true;
                    planCard.classList.add('search-match');
                } else {
                    planCard.style.display = 'none';
                }
            }
        });
        
        const plansContainer = document.getElementById('plansContainer');
        const noResultsMessage = document.getElementById('noResultsMessage');
        
        if (!hasMatches) {
            if (!noResultsMessage) {
                const message = document.createElement('div');
                message.id = 'noResultsMessage';
                message.style.textAlign = 'center';
                message.style.padding = '20px';
                message.style.color = 'rgba(255,255,255,0.7)';
                message.innerHTML = `
                    <i class="fas fa-search" style="font-size: 24px; margin-bottom: 10px;"></i>
                    <p>No investment plans found matching "${searchTerm}"</p>
                    <button onclick="clearSearch()" style="margin-top: 10px; padding: 5px 15px; background: #fdbd01; border: none; border-radius: 4px; color: black; font-weight: bold; cursor: pointer;">Show All Plans</button>
                `;
                plansContainer.appendChild(message);
            }
        } else if (noResultsMessage) {
            noResultsMessage.remove();
        }
    }
    
    function clearSearch() {
        document.getElementById('planSearchInput').value = '';
        
        state.plans.forEach(plan => {
            const planCard = document.getElementById(`plan-card-${plan.id}`);
            if (planCard) {
                planCard.style.display = 'block';
                planCard.classList.remove('search-match');
            }
        });
        
        const noResultsMessage = document.getElementById('noResultsMessage');
        if (noResultsMessage) {
            noResultsMessage.remove();
        }
    }
    
    // ====================== NOTIFICATION FUNCTIONS ====================== //
    function loadNotifications() {
        if (!state.authed) return;

        const notificationsRef = db.ref(`appusers/${state.uid}/notifications`);

        notificationsRef.orderByChild('timestamp').once('value', (snapshot) => {
            const notifications = [];
            snapshot.forEach((childSnapshot) => {
                notifications.push({
                    id: childSnapshot.key,
                    ...childSnapshot.val()
                });
            });

            notifications.sort((a, b) => b.timestamp - a.timestamp);
            displayNotifications(notifications);
            updateUnreadNotificationCount(notifications);
        });
    }
    
    function updateUnreadNotificationCount(notifications) {
        if (!notifications) return;
        
        const unreadCount = notifications.filter(notification => !notification.read).length;
        state.unreadNotifications = unreadCount;
        
        const badge = document.getElementById('notificationBadge');
        if (badge) {
            if (unreadCount > 0) {
                badge.textContent = unreadCount > 99 ? '99+' : unreadCount.toString();
                badge.classList.remove('hidden');
            } else {
                badge.classList.add('hidden');
            }
        }
    }

    function displayNotifications(notifications) {
        const notificationsList = document.getElementById('notificationsList');
        
        if (notifications.length === 0) {
            notificationsList.innerHTML = `
                <div class="empty-notifications">
                    <i class="fas fa-bell-slash"></i>
                    <p>Empty</p>
                </div>
            `;
            return;
        }

        let html = '';
        notifications.forEach(notification => {
            const date = new Date(notification.timestamp);
            const timeString = date.toLocaleString();

            const logoHtml = notification.logoUrl
                ? `<img src="${notification.logoUrl}" alt="Notification Logo" class="notification-logo">`
                : '';

            html += `
                <div class="notification-card ${notification.read ? 'read' : 'unread'}"
                     data-id="${notification.id}"
                     data-url="${notification.redirectUrl || '#'}">
                    <div class="notification-header">
                        ${logoHtml}
                        <div class="card-content">
                            <div class="card-title">
                                <span>${notification.title}</span>
                                ${!notification.read ? '<span class="newbadge">new</span>' : ''}
                            </div>
                            <p class="card-text">${notification.message}</p>
                            <p class="notification-time">${timeString}</p>
                        </div>
                    </div>
                </div>
            `;
        });

        notificationsList.innerHTML = html;

        document.querySelectorAll('.notification-card').forEach(card => {
            card.addEventListener('click', function() {
                soundPool.play('MAILS_CLICK');
                const notificationId = this.getAttribute('data-id');
                const redirectUrl = this.getAttribute('data-url');
                markNotificationAsRead(notificationId);
                
                if (redirectUrl && redirectUrl !== '#') {
                    window.location.href = redirectUrl;
                }
            });
        });
    }

    function markNotificationAsRead(notificationId) {
        if (!state.authed) return;

        db.ref(`appusers/${state.uid}/notifications/${notificationId}`).update({
            read: true
        }).then(() => {
            const card = document.querySelector(`.notification-card[data-id="${notificationId}"]`);
            if (card) {
                card.classList.remove('unread');
                card.classList.add('read');
                const badge = card.querySelector('.newbadge');
                if (badge) badge.remove();
                
                if (state.unreadNotifications > 0) {
                    state.unreadNotifications--;
                    updateNotificationBadge();
                }
            }
        });
    }
    
    function updateNotificationBadge() {
        const badge = document.getElementById('notificationBadge');
        if (badge) {
            if (state.unreadNotifications > 0) {
                badge.textContent = state.unreadNotifications > 99 ? '99+' : state.unreadNotifications.toString();
                badge.classList.remove('hidden');
            } else {
                badge.classList.add('hidden');
            }
        }
    }

    function setupNotificationsRealTimeUpdates() {
        if (!state.authed) return;

        const existingListener = firebaseListeners.find(l => l.type === 'notifications');
        if (existingListener) {
            db.ref(existingListener.path).off('value', existingListener.callback);
            firebaseListeners = firebaseListeners.filter(l => l !== existingListener);
        }

        const callback = (snapshot) => {
            const notifications = [];
            snapshot.forEach((childSnapshot) => {
                notifications.push({
                    id: childSnapshot.key,
                    ...childSnapshot.val()
                });
            });

            notifications.sort((a, b) => b.timestamp - a.timestamp);
            updateUnreadNotificationCount(notifications);
            
            if (document.getElementById('mails').classList.contains('active')) {
                displayNotifications(notifications);
            }
        };

        const notificationsRef = db.ref(`appusers/${state.uid}/notifications`);
        notificationsRef.orderByChild('timestamp').on('value', callback);
        firebaseListeners.push({ type: 'notifications', path: `appusers/${state.uid}/notifications`, callback });
    }

    // ====================== INVESTMENT HISTORY FUNCTIONS ====================== //
    function loadInvestmentHistory() {
        if (!state.authed) return;
        
        const existingListener = firebaseListeners.find(l => l.type === 'investments');
        if (existingListener) {
            db.ref(existingListener.path).off('value', existingListener.callback);
            firebaseListeners = firebaseListeners.filter(l => l !== existingListener);
        }
        
        const callback = snapshot => {
            const data = snapshot.val();
            state.investments = [];
            
            if (data) {
                Object.keys(data).forEach(key => {
                    const investment = data[key];
                    investment.id = key;
                    state.investments.push(investment);
                });
                
                state.investments.sort((a, b) => b.timestamp - a.timestamp);
                updateInvestmentStatusDisplays();
                checkForReturns();
            }
        };
        
        db.ref(`appusers/${state.uid}/investments`).on('value', callback);
        firebaseListeners.push({ type: 'investments', path: `appusers/${state.uid}/investments`, callback });
    }
    
    function loadTransactionHistory() {
        if (!state.authed) return;
        
        const existingListener = firebaseListeners.find(l => l.type === 'transactions');
        if (existingListener) {
            db.ref(existingListener.path).off('value', existingListener.callback);
            firebaseListeners = firebaseListeners.filter(l => l !== existingListener);
        }
        
        const callback = snapshot => {
            const data = snapshot.val();
            state.transactions = [];
            
            if (data) {
                Object.keys(data).forEach(key => {
                    const transaction = data[key];
                    transaction.id = key;
                    state.transactions.push(transaction);
                });
                
                state.transactions.sort((a, b) => b.timestamp - a.timestamp);
            }
        };
        
        db.ref(`appusers/${state.uid}/invtransactions`).on('value', callback);
        firebaseListeners.push({ type: 'transactions', path: `appusers/${state.uid}/invtransactions`, callback });
    }
    
    function loadRedeemTransactionHistory() {
        if (!state.authed) return;
        
        const existingListener = firebaseListeners.find(l => l.type === 'redeemTransactions');
        if (existingListener) {
            db.ref(existingListener.path).off('value', existingListener.callback);
            firebaseListeners = firebaseListeners.filter(l => l !== existingListener);
        }
        
        const callback = snapshot => {
            const data = snapshot.val();
            state.redeemTransactions = [];
            
            if (data) {
                Object.keys(data).forEach(key => {
                    const transaction = data[key];
                    transaction.id = key;
                    state.redeemTransactions.push(transaction);
                });
                
                state.redeemTransactions.sort((a, b) => b.timestamp - a.timestamp);
            }
        };
        
        db.ref(`appusers/${state.uid}/redeemtransactions`).on('value', callback);
        firebaseListeners.push({ type: 'redeemTransactions', path: `appusers/${state.uid}/redeemtransactions`, callback });
    }
    
    function updateInvestmentStatusDisplays() {
        state.plans.forEach(plan => {
            const statusElement = document.getElementById(`status-${plan.id}`);
            if (statusElement) {
                statusElement.style.display = 'none';
            }
        });
        
        state.plans.forEach(plan => {
            const investButton = document.getElementById(`invest-${plan.id}`);
            if (investButton) {
                const currentStocks = plan.currentStocks || 0;
                const totalStocks = parseInt(plan.planstocks) || 0;
                const availableStocks = totalStocks - currentStocks;
                
                if (availableStocks <= 0) {
                    investButton.disabled = true;
                    investButton.textContent = 'Out of Stock';
                } else {
                    investButton.disabled = false;
                    investButton.textContent = 'Invest Now';
                }
            }
        });
        
        const activeInvestments = state.investments.filter(inv => inv.status === 'active');
        
        activeInvestments.forEach(investment => {
            const statusElement = document.getElementById(`status-${investment.planId}`);
            const investButton = document.getElementById(`invest-${investment.planId}`);
            
            if (statusElement && investButton) {
                statusElement.style.display = 'block';
                investButton.disabled = true;
                investButton.textContent = 'Already Invested';
                
                const now = Date.now();
                const expectedCompletion = investment.expectedCompletion;
                const timeRemaining = expectedCompletion - now;
                
                let statusHTML = '';
                
                if (timeRemaining > 0) {
                    const hoursRemaining = Math.floor(timeRemaining / (1000 * 60 * 60));
                    const minutesRemaining = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));
                    
                    statusHTML = `
                        <div class="status-row">
                            <span class="status-label">Status:</span>
                            <span class="status-badge status-active">Active</span>
                        </div>
                        <div class="status-row">
                            <span class="status-label">Return Time:</span>
                            <span class="status-value">${formatIndianTimestamp(investment.expectedCompletion)}</span>
                        </div>
                        <div class="status-row">
                            <span class="status-label">Time Remaining:</span>
                            <span class="status-value">${hoursRemaining}h ${minutesRemaining}m</span>
                        </div>
                    `;
                } else {
                    statusHTML = `
                        <div class="status-row">
                            <span class="status-label">Status:</span>
                            <span class="status-badge status-completed">Return Due</span>
                        </div>
                        <div class="status-row">
                            <span class="status-label">Return Time:</span>
                            <span class="status-value">${formatIndianTimestamp(investment.expectedCompletion)}</span>
                        </div>
                        <div class="status-row">
                            <span class="status-label">Return Amount:</span>
                            <span class="status-value">₹${investment.returnAmount}</span>
                        </div>
                    `;
                }
                
                statusElement.innerHTML = statusHTML;
            }
        });
    }
    
    function checkForReturns() {
        if (!state.authed) return;
        
        const now = Date.now();
        const activeInvestments = state.investments.filter(inv => inv.status === 'active');
        
        activeInvestments.forEach(investment => {
            if (investment.expectedCompletion <= now) {
                processInvestmentReturn(investment);
            }
        });
    }
    
    function processInvestmentReturn(investment) {
        if (!state.authed) return;
        
        db.ref(`appusers/${state.uid}/investments/${investment.id}`).update({
            status: 'completed',
            returnTimestamp: Date.now()
        }).then(() => {
            return db.ref('appusers/' + state.uid).transaction(user => {
                if (!user) return user;
                
                let bal = Number(user.totalBalance || 0);
                const returnAmount = investment.returnAmount;
                let nextBalance = bal + returnAmount;
                user.totalBalance = nextBalance;
                
                // Save transaction record for investment return
                saveTransactionRecord('return', returnAmount, nextBalance, 
                    `Investment Return - ${investment.planName}`, investment.planName, true);
                
                return user;
            });
        }).then(() => {
            console.log(`Investment return processed for ${investment.planName}`);
        }).catch(error => {
            console.error('Error processing investment return:', error);
        });
    }
    
    function saveInvestment(planId, planName, amount, returnAmount, days) {
        if (!state.authed) return;
        
        const expectedCompletion = Date.now() + (days * 24 * 60 * 60 * 1000);
        
        const investment = {
            type: 'investment',
            planId: planId,
            planName: planName,
            amount: amount,
            returnAmount: returnAmount,
            duration: days,
            status: 'active',
            timestamp: Date.now(),
            expectedCompletion: expectedCompletion
        };
        
        return db.ref(`appusers/${state.uid}/investments`).push(investment);
    }
    
    function updateDisplay() {
        document.getElementById('balance').textContent = `${state.balance.toFixed(2)}`;
    }
    
    function formatIndianTimestamp(timestamp) {
        const date = new Date(timestamp);
        
        let hours = date.getHours();
        const minutes = date.getMinutes().toString().padStart(2, '0');
        const ampm = hours >= 12 ? 'PM' : 'AM';
        
        hours = hours % 12;
        hours = hours ? hours : 12;
        
        const day = date.getDate().toString().padStart(2, '0');
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const year = date.getFullYear();
        
        return `${day}/${month}/${year} ${hours}:${minutes} ${ampm}`;
    }
    
    // ====================== UI NAVIGATION ====================== //
    function showSection(sectionId) {
        soundPool.play('DEFAULT_CLICK');
        
        document.querySelectorAll('.section').forEach(section => {
            section.classList.remove('active');
        });
        
        document.getElementById(sectionId).classList.add('active');
        
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
            const navText = item.querySelector('.nav-text');
            if (navText) {
                navText.style.color = 'white';
            }
        });
        
        let activeNavIndex = 0;
        
        if (sectionId === 'home') {
            activeNavIndex = 0;
            soundPool.play('INVEST_SECTION_OPEN');
            clearSearch();
            checkDailyReturns();
        } else if (sectionId === 'history') {
            activeNavIndex = 1;
            soundPool.play('RECORDS_SECTION_OPEN');
            updateTransactionRecordsDisplay();
            // Run duplicate cleanup when history section is opened
            setTimeout(() => {
                removeDuplicateTransactionRecordsAdvanced();
            }, 1000);
        } else if (sectionId === 'mails') {
            activeNavIndex = 2;
            soundPool.play('MAILS_SECTION_OPEN');
            loadNotifications();
        } else if (sectionId === 'redeem') {
            activeNavIndex = 0;
        } else if (sectionId === 'promotion') {
            activeNavIndex = 3;
            soundPool.play('PROMOTION_SECTION_OPEN');
            initializePromotionSection();
            markReferralNotificationAsViewed();
        }
        
        const navItems = document.querySelectorAll('.nav-item');
        if (navItems[activeNavIndex]) {
            navItems[activeNavIndex].classList.add('active');
            const navText = navItems[activeNavIndex].querySelector('.nav-text');
            if (navText) {
                navText.style.color = 'white';
            }
        }
        
        if (sectionId === 'history') {
            loadTransactionRecords();
        }
    }
    
    function showPopup(title, message, callback = null) {
        document.getElementById('popupTitle').textContent = title;
        document.getElementById('popupMessage').textContent = message;
        document.getElementById('popupOverlay').style.display = 'flex';
        
        soundPool.play('ALERT_MODAL_OPEN');
        
        if (callback) {
            document.querySelector('.popup-buttons').innerHTML = `
                <button class="popup-btn popup-btn-secondary" onclick="soundPool.play('ALERT_MODAL_CLOSE'); setTimeout(() => hidePopup(), 100)">Cancel</button>
                <button class="popup-btn popup-btn-primary" onclick="soundPool.play('ALERT_MODAL_CLOSE'); setTimeout(() => { hidePopup(); ${callback.name}() }, 100)">OK</button>
            `;
        } else {
            document.querySelector('.popup-buttons').innerHTML = `
                <button class="popup-btn popup-btn-primary" onclick="soundPool.play('ALERT_MODAL_CLOSE'); setTimeout(() => hidePopup(), 100)">OK</button>
            `;
        }
    }
    
    function handleCancelClick() {
        soundPool.play('ALERT_MODAL_CLOSE');
        hidePopup();
    }
    
    function hidePopup() {
        document.getElementById('popupOverlay').style.display = 'none';
    }
    
    function showLoading() {
        document.getElementById('loading').style.display = 'flex';
    }
    
    function hideLoading() {
        document.getElementById('loading').style.display = 'none';
    }
    
    function hasActiveInvestment(planId) {
        return state.investments.some(inv => 
            inv.planId === planId && inv.status === 'active'
        );
    }
    
    function hasUsedRedeemCode(code) {
        return state.usedRedeemCodes.includes(code);
    }
    
    // ADDED: Missing function
    function saveUsedRedeemCode(code) {
        if (!state.authed) return;
        
        return db.ref(`appusers/${state.uid}/usedRedeemCodes`).push(code).then(() => {
            state.usedRedeemCodes.push(code);
        });
    }
    
    // ====================== INVESTMENT PROCESSING ====================== //
    function investInPlan(planId) {
        if (!state.authed) {
            window.location.href = 'index.html';
            return;
        }
        
        const plan = state.plans.find(p => p.id === planId);
        if (!plan) {
            showPopup('Error', 'Plan not found');
            soundPool.play('ALERT_MODAL_OPEN');
            return;
        }
        
        const isDailyReturnPlan = plan.dailyReturnAmount || plan.dailyReturn || plan.totalDays || plan.days;
        
        if (isDailyReturnPlan) {
            const activeInvestment = state.dailyReturnInvestments.find(inv => 
                inv.planId === planId && inv.status === 'active' && inv.remainingDays > 0
            );
            
            if (activeInvestment) {
                showPopup('Investment Limit', `You already have an active investment in the ${plan.plantitle} plan. Please wait for it to complete before investing again.`);
                soundPool.play('DEFAULT_CLICK');
                return;
            }
        } else {
            if (hasActiveInvestment(planId)) {
                showPopup('Investment Limit', `You already have an active investment in the ${plan.plantitle} plan. Please wait for it to complete before investing again.`);
                soundPool.play('DEFAULT_CLICK');
                return;
            }
        }
        
        const currentStocks = plan.currentStocks || 0;
        const totalStocks = parseInt(plan.planstocks) || 0;
        const availableStocks = totalStocks - currentStocks;
        
        if (availableStocks <= 0) {
            showPopup('Error', 'This plan is out of stock. No more investments can be made.');
            soundPool.play('ALERT_MODAL_OPEN');
            return;
        }
        
        const amount = parseInt(plan.investmentamount) || 0;
        
        if (isDailyReturnPlan) {
            const dailyReturnAmount = parseFloat(plan.dailyReturnAmount || plan.dailyReturn || 0);
            const totalDays = parseInt(plan.totalDays || plan.days || 0);
            
            if (state.balance < amount) {
                showPopup('Error', 'Insufficient balance for this transaction');
                soundPool.play('ALERT_MODAL_OPEN');
                return;
            }
            
            showLoading();
            
            db.ref('appusers/' + state.uid).transaction(user => {
                if (!user) return user;
                
                let bal = Number(user.totalBalance || 0);
                
                if (bal < amount) {
                    return user;
                }
                
                let nextBalance = bal - amount;
                user.totalBalance = nextBalance;
                
                return user;
            }).then(() => {
                return db.ref(`plans/${planId}`).transaction(planData => {
                    if (!planData) return planData;
                    
                    planData.currentStocks = (planData.currentStocks || 0) + 1;
                    return planData;
                });
            }).then(() => {
                return saveDailyReturnInvestment(planId, plan.plantitle, amount, dailyReturnAmount, totalDays);
            }).then((investmentRef) => {
                // Save transaction record for investment
                saveTransactionRecord('investment', -amount, state.balance - amount, 
                    `Investment in ${plan.plantitle} plan`, plan.plantitle, false);
                
                hideLoading();
                showPopup('Success', `Successfully invested ₹${amount} in ${plan.plantitle} plan. You will receive ₹${dailyReturnAmount} daily for ${totalDays} days. Total return: ₹${(dailyReturnAmount * totalDays).toFixed(2)}`);
                soundPool.play('ALERT_MODAL_OPEN');
                
                updateInvestmentButtons();
            }).catch(error => {
                hideLoading();
                showPopup('Error', 'Failed to process investment. Please try again.');
                soundPool.play('ALERT_MODAL_OPEN');
                console.error('Investment error:', error);
            });
            
        } else {
            const returnAmount = parseInt(plan.returnamount) || 0;
            
            let days = 1;
            const durationText = plan.planduration || '';
            const dayMatch = durationText.match(/(\d+)\s*days?/i);
            if (dayMatch) {
                days = parseInt(dayMatch[1]);
            }
            
            if (state.balance < amount) {
                showPopup('Error', 'Insufficient balance for this transaction');
                soundPool.play('ALERT_MODAL_OPEN');
                return;
            }
            
            showLoading();
            
            db.ref('appusers/' + state.uid).transaction(user => {
                if (!user) return user;
                
                let bal = Number(user.totalBalance || 0);
                
                if (bal < amount) {
                    return user;
                }
                
                let nextBalance = bal - amount;
                user.totalBalance = nextBalance;
                
                return user;
            }).then(() => {
                return db.ref(`plans/${planId}`).transaction(planData => {
                    if (!planData) return planData;
                    
                    planData.currentStocks = (planData.currentStocks || 0) + 1;
                    return planData;
                });
            }).then(() => {
                return saveInvestment(planId, plan.plantitle, amount, returnAmount, days);
            }).then((investmentRef) => {
                // Save transaction record for investment
                saveTransactionRecord('investment', -amount, state.balance - amount, 
                    `Investment in ${plan.plantitle} plan`, plan.plantitle, false);
                
                hideLoading();
                showPopup('Success', `Successfully invested ₹${amount} in ${plan.plantitle} plan. Expected return: ₹${returnAmount} in ${plan.planduration}.`);
                soundPool.play('ALERT_MODAL_OPEN');
            }).catch(error => {
                hideLoading();
                showPopup('Error', 'Failed to process investment. Please try again.');
                soundPool.play('ALERT_MODAL_OPEN');
                console.error('Investment error:', error);
            });
        }
    }
    
    // ====================== UPDATED REDEEM CODE FUNCTION ====================== //
    function redeemCode() {
        if (!state.authed) {
            window.location.href = 'index.html';
            return;
        }
        
        soundPool.play('DEFAULT_CLICK');
        
        // Prevent multiple simultaneous redeems
        if (state.isRedeemingCode) {
            showToast('Please wait, processing previous redeem request...', 'warning');
            return;
        }
        
        const code = document.getElementById('redeemCode').value.trim().toUpperCase();
        
        if (!code) {
            showPopup('Error', 'Please enter a code');
            soundPool.play('ALERT_MODAL_OPEN');
            return;
        }
        
        if (hasUsedRedeemCode(code)) {
            showPopup('Error', 'This Code has Already Been Used and is no longer available');
            soundPool.play('ALERT_MODAL_OPEN');
            return;
        }
        
        const redeemCode = state.redeemCodes.find(rc => rc.code === code);
        
        if (!redeemCode) {
            showPopup('Error', 'Invalid or expired code');
            soundPool.play('ALERT_MODAL_OPEN');
            return;
        }
        
        const currentStocks = redeemCode.currentStocks || 0;
        const totalStocks = parseInt(redeemCode.stocks) || 0;
        const availableStocks = totalStocks - currentStocks;
        
        if (availableStocks <= 0) {
            showPopup('Error', 'This code has been fully redeemed and is no longer available');
            soundPool.play('ALERT_MODAL_OPEN');
            return;
        }
        
        state.isRedeemingCode = true;
        showLoading();
        
        // First check if code is still valid (atomic check)
        db.ref(`redeemcodes/${redeemCode.id}`).transaction(codeData => {
            if (!codeData) return codeData;
            
            const current = codeData.currentStocks || 0;
            const total = parseInt(codeData.stocks) || 0;
            
            if (current >= total) {
                // Code is fully redeemed, cannot proceed
                return codeData;
            }
            
            // Increment current stocks
            codeData.currentStocks = current + 1;
            return codeData;
        }).then(transactionResult => {
            if (!transactionResult.committed || transactionResult.snapshot.val().currentStocks > (transactionResult.snapshot.val().stocks || 0)) {
                // Transaction failed or code is now invalid
                throw new Error('Code is no longer available');
            }
            
            // Now update user balance and save used code
            return db.ref('appusers/' + state.uid).transaction(user => {
                if (!user) return user;
                
                let bal = Number(user.totalBalance || 0);
                const amount = parseInt(redeemCode.value) || 0;
                let nextBalance = bal + amount;
                user.totalBalance = nextBalance;
                
                return user;
            });
        }).then(() => {
            // Save transaction record for redeem
            return saveTransactionRecord('redeem', parseInt(redeemCode.value), state.balance + parseInt(redeemCode.value), 
                `Redeem Code: ${code}`, 'Gift Rewards', true);
        }).then(() => {
            // Save used redeem code
            return saveUsedRedeemCode(code);
        }).then(() => {
            hideLoading();
            state.isRedeemingCode = false;
            
            // Update local state
            state.balance += parseInt(redeemCode.value);
            updateDisplay();
            
            showPopup('Success', `Code redeemed successfully! ₹${redeemCode.value} added to your balance.`);
            soundPool.play('ALERT_MODAL_OPEN');
            
            document.getElementById('redeemCode').value = '';
        }).catch(error => {
            hideLoading();
            state.isRedeemingCode = false;
            
            if (error.message === 'Code is no longer available') {
                showPopup('Error', 'This code has been fully redeemed and is no longer available');
            } else {
                showPopup('Error', 'Failed to redeem code. Please try again.');
            }
            soundPool.play('ALERT_MODAL_OPEN');
            console.error('Redeem error:', error);
        });
    }
    
    function handleQuickActionClick() {
        soundPool.play('DEFAULT_CLICK');
    }
    
    // ====================== PROMOTION EVENT LISTENERS ====================== //
    function setupPromotionEventListeners() {
        document.addEventListener('click', function(e) {
            if (e.target.id === 'copy-referral-button' || e.target.closest('#copy-referral-button')) {
                if (!state.referralCode) return;
                copyToClipboard(state.referralCode, 'copy-referral-button');
            }
            
            if (e.target.id === 'copy-app-button' || e.target.closest('#copy-app-button')) {
                copyToClipboard(getAppLinkWithReferral(), 'copy-app-button');
            }
            
            if (e.target.id === 'shareBtnPromo' || e.target.closest('#shareBtnPromo')) {
                soundPool.play('SHARE_BUTTON_CLICK');
                showShareModal();
            }
            
            if (e.target.id === 'shareClosePromo' || e.target.closest('#shareClosePromo')) {
                soundPool.play('DEFAULT_CLICK');
                hideShareModal();
            }
            
            const shareModal = document.getElementById('shareModalPromo');
            if (shareModal && e.target === shareModal) {
                soundPool.play('DEFAULT_CLICK');
                hideShareModal();
            }
            
            if (e.target.id === 'infoButtonPromo' || e.target.closest('#infoButtonPromo')) {
                soundPool.play('ABOUT_REFERRAL_INFO_CLICK');
                const infoModal = document.getElementById('infoModalPromo');
                if (infoModal) infoModal.style.display = 'block';
            }
            
            if (e.target.id === 'closeModalPromo' || e.target.closest('#closeModalPromo')) {
                soundPool.play('ABOUT_REFERRAL_INFO_CLOSE');
                const infoModal = document.getElementById('infoModalPromo');
                if (infoModal) infoModal.style.display = 'none';
            }
            
            const infoModal = document.getElementById('infoModalPromo');
            if (infoModal && e.target === infoModal) {
                soundPool.play('ABOUT_REFERRAL_INFO_CLOSE');
                infoModal.style.display = 'none';
            }
        });
    }
    
    // ====================== PROMOTION INITIALIZATION ====================== //
    let promotionInitialized = false;
    
    function initializePromotionSection() {
        if (promotionInitialized) return;
        promotionInitialized = true;
        
        const successModal = document.getElementById('successModal');
        const referralUsedModal = document.getElementById('referralUsedModal');
        
        if (successModal && !rewardModal) {
            rewardModal = new bootstrap.Modal(successModal);
        }
        
        if (referralUsedModal && !referralRedeemedModal) {
            referralRedeemedModal = new bootstrap.Modal(referralUsedModal);
        }
        
        setupPromotionEventListeners();
        
        if (state.authed) {
            loadPromotionData();
        }
        
        initPrivacyProtection();
    }
    
    function initPrivacyProtection() {
        function maskEmail(email) {
            if (!email || typeof email !== 'string' || email === 'N/A') return 'User';
            if (!email.includes('@')) return email;
            
            try {
                const [username, domain] = email.split('@');
                const domainName = domain.split('.')[0];
                const maskedUsername = username.length > 3 ? 
                    username.substring(0, 3) + '***' : 
                    username.substring(0, 1) + '***';
                
                return `${maskedUsername}@${domainName}...`;
            } catch (e) {
                return 'User';
            }
        }
        
        function maskUserId(uid) {
            if (!uid || uid === 'N/A') return 'User';
            if (uid.length <= 6) return 'User_' + uid.substring(0, 2);
            return uid.substring(0, 6) + '...' + uid.substring(uid.length - 2);
        }
        
        function protectTableData() {
            const tableBody = document.getElementById('referral-history-table-body');
            if (!tableBody) return;
            
            const rows = tableBody.getElementsByTagName('tr');
            
            for (let row of rows) {
                const cells = row.getElementsByTagName('td');
                if (cells.length >= 6) {
                    const uidCell = cells[0];
                    if (uidCell.textContent && uidCell.textContent !== 'N/A') {
                        uidCell.textContent = maskUserId(uidCell.textContent);
                    }
                    
                    const emailCell = cells[5];
                    if (emailCell.textContent && emailCell.textContent !== 'N/A') {
                        emailCell.textContent = maskEmail(emailCell.textContent);
                    }
                }
            }
        }
        
        function initPrivacyProtection() {
            setTimeout(protectTableData, 100);
            
            const observer = new MutationObserver(function(mutations) {
                let shouldProtect = false;
                for (let mutation of mutations) {
                    if (mutation.type === 'childList' && mutation.target.id === 'referral-history-table-body') {
                        shouldProtect = true;
                        break;
                    }
                }
                if (shouldProtect) {
                    setTimeout(protectTableData, 50);
                }
            });
            
            const tableBody = document.getElementById('referral-history-table-body');
            if (tableBody) {
                observer.observe(tableBody, { childList: true, subtree: true });
            }
            
            document.addEventListener('click', function(e) {
                if (e.target.closest('.pagination-btn')) {
                    setTimeout(protectTableData, 200);
                }
            });
        }
        
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initPrivacyProtection);
        } else {
            initPrivacyProtection();
        }
    }
    
    // ====================== APP INITIALIZATION ====================== //
    document.addEventListener('DOMContentLoaded', function() {
        auth.onAuthStateChanged(user => {
            if (!user) {
                window.location.href = "index.html";
            } else {
                state.uid = user.uid;
                state.authed = true;
                
                isAuthenticated();
                setupNotificationsRealTimeUpdates();
                setupSearchFunctionality();
                scheduleDuplicateCleanup(); // Start duplicate cleanup scheduler
            }
        });
        
        const profileButton = document.getElementById('profileButton');
        if (profileButton) {
            profileButton.addEventListener('click', showProfileModal);
        }
        
        document.querySelectorAll('.quick-action-btn').forEach(btn => {
            btn.addEventListener('click', handleQuickActionClick);
        });
        
        document.querySelectorAll('button[disabled]').forEach(btn => {
            btn.addEventListener('click', () => {
                if (btn.textContent === 'Already Invested' || btn.textContent === 'Active Investment') {
                    soundPool.play('ALREADY_INVEST_BUTTON_CLICK');
                } else {
                    soundPool.play('DEFAULT_CLICK');
                }
            });
        });
        
        document.getElementById('profileModalOverlay').addEventListener('click', function(e) {
            if (e.target === this) {
                closeProfileModal();
            }
        });
        
        document.getElementById('referralSuccessModal').addEventListener('click', function(e) {
            if (e.target === this) {
                closeReferralSuccessModal();
            }
        });
        
        document.getElementById('nameEntryOverlay').addEventListener('click', function(e) {
            if (e.target === this) {
                showPopup('Required', 'Please enter your name to continue');
            }
        });
        
        setInterval(() => {
            if (state.authed) {
                checkForReturns();
                checkDailyReturns();
                updateInvestmentStatusDisplays();
                updateInvestmentButtons();
            }
        }, 60000);
        
        const promotionNavItem = document.querySelector('.nav-item[data-section="promotion"]');
        if (promotionNavItem) {
            promotionNavItem.addEventListener('click', function() {
                promotionInitialized = false;
                setTimeout(() => {
                    initializePromotionSection();
                }, 300);
            });
        }
        
        if (!document.getElementById('toastContainer')) {
            const toastContainer = document.createElement('div');
            toastContainer.className = 'toast-container';
            toastContainer.id = 'toastContainer';
            document.body.appendChild(toastContainer);
        }
        
        setTimeout(() => {
            if (state.authed) {
                showToast('Welcome', 'info', 2000);
            }
        }, 1000);
        
        window.addEventListener('beforeunload', function() {
            firebaseListeners.forEach(listener => {
                db.ref(listener.path).off('value', listener.callback);
            });
            firebaseListeners = [];
        });
    });
// Image Protection System
document.addEventListener('DOMContentLoaded', function() {
  
  document.addEventListener('contextmenu', function(e) {
    if (e.target.tagName === 'IMG' || 
        e.target.classList.contains('protected-image-container') ||
        e.target.closest('.protected-image-container')) {
      e.preventDefault();
      showWarning('All rights Reserved ©kamaai-kendra');
      return false;
    }
  }, false);
  
  let touchTimer;
  let touchTarget;
  
  document.addEventListener('touchstart', function(e) {
    const imgElement = e.target.closest('img');
    if (imgElement && imgElement.classList.contains('protected-image')) {
      touchTarget = e.target;
      touchTimer = setTimeout(function() {
        showWarning('All rights Reserved ©kamaai-kendra');
        e.preventDefault();
      }, 500);
    }
  }, { passive: false });
  
  document.addEventListener('touchend', function() {
    clearTimeout(touchTimer);
  });
  
  document.addEventListener('touchmove', function() {
    clearTimeout(touchTimer);
  });
  
  document.addEventListener('keydown', function(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      showWarning('Saving is disabled for images');
      return false;
    }
    
    if (e.key === 'PrintScreen') {
      e.preventDefault();
      showWarning('Screenshots are not permitted');
      return false;
    }
    
    if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
      const selection = window.getSelection();
      if (selection.toString().includes('©') || 
          selection.anchorNode?.parentElement?.closest('.protected-image-container')) {
        e.preventDefault();
        showWarning('Copying image content is not allowed');
      }
    }
  });
  
  document.addEventListener('dragstart', function(e) {
    if (e.target.tagName === 'IMG' || 
        e.target.classList.contains('protected-image')) {
      e.preventDefault();
      return false;
    }
  });
  
  let devToolsOpen = false;
  
  function checkDevTools() {
    const widthThreshold = window.outerWidth - window.innerWidth > 160;
    const heightThreshold = window.outerHeight - window.innerHeight > 160;
    
    if ((widthThreshold || heightThreshold) && !devToolsOpen) {
      devToolsOpen = true;
      blurAllImages();
      showWarning('Developer tools detected. Image protection activated.');
    } else if (!widthThreshold && !heightThreshold && devToolsOpen) {
      devToolsOpen = false;
      unblurAllImages();
    }
  }
  
  setInterval(checkDevTools, 1000);
  
  function blurAllImages() {
    document.querySelectorAll('.protected-image').forEach(img => {
      img.style.filter = 'blur(20px)';
      img.style.opacity = '0.3';
    });
  }
  
  function unblurAllImages() {
    document.querySelectorAll('.protected-image').forEach(img => {
      img.style.filter = 'blur(0.5px)';
      img.style.opacity = '0.95';
    });
  }
  
  function showWarning(message) {
    const warning = document.createElement('div');
    warning.className = 'protection-warning';
    warning.innerHTML = `
      <div class="warning-content">
        <div class="warning-icon-text">
          <span class="warning-icon">
            <i class="fas fa-smile"></i>
          </span>
          <p class="warning-message">${message}</p>
        </div>
        <button class="warning-close">
          <i class="fas fa-times-circle"></i>
        </button>
      </div>
    `;
    
    warning.style.cssText = `
      position: fixed;
      top: 50px;
      right: 10px;
      background: rgba(0,0,0, 0.9);
      color: white;
      padding: 15px 20px;
      border-radius: 8px;
      z-index: 9999999999999999999;
      max-width: 300px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.1);
      animation: slideIn 0.3s ease;
      display: flex;
      justify-content: center;
      align-items: center;
      text-align: center;
    `;
    
    const warningContent = warning.querySelector('.warning-content');
    warningContent.style.cssText = `
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 15px;
      width: 100%;
    `;
    
    const warningIconText = warning.querySelector('.warning-icon-text');
    warningIconText.style.cssText = `
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      flex: 1;
    `;
    
    const warningIcon = warning.querySelector('.warning-icon');
    warningIcon.style.cssText = `
      color: #fdbd01;
      font-size: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
    `;
    
    const warningMessage = warning.querySelector('.warning-message');
    warningMessage.style.cssText = `
      margin: 0;
      font-size: 12px;
      line-height: 1.4;
      text-align: center;
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
    `;
    
    const warningClose = warning.querySelector('.warning-close');
    warningClose.style.cssText = `
      background: none;
      border: none;
      color: green;
      font-size: 16px;
      cursor: pointer;
      padding: 0;
      margin: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    `;
    
    warningClose.addEventListener('click', function() {
      warning.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => warning.remove(), 300);
    });
    
    document.body.appendChild(warning);
    
    setTimeout(() => {
      if (warning.parentNode) {
        warning.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => warning.remove(), 300);
      }
    }, 1000);
  }
  
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideIn {
      from {
        transform: translateX(100%);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }
    
    @keyframes slideOut {
      from {
        transform: translateX(0);
        opacity: 1;
      }
      to {
        transform: translateX(100%);
        opacity: 0;
      }
    }
  `;
  document.head.appendChild(style);
  
  setTimeout(() => {
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    if (isMobile) {
      showWarning('Welcome To Kamaai-kendra.');
    }
  }, 3000);
});