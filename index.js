   // Firebase configuration
    const firebaseConfig = {
        apiKey: "AIzaSyD0Ne46PQqmvUnsq89GUJlKfLpWvsHmtbk",
        authDomain: "kimi-win-90b82.firebaseapp.com",
        databaseURL: "https://kimi-win-90b82-default-rtdb.asia-southeast1.firebasedatabase.app",
        projectId: "kimi-win-90b82",
        storageBucket: "kimi-win-90b82.appspot.com",
        messagingSenderId: "889222798634",
        appId: "1:889222798634:web:86770b996003152f19d253"
    };

    const REDIRECT_URL = "home.html";
    // UPDATED: Fixed referral rewards
    const NEW_USER_REFERRAL_BONUS = 15; // 15 rupees for new user who uses referral code
    const REFERRER_REWARD = 5; // 5 rupees for referrer
    
    // NEW: Signup bonus range for users WITHOUT referral code
    const SIGNUP_BONUS_MIN = 1; // Minimum signup bonus
    const SIGNUP_BONUS_MAX = 10; // Maximum signup bonus

    // Initialize Firebase
    firebase.initializeApp(firebaseConfig);
    const auth = firebase.auth();
    const database = firebase.database();

    // User-friendly error messages
    const errorMessages = {
        "auth/invalid-email": "Please enter a valid Gmail address",
        "auth/user-disabled": "This account has been disabled",
        "auth/user-not-found": "No account found with this email",
        "auth/wrong-password": "Incorrect password",
        "auth/email-already-in-use": "This email is already registered",
        "auth/operation-not-allowed": "This operation is not allowed",
        "auth/weak-password": "Password must be 6-50 characters",
        "auth/too-many-requests": "Too many attempts. Please try again later",
        "auth/network-request-failed": "Network error. Please check your connection",
        "auth/expired-action-code": "The action code has expired. Please try again",
        "auth/invalid-action-code": "Invalid action code. Please try again",
        "default": "Please enter a valid Gmail address/password. or Please try again later"
    };

    // Current user waiting for verification
    let unverifiedUser = null;
    let currentMode = 'default'; // default, resetPassword, verifyEmail
    let authStateListener = null;
    let pendingSignupData = null; // Store signup data for later processing
    
    // NEW: Variables for signup bonus modal
    let pendingSignupBonusAmount = 0;
    let hasShownSignupBonusModal = false;
    let isClaimingBonus = false;
    let referralCodeUsed = null; // Store referral code used

    // Transaction ID Generator for authentication script
    class TransactionIDGenerator {
        constructor() {
            this.incomeSerial = 1;
            this.outgoingSerial = 1;
        }
        
        generateCryptoNumber() {
            // Generate 10-digit cryptographically secure random number
            const array = new Uint32Array(3);
            window.crypto.getRandomValues(array);
            const randomNum = (array[0] * array[1] + array[2]) % 10000000000;
            return randomNum.toString().padStart(10, '0');
        }
        
        generateIncomeID() {
            const cryptoNum = this.generateCryptoNumber();
            const serial = this.incomeSerial.toString().padStart(2, '0');
            this.incomeSerial++;
            if (this.incomeSerial > 99) this.incomeSerial = 1;
            return `IBR${cryptoNum}${serial}`;
        }
    }
    
    const transactionIDGen = new TransactionIDGenerator();

    // NEW: Function to extract referral code from URL
    function extractReferralCodeFromURL() {
        const urlParams = new URLSearchParams(window.location.search);
        const refCode = urlParams.get('ref');
        
        if (refCode && refCode.length === 10 && /^[A-Z0-9]+$/.test(refCode)) {
            console.log("Referral code found in URL:", refCode);
            return refCode.toUpperCase();
        }
        
        // Also check for other common referral parameter names
        const referralCode = urlParams.get('referral') || urlParams.get('referral_code') || urlParams.get('refcode');
        if (referralCode && referralCode.length === 10 && /^[A-Z0-9]+$/.test(referralCode)) {
            console.log("Referral code found in URL (alternative parameter):", referralCode);
            return referralCode.toUpperCase();
        }
        
        return null;
    }

    // NEW: Function to prefill referral code and switch to signup tab
    function prefillReferralCodeAndSwitchTab() {
        const refCode = extractReferralCodeFromURL();
        
        if (refCode) {
            // Switch to signup tab
            showTab('signup');
            
            // Prefill the referral code input field
            const referralInput = document.getElementById('signupReferralCode');
            if (referralInput) {
                referralInput.value = refCode;
                console.log("Referral code prefilled:", refCode);
                
                // Show a notification
                setTimeout(() => {
                    showToast(`Referral code ${refCode} has been prefilled!`, 'success');
                }, 500);
            }
            
            return true;
        }
        
        return false;
    }

    // NEW: Function to create confetti effect
    function createConfetti() {
        const modal = document.getElementById('signupBonusModal');
        const colors = ['#ffd700', '#ff9800', '#ff5722', '#4caf50', '#2196f3', '#9c27b0'];
        
        for (let i = 0; i < 50; i++) {
            const confetti = document.createElement('div');
            confetti.className = 'confetti';
            confetti.style.left = Math.random() * 100 + '%';
            confetti.style.top = Math.random() * 100 + '%';
            confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            confetti.style.width = Math.random() * 10 + 5 + 'px';
            confetti.style.height = Math.random() * 10 + 5 + 'px';
            confetti.style.animationDuration = Math.random() * 3 + 2 + 's';
            confetti.style.animationDelay = Math.random() * 2 + 's';
            modal.appendChild(confetti);
            
            // Remove confetti after animation
            setTimeout(() => {
                if (confetti.parentNode) {
                    confetti.parentNode.removeChild(confetti);
                }
            }, 5000);
        }
    }

    // Check URL parameters on page load
    window.onload = function() {
        const urlParams = new URLSearchParams(window.location.search);
        
        // Check for email verification mode
        if (urlParams.has('mode') && urlParams.get('mode') === 'verifyEmail') {
            handleEmailVerification();
            return;
        }
        
        // Default auth page
        showDefaultAuth();
        
        // Check for referral code and prefill if present
        const hasReferralCode = prefillReferralCodeAndSwitchTab();
        
        // Set up auth state listener
        setupAuthStateListener();
        
        // Check if user has pending signup bonus
        checkPendingSignupBonus();
    };

    // Check if user has pending signup bonus
    function checkPendingSignupBonus() {
        const user = auth.currentUser;
        if (user && user.emailVerified) {
            database.ref('appusers/' + user.uid + '/hasReceivedSignupBonus').once('value')
                .then(snapshot => {
                    if (snapshot.exists() && snapshot.val() === false && !hasShownSignupBonusModal) {
                        // User hasn't received signup bonus yet
                        database.ref('appusers/' + user.uid + '/pendingSignupBonusAmount').once('value')
                            .then(bonusSnapshot => {
                                if (bonusSnapshot.exists()) {
                                    pendingSignupBonusAmount = bonusSnapshot.val();
                                    showSignupBonusModal(pendingSignupBonusAmount);
                                }
                            });
                    }
                });
        }
    }

    // Show signup bonus modal
    function showSignupBonusModal(bonusAmount) {
        hasShownSignupBonusModal = true;
        document.getElementById('signupBonusAmountDisplay').textContent = '₹' + bonusAmount.toFixed(2);
        document.getElementById('signupBonusModal').classList.add('active');
        createConfetti();
        
        // Disable claim button if already claiming
        if (isClaimingBonus) {
            document.getElementById('claimBonusBtn').disabled = true;
            document.getElementById('claimBonusBtn').innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
        }
    }

    // Hide signup bonus modal
    function hideSignupBonusModal() {
        document.getElementById('signupBonusModal').classList.remove('active');
        // Clear confetti
        const confettiElements = document.querySelectorAll('.confetti');
        confettiElements.forEach(confetti => confetti.remove());
    }

    // Claim signup bonus function - UPDATED: Now creates all transactions for the user
    function claimSignupBonus() {
        if (isClaimingBonus) return;
        
        isClaimingBonus = true;
        const claimBtn = document.getElementById('claimBonusBtn');
        claimBtn.disabled = true;
        claimBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
        
        const user = auth.currentUser;
        if (!user) {
            showToast("User not found. Please try again.", 'error');
            isClaimingBonus = false;
            claimBtn.disabled = false;
            claimBtn.innerHTML = 'Claim';
            return;
        }
        
        const userId = user.uid;
        const bonusAmount = pendingSignupBonusAmount;
        
        if (!bonusAmount || bonusAmount <= 0) {
            showToast("No signup bonus available.", 'error');
            isClaimingBonus = false;
            claimBtn.disabled = false;
            claimBtn.innerHTML = 'Claim';
            return;
        }
        
        // Get current balance to calculate balance after
        database.ref('appusers/' + userId + '/totalBalance').once('value')
            .then(snapshot => {
                const currentBalance = snapshot.exists() ? Number(snapshot.val()) : 0;
                const balanceAfter = currentBalance + bonusAmount;
                
                // Generate transaction record - ONLY NOW CREATING TRANSACTION
                const transactionRecord = saveTransactionRecord(
                    userId, 
                    'signup_bonus', 
                    bonusAmount,
                    balanceAfter,
                    referralCodeUsed ? `Referral signup bonus using code: ${referralCodeUsed}` : `Welcome Signup Bonus`, 
                    referralCodeUsed ? 'Referral Bonus' : 'Signup Bonus', 
                    true
                );
                
                const updates = {};
                updates[`appusers/${userId}/withdrawableBalance`] = firebase.database.ServerValue.increment(bonusAmount);
                updates[`appusers/${userId}/totalBalance`] = firebase.database.ServerValue.increment(bonusAmount);
                updates[`appusers/${userId}/hasReceivedSignupBonus`] = true;
                updates[`appusers/${userId}/pendingSignupBonusAmount`] = null; // Remove pending amount
                
                // Add history - ONLY NOW CREATING HISTORY
                const historyKey = referralCodeUsed ? `referral_bonus_${Date.now()}` : `signup_bonus_${Date.now()}`;
                updates[`appusers/${userId}/history/${historyKey}`] = {
                    type: referralCodeUsed ? 'referral_bonus' : 'signup_bonus',
                    amount: bonusAmount,
                    timestamp: Date.now(),
                    description: referralCodeUsed ? `Referral signup bonus using code: ${referralCodeUsed}` : `signup bonus claimed`,
                    transactionId: transactionRecord.value.transactionId
                };
                
                // Add transaction record to updates - ONLY NOW CREATING TRANSACTION RECORD
                updates[transactionRecord.path] = transactionRecord.value;

                return database.ref().update(updates);
            })
            .then(() => {
                showToast(`Congratulations! You claimed ₹${bonusAmount} signup bonus!`, 'success');
                
                // Show success animation
                claimBtn.innerHTML = '<i class="fas fa-check"></i> Bonus Claimed!';
                claimBtn.style.background = 'linear-gradient(135deg, #4CAF50, #45a049)';
                
                // Wait a moment then redirect
                setTimeout(() => {
                    hideSignupBonusModal();
                    saveToLocalStorage(user, "email/password");
                    setTimeout(() => {
                        window.location.href = REDIRECT_URL;
                    }, 50);
                }, 150);
            })
            .catch(error => {
                console.error("Error claiming signup bonus:", error);
                showToast("Error claiming signup bonus. Please try again.", 'error');
                isClaimingBonus = false;
                claimBtn.disabled = false;
                claimBtn.innerHTML = 'Claim';
            });
    }

    // Set up auth state listener with proper logic
    function setupAuthStateListener() {
        if (authStateListener) {
            authStateListener(); // Unsubscribe previous listener
        }
        
        authStateListener = auth.onAuthStateChanged(user => {
            console.log("Auth state changed, user:", user ? "Logged in" : "Not logged in");
            
            if (user) {
                // User is logged in - check if we should redirect
                const urlParams = new URLSearchParams(window.location.search);
                const mode = urlParams.get('mode');
                
                // Only redirect if not in verification mode
                if (!mode || mode !== 'verifyEmail') {
                    // Check if user is verified (for email/password users)
                    if (user.emailVerified || user.providerData[0].providerId !== 'password') {
                        // Check if user has claimed signup bonus
                        database.ref('appusers/' + user.uid + '/hasReceivedSignupBonus').once('value')
                            .then(snapshot => {
                                const hasReceivedSignupBonus = snapshot.exists() ? snapshot.val() : false;
                                
                                if (hasReceivedSignupBonus) {
                                    // User has claimed bonus, redirect to home
                                    console.log("User has claimed signup bonus, redirecting to home");
                                    saveToLocalStorage(user, user.providerData[0].providerId);
                                    setTimeout(() => {
                                        window.location.href = REDIRECT_URL;
                                    }, 100);
                                } else {
                                    // User hasn't claimed bonus, check for pending bonus
                                    console.log("User hasn't claimed signup bonus, checking for pending bonus");
                                    database.ref('appusers/' + user.uid + '/pendingSignupBonusAmount').once('value')
                                        .then(bonusSnapshot => {
                                            if (bonusSnapshot.exists() && !hasShownSignupBonusModal) {
                                                pendingSignupBonusAmount = bonusSnapshot.val();
                                                showSignupBonusModal(pendingSignupBonusAmount);
                                            } else {
                                                // No pending bonus, redirect to home
                                                console.log("No pending bonus, redirecting to home");
                                                saveToLocalStorage(user, user.providerData[0].providerId);
                                                setTimeout(() => {
                                                    window.location.href = REDIRECT_URL;
                                                }, 100);
                                            }
                                        });
                                }
                            });
                    } else {
                        console.log("User not verified, showing verification modal");
                        // For unverified email users, show verification modal
                        unverifiedUser = user;
                        showVerificationModal(user.email);
                    }
                }
            } else {
                console.log("No user, showing auth forms");
                document.querySelector(".auth-body").style.display = "block";
                document.getElementById("userInfo").style.display = "none";
            }
        });
    }

    // Show default authentication page
    function showDefaultAuth() {
        currentMode = 'default';
        document.getElementById('authTabs').style.display = 'flex';
        document.getElementById('verificationSuccess').style.display = 'none';
        
        document.getElementById('pageTitle').textContent = 'Welcome Back!';
        document.getElementById('pageSubtitle').textContent = 'Please Sign in to access your account';
        
        showTab('login');
    }

    // Handle email verification from URL
    function handleEmailVerification() {
        const urlParams = new URLSearchParams(window.location.search);
        const oobCode = urlParams.get('oobCode');
        
        if (!oobCode) {
            showToast("Invalid verification link", "error");
            showDefaultAuth();
            return;
        }
        
        auth.applyActionCode(oobCode)
            .then(() => {
                // Email verified successfully
                document.getElementById('authTabs').style.display = 'none';
                document.getElementById('login').classList.remove('active');
                document.getElementById('signup').classList.remove('active');
                document.getElementById('verificationSuccess').style.display = 'block';
                
                document.getElementById('pageTitle').textContent = 'Email Verified!';
                document.getElementById('pageSubtitle').textContent = 'Your email has been successfully verified';
                
                // Reload user to get updated verification status
                auth.currentUser.reload().then(() => {
                    console.log("User reloaded after verification");
                    // Check if user has pending bonus
                    checkPendingSignupBonus();
                });
            })
            .catch(error => {
                showToast(getErrorMessage(error), 'error');
                showDefaultAuth();
            });
    }

    // Show verification modal
    function showVerificationModal(email) {
        document.getElementById('verificationMessage').textContent = 
            `A verification link has been sent to ${email}.You must verify your email to get Started.`;
        document.getElementById('verificationModal').classList.add('active');
        
        // Clear localStorage to prevent main platform from thinking user is authenticated
        localStorage.removeItem('uid');
        localStorage.removeItem('email');
        localStorage.removeItem('login_method');
    }

    // Hide verification modal with close button
    function closeVerificationModal() {
        document.getElementById('verificationModal').classList.remove('active');
        unverifiedUser = null;
        pendingSignupData = null;
        
        // Clear the signup form if user wants to enter different email
        document.getElementById('signupEmail').value = '';
        document.getElementById('signupPassword').value = '';
        document.getElementById('confirmPassword').value = '';
        document.getElementById('signupReferralCode').value = '';
        
        showToast("You must verify yourself to get started", 'warning');
    }

    // Hide verification modal (original function)
    function hideVerificationModal() {
        document.getElementById('verificationModal').classList.remove('active');
    }

    // Resend verification email
    function resendVerificationEmail() {
        if (unverifiedUser) {
            unverifiedUser.sendEmailVerification()
                .then(() => {
                    showToast("Verification email resent successfully!", 'success');
                })
                .catch(error => {
                    showToast(getErrorMessage(error), 'error');
                });
        }
    }

    // Check if email is verified - UPDATED TO SHOW SIGNUP BONUS MODAL
    function checkEmailVerification() {
        if (unverifiedUser) {
            unverifiedUser.reload()
                .then(() => {
                    if (unverifiedUser.emailVerified) {
                        hideVerificationModal();
                        showToast("Email verified successfully! Here's your welcome bonus!", 'success');
                        
                        // Store the referral code used
                        referralCodeUsed = pendingSignupData?.referralCode;
                        
                        // Generate unique referral code and complete user setup
                        generateAndAssignUniqueReferralCode(unverifiedUser)
                            .then(() => {
                                // Process referral code and determine bonus amount
                                // UPDATED: Process referrer immediately, but not the new user's transaction
                                return processVerifiedUserForBonus(unverifiedUser);
                            })
                            .then((bonusAmount) => {
                                // Store pending bonus amount - NO TRANSACTION CREATED HERE
                                pendingSignupBonusAmount = bonusAmount;
                                
                                // Save pending bonus to database - STORE ONLY PENDING AMOUNT
                                return database.ref('appusers/' + unverifiedUser.uid).update({
                                    pendingSignupBonusAmount: bonusAmount,
                                    hasReceivedSignupBonus: false
                                });
                            })
                            .then(() => {
                                // Show signup bonus modal
                                showSignupBonusModal(pendingSignupBonusAmount);
                            })
                            .catch(error => {
                                console.error("Error in user setup:", error);
                                showToast("Error setting up your account. Please try again.", 'error');
                            });
                    } else {
                        showToast("Email not verified yet. Please check your inbox.", 'warning');
                    }
                })
                .catch(error => {
                    showToast(getErrorMessage(error), 'error');
                });
        }
    }

    // Generate unique referral code by checking entire Firebase database
    async function generateAndAssignUniqueReferralCode(user) {
        let attempts = 0;
        const maxAttempts = 20;
        
        while (attempts < maxAttempts) {
            attempts++;
            
            // Generate a referral code
            const referralCode = generateReferralCode();
            
            try {
                // Check if this code already exists in the entire database
                const snapshot = await database.ref('referralCodes/' + referralCode).once('value');
                
                if (!snapshot.exists()) {
                    // Code doesn't exist, create user data with this unique code
                    const userId = user.uid;
                    const email = user.email || "Guest Account";
                    const timestamp = firebase.database.ServerValue.TIMESTAMP;

                    const userData = {
                        email: email,
                        referralCode: referralCode,
                        BankDetails: {
                            accountNumber: "",
                            accountName: "",
                            bankName: "",
                            ifscCode: ""
                        },
                        totalBalance: 0, // Set to 0 initially - no bonus added yet
                        withdrawableBalance: 0, // Set to 0 initially - no bonus added yet
                        depositHistory: {},
                        withdrawalHistory: {},
                        Referrals: {},
                        referralEarnings: 0,
                        notifications: {},
                        transactionRecords: {}, // Empty - no transactions yet
                        history: {}, // Empty - no history yet
                        createdAt: timestamp,
                        lastLogin: timestamp,
                        hasUsedReferral: false,
                        hasReceivedSignupBonus: false,
                        pendingSignupBonusAmount: 0, // Will be set later
                        emailVerified: user.emailVerified || false
                    };

                    // Create transaction to ensure atomic update
                    const updates = {};
                    updates['appusers/' + userId] = userData;
                    updates['referralCodes/' + referralCode] = userId;

                    await database.ref().update(updates);
                    
                    console.log("Unique referral code assigned:", referralCode);
                    return referralCode;
                }
                // If code exists, loop will continue and generate new code
            } catch (error) {
                console.error("Error checking/assigning referral code:", error);
                throw error;
            }
        }
        
        throw new Error("Failed to generate unique referral code after " + maxAttempts + " attempts");
    }

    // Function to save transaction record (used ONLY when user claims bonus)
    function saveTransactionRecord(userId, type, amount, balanceAfter, description, transactionName, isIncome = true) {
        const transactionId = transactionIDGen.generateIncomeID();
        const timestamp = Date.now();
        
        const transactionRecord = {
            type: type,
            transactionId: transactionId,
            amount: amount,
            description: description,
            transactionName: transactionName,
            timestamp: timestamp,
            balanceAfter: balanceAfter,
            isIncome: isIncome,
            transactionType: isIncome ? 'added' : 'deducted'
        };
        
        // Return the update path
        const recordKey = `transaction_${timestamp}_${Math.random().toString(36).substr(2, 9)}`;
        return {
            path: `appusers/${userId}/transactionRecords/${recordKey}`,
            value: transactionRecord
        };
    }

    // Process verified user for bonus (determine bonus amount)
    async function processVerifiedUserForBonus(user) {
        try {
            const userId = user.uid;
            
            // Check if user has already received signup bonus
            const snapshot = await database.ref('appusers/' + userId + '/hasReceivedSignupBonus').once('value');
            
            if (snapshot.exists() && snapshot.val() === true) {
                // User already received bonus
                return 0;
            }
            
            // Check for referral code
            const referralCode = pendingSignupData?.referralCode;
            
            if (referralCode && referralCode.length === 10) {
                // Process referral code and award rewards
                // UPDATED: Process referrer's transaction immediately, but NOT new user's transaction
                const result = await processSignupReferralCode(userId, referralCode);
                return result.bonusAmount;
            } else {
                // No referral code, give random signup bonus
                const randomBonus = generateRandomSignupBonus();
                return randomBonus;
            }
        } catch (error) {
            console.error("Error in processVerifiedUserForBonus:", error);
            // Return minimum bonus on error
            return SIGNUP_BONUS_MIN;
        }
    }

    // Generate random signup bonus
    function generateRandomSignupBonus() {
        const randomAmount = (Math.random() * (SIGNUP_BONUS_MAX - SIGNUP_BONUS_MIN) + SIGNUP_BONUS_MIN).toFixed(2);
        return parseFloat(randomAmount);
    }

    // Process referral code from signup form - UPDATED: Only process referrer's transaction, NOT new user's
    async function processSignupReferralCode(userId, referralCode) {
        if (!referralCode || referralCode.length !== 10 || !/^[A-Z0-9]+$/.test(referralCode)) {
            // Invalid referral code, award random signup bonus
            const randomBonus = generateRandomSignupBonus();
            return { bonusAmount: randomBonus, isReferral: false };
        }
        
        try {
            // Check if referral code exists
            const snapshot = await database.ref('referralCodes/' + referralCode).once('value');
            
            if (!snapshot.exists()) {
                // Invalid referral code
                const randomBonus = generateRandomSignupBonus();
                return { bonusAmount: randomBonus, isReferral: false };
            }
            
            const refereeId = snapshot.val();
            
            // Check if user is trying to use their own referral code
            if (refereeId === userId) {
                const randomBonus = generateRandomSignupBonus();
                return { bonusAmount: randomBonus, isReferral: false };
            }
            
            // Check if user has already used a referral code
            const hasUsedSnapshot = await database.ref(`appusers/${userId}/hasUsedReferral`).once('value');
            if (hasUsedSnapshot.exists() && hasUsedSnapshot.val() === true) {
                const randomBonus = generateRandomSignupBonus();
                return { bonusAmount: randomBonus, isReferral: false };
            }
            
            const timestamp = Date.now();
            const updates = {};

            // Get current balance for referrer
            const refereeBalanceSnapshot = await database.ref(`appusers/${refereeId}/totalBalance`).once('value');
            const refereeCurrentBalance = refereeBalanceSnapshot.exists() ? Number(refereeBalanceSnapshot.val()) : 0;
            const refereeBalanceAfter = refereeCurrentBalance + REFERRER_REWARD;

            // Generate transaction record for referrer earning referral - PROCESS REFERRER IMMEDIATELY
            const referrerTransaction = saveTransactionRecord(
                refereeId,
                'referral_earned',
                REFERRER_REWARD,
                refereeBalanceAfter,
                `Referral earnings from new user signup (Code: ${referralCode})`,
                'Referral Earnings',
                true
            );

            // Mark that new user has used a referral code
            // BUT DO NOT CREATE ANY TRANSACTION OR ADD BALANCE FOR NEW USER YET
            updates[`appusers/${userId}/hasUsedReferral`] = true;
            updates[`appusers/${userId}/referredVia`] = referralCode;
            // DON'T set hasReceivedSignupBonus here - user needs to claim it
            // DON'T update withdrawableBalance or totalBalance for new user here
            // DON'T create transaction record for new user here
            // DON'T add history for new user here
            
            // Update referrer's data - PROCESS REFERRER IMMEDIATELY
            updates[`appusers/${refereeId}/referralEarnings`] = firebase.database.ServerValue.increment(REFERRER_REWARD);
            updates[`appusers/${refereeId}/withdrawableBalance`] = firebase.database.ServerValue.increment(REFERRER_REWARD);
            updates[`appusers/${refereeId}/totalBalance`] = firebase.database.ServerValue.increment(REFERRER_REWARD);
            
            // Add referral to referrer's Referrals list
            updates[`appusers/${refereeId}/Referrals/${userId}`] = {
                email: auth.currentUser?.email || "Guest Account",
                timestamp: timestamp,
                status: 'active',
                earned: REFERRER_REWARD,
                code: referralCode,
                transactionId: referrerTransaction.value.transactionId
            };
            
            // Add history for referrer
            const referrerHistoryKey = `ref_earned_${timestamp}`;
            updates[`appusers/${refereeId}/history/${referrerHistoryKey}`] = {
                type: 'referral_earned',
                from: userId,
                to: refereeId,
                code: referralCode,
                amount: REFERRER_REWARD,
                timestamp: timestamp,
                description: `Referral earnings from new user (Code used: ${referralCode})`,
                transactionId: referrerTransaction.value.transactionId
            };
            
            // Add transaction record for referrer
            updates[referrerTransaction.path] = referrerTransaction.value;

            await database.ref().update(updates);
            
            console.log(`Referral processed: ${refereeId} earned ₹${REFERRER_REWARD} from ${userId}. ${userId}'s ₹${NEW_USER_REFERRAL_BONUS} is pending until claim.`);
            
            // Return the bonus amount for new user (to be claimed later)
            return { bonusAmount: NEW_USER_REFERRAL_BONUS, isReferral: true, refereeId: refereeId };
            
        } catch (error) {
            console.error("Error processing referral:", error);
            // On error, give random bonus
            const randomBonus = generateRandomSignupBonus();
            return { bonusAmount: randomBonus, isReferral: false };
        }
    }

    // Securely generate a random 10-character referral code
    function generateReferralCode(length = 10) {
        const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let result = '';
        const values = new Uint32Array(length);
        window.crypto.getRandomValues(values);
        for (let i = 0; i < length; i++) {
            result += charset[values[i] % charset.length];
        }
        return result;
    }

    // Create user data in Realtime Database WITHOUT referral code initially
    async function createUserData(user) {
        const userId = user.uid;
        const email = user.email || "Guest Account";
        const timestamp = firebase.database.ServerValue.TIMESTAMP;

        const userData = {
            email: email,
            referralCode: "", // Will be set after verification
            BankDetails: {
                accountNumber: "",
                accountName: "",
                bankName: "",
                ifscCode: ""
            },
            totalBalance: 0, // Start with 0 - no bonus yet
            withdrawableBalance: 0, // Start with 0 - no bonus yet
            depositHistory: {},
            withdrawalHistory: {},
            Referrals: {},
            referralEarnings: 0,
            notifications: {},
            transactionRecords: {}, // Empty - no transactions yet
            history: {}, // Empty - no history yet
            createdAt: timestamp,
            lastLogin: timestamp,
            hasUsedReferral: false,
            hasReceivedSignupBonus: false,
            pendingSignupBonusAmount: 0, // Will be set after verification
            emailVerified: user.emailVerified || false
        };

        await database.ref('appusers/' + userId).set(userData);
        console.log("User data created without referral code (will be set after verification)");
        return userData;
    }

    // Update last login timestamp
    function updateLastLogin(userId) {
        return database.ref('appusers/' + userId + '/lastLogin').set(firebase.database.ServerValue.TIMESTAMP);
    }

    // Check if user exists in database, if not create
    function ensureUserExists(user) {
        return database.ref('appusers/' + user.uid).once('value')
            .then(snapshot => {
                if (!snapshot.exists()) {
                    return createUserData(user);
                } else {
                    return updateLastLogin(user.uid);
                }
            });
    }

    // Show toast notification
    function showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        const toastMessage = document.getElementById('toast-message');
        const toastIcon = toast.querySelector('i');

        toast.className = `toast ${type}`;
        toastMessage.textContent = message;

        if (type === 'success') {
            toastIcon.className = 'fas fa-check-circle';
        } else if (type === 'error') {
            toastIcon.className = 'fas fa-exclamation-circle';
        } else if (type === 'warning') {
            toastIcon.className = 'fas fa-exclamation-triangle';
        }

        toast.classList.add('show');

        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    // Get user-friendly error message
    function getErrorMessage(error) {
        const code = error.code || error.message;
        return errorMessages[code] || errorMessages.default;
    }

    // Tab switching - UPDATED to check for referral code when switching to signup tab
    function showTab(tabId) {
        document.querySelectorAll('.auth-form').forEach(form => {
            form.classList.remove('active');
        });
        document.querySelectorAll('.auth-tab').forEach(tab => {
            tab.classList.remove('active');
        });

        document.getElementById(tabId).classList.add('active');
        document.querySelector(`.auth-tab[onclick="showTab('${tabId}')"]`).classList.add('active');
        
        // Check for referral code in URL when switching to signup tab
        if (tabId === 'signup') {
            const refCode = extractReferralCodeFromURL();
            if (refCode) {
                const referralInput = document.getElementById('signupReferralCode');
                if (referralInput && !referralInput.value) {
                    referralInput.value = refCode;
                    showToast(`Referral code ${refCode} has been prefilled!`, 'success');
                }
            }
        }
    }

    // Save to localStorage (Updated for better compatibility)
    function saveToLocalStorage(user, method) {
        if (method === "email/password") {
            if (user.emailVerified) {
                localStorage.setItem("uid", user.uid);
                localStorage.setItem("email", user.email || "Guest Account");
                localStorage.setItem("login_method", method);
                console.log("User data saved to localStorage (email verified)");
            } else {
                console.log("User data NOT saved to localStorage (email not verified)");
                localStorage.removeItem('uid');
                localStorage.removeItem('email');
                localStorage.removeItem('login_method');
            }
        } else {
            localStorage.setItem("uid", user.uid);
            localStorage.setItem("email", user.email || "Guest Account");
            localStorage.setItem("login_method", method);
            console.log("User data saved to localStorage for method: " + method);
        }
    }

    // Check password strength
    function checkPasswordStrength() {
        const password = document.getElementById('signupPassword').value;
        const strengthBar = document.getElementById('passwordStrength');
        
        strengthBar.style.width = '0%';
        strengthBar.style.backgroundColor = '#e74c3c';
        
        if (password.length === 0) return;
        
        let strength = 0;
        
        if (password.length >= 6) strength += 70;
        if (password.length >= 10) strength += 10;
        if (password.length >= 15) strength += 5;
        if (password.length >= 20) strength += 5;
        if (/\d/.test(password)) strength += 5;
        if (/[^A-Za-z0-9]/.test(password)) strength += 5;
        
        strength = Math.min(strength, 100);
        strengthBar.style.width = strength + '%';
        
        if (strength < 40) {
            strengthBar.style.backgroundColor = '#e74c3c';
        } else if (strength < 70) {
            strengthBar.style.backgroundColor = '#f39c12';
        } else {
            strengthBar.style.backgroundColor = '#2ecc71';
        }
    }

    // Validate email - UPDATED TO ONLY ALLOW @gmail.com
    function validateEmail(email) {
        const re = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;
        return re.test(email.toLowerCase());
    }

    // Validate password (updated: 6-50 characters, any characters allowed)
    function validatePassword(password) {
        return password.length >= 6 && password.length <= 50;
    }

    // Show password reset using Firebase default
    function showPasswordReset() {
        const email = document.getElementById('loginEmail').value;
        
        if (!validateEmail(email)) {
            showToast("Please enter a valid Gmail address (@gmail.com only) to reset password", 'error');
            return;
        }
        
        auth.sendPasswordResetEmail(email)
            .then(() => {
                showToast("Password reset link sent to your email. Check your inbox.", 'success');
            })
            .catch(error => {
                showToast(getErrorMessage(error), 'error');
            });
    }

    // Redirect after login - FIXED: No signup bonus on login
    function redirectAfterLogin(user, method) {
        const spinnerId = method === 'email/password' ? 'loginSpinner' : 'signupSpinner';
        document.getElementById(spinnerId).style.display = 'block';
        
        if (method === 'email/password') {
            if (!user.emailVerified) {
                unverifiedUser = user;
                document.getElementById(spinnerId).style.display = 'none';
                showVerificationModal(user.email);
                return;
            }
        }
        
        // Check if user has claimed signup bonus
        database.ref('appusers/' + user.uid + '/hasReceivedSignupBonus').once('value')
            .then(snapshot => {
                const hasReceivedSignupBonus = snapshot.exists() ? snapshot.val() : false;
                
                if (!hasReceivedSignupBonus) {
                    // User hasn't claimed bonus, check for pending bonus
                    return database.ref('appusers/' + user.uid + '/pendingSignupBonusAmount').once('value')
                        .then(bonusSnapshot => {
                            if (bonusSnapshot.exists() && !hasShownSignupBonusModal) {
                                pendingSignupBonusAmount = bonusSnapshot.val();
                                document.getElementById(spinnerId).style.display = 'none';
                                showSignupBonusModal(pendingSignupBonusAmount);
                            } else {
                                // No pending bonus, proceed with normal login
                                completeLoginRedirect(user, method, spinnerId);
                            }
                        });
                } else {
                    // User has claimed bonus, proceed with normal login
                    completeLoginRedirect(user, method, spinnerId);
                }
            })
            .catch(error => {
                console.error("Error checking signup bonus:", error);
                completeLoginRedirect(user, method, spinnerId);
            });
    }
    
    // Helper function to complete login redirect
    function completeLoginRedirect(user, method, spinnerId) {
        saveToLocalStorage(user, method);
        
        ensureUserExists(user)
            .then(() => {
                showToast(`Welcome ${user.email || 'Dear Guest'}!`, 'success');
                
                // Redirect to home page
                setTimeout(() => {
                    window.location.href = REDIRECT_URL;
                }, 1000);
            })
            .catch(error => {
                showToast("Error setting up your account. Please try again.", 'error');
                console.error("Error ensuring user exists:", error);
                document.getElementById(spinnerId).style.display = 'none';
            });
    }

    // Email/Password Sign Up - STRICT EMAIL VERIFICATION
    function signUp() {
        const email = document.getElementById("signupEmail").value;
        const password = document.getElementById("signupPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;
        const referralCode = document.getElementById("signupReferralCode").value.trim().toUpperCase();
        
        if (!email || !password || !confirmPassword) {
            showToast("Please fill in all fields", 'error');
            return;
        }
        
        if (!validateEmail(email)) {
            showToast("Please enter a valid Gmail address (@gmail.com only)", 'error');
            return;
        }
        
        if (!validatePassword(password)) {
            showToast("Password must be 6-50 characters", 'error');
            return;
        }
        
        if (password !== confirmPassword) {
            showToast("Passwords don't match!", 'error');
            return;
        }
        
        document.getElementById('signupSpinner').style.display = 'block';
        
        // Store referral code for later processing after verification
        pendingSignupData = {
            referralCode: referralCode
        };
        
        auth.createUserWithEmailAndPassword(email, password)
            .then(result => {
                // Create initial user data without referral code
                return createUserData(result.user)
                    .then(() => {
                        return result.user.sendEmailVerification();
                    })
                    .then(() => {
                        unverifiedUser = result.user;
                        showVerificationModal(email);
                        document.getElementById('signupSpinner').style.display = 'none';
                        showToast("Verification email sent! Please check your inbox.", 'success');
                        
                        // Clear form
                        document.getElementById('signupEmail').value = '';
                        document.getElementById('signupPassword').value = '';
                        document.getElementById('confirmPassword').value = '';
                        document.getElementById('signupReferralCode').value = '';
                    });
            })
            .catch(error => {
                document.getElementById('signupSpinner').style.display = 'none';
                pendingSignupData = null;
                showToast(getErrorMessage(error), 'error');
            });
    }

    // Email/Password Sign In - STRICT EMAIL VERIFICATION
    function signIn() {
        const email = document.getElementById("loginEmail").value;
        const password = document.getElementById("loginPassword").value;
        
        if (!email || !password) {
            showToast("Please fill in all fields", 'error');
            return;
        }
        
        if (!validateEmail(email)) {
            showToast("Please enter a valid Gmail address (@gmail.com only)", 'error');
            return;
        }
        
        document.getElementById('loginSpinner').style.display = 'block';
        
        auth.signInWithEmailAndPassword(email, password)
            .then(result => {
                if (!result.user.emailVerified) {
                    unverifiedUser = result.user;
                    showVerificationModal(email);
                    document.getElementById('loginSpinner').style.display = 'none';
                    
                    auth.signOut().then(() => {
                        showToast("Please verify your email before logging in", 'warning');
                    });
                } else {
                    redirectAfterLogin(result.user, "email/password");
                }
            })
            .catch(error => {
                document.getElementById('loginSpinner').style.display = 'none';
                showToast(getErrorMessage(error), 'error');
            });
    }

    // Check if user is already logged in via localStorage (legacy check)
    function checkExistingAuth() {
        const storedUid = localStorage.getItem('uid');
        if (storedUid) {
            // Check with Firebase if user exists and is verified
            const currentUser = auth.currentUser;
            if (currentUser) {
                if (currentUser.emailVerified || currentUser.providerData[0].providerId !== 'password') {
                    console.log("User already authenticated, redirecting...");
                    setTimeout(() => {
                        window.location.href = REDIRECT_URL;
                    }, 500);
                } else {
                    // Clear localStorage if user is not verified
                    localStorage.clear();
                }
            }
        }
    }

    // Initial check on page load
    checkExistingAuth();