// ====================
// IMPROVED SOUND SYSTEM
// ====================

// Audio Context for better performance
let audioContext;
let isAudioContextInitialized = false;

// SFX Pool System
const SFX_POOL_SIZE = 5; // Number of audio buffers per sound for concurrent playback
const sfxBuffers = {};
const sfxPool = {};

// Sound URLs
const soundUrls = {
  click: 'https://audio.jukehost.co.uk/dJcPA33b1HQxZbNuq3SCyi9ejzBKXHJM',
  copy: 'https://audio.jukehost.co.uk/BYniuJVgZDVPXqAsJnbNQQMT2OBggWh2',
  modalClose: 'https://audio.jukehost.co.uk/4Uj1GPG7G07rx3FJCXKbYLRopwZEvEKj',
  alert: 'https://audio.jukehost.co.uk/iuYcwaUqqpWDVpLOraOIz0OgqeaZSfT7',
  success: 'https://audio.jukehost.co.uk/93zIHUwOUTFF1mpNMJlB1c647rqFsgEg'
};

// Initialize Audio System
function initializeAudioSystem() {
  try {
    // Create Audio Context
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    isAudioContextInitialized = true;
    
    // Preload all sound effects
    preloadAllSounds();
    
    console.log('Audio system initialized successfully');
  } catch (error) {
    console.error('Failed to initialize audio system:', error);
    // Fallback to HTML5 Audio
    initializeFallbackAudio();
  }
}

// Fallback to HTML5 Audio if Web Audio API fails
let fallbackAudioElements = {};

function initializeFallbackAudio() {
  // Create fallback audio elements for sound effects only
  for (const [key, url] of Object.entries(soundUrls)) {
    fallbackAudioElements[key] = new Audio(url);
    fallbackAudioElements[key].preload = 'auto';
  }
}

// Preload all sound effects
async function preloadAllSounds() {
  if (!isAudioContextInitialized) return;
  
  for (const [soundName, url] of Object.entries(soundUrls)) {
    try {
      // Fetch and decode audio
      const response = await fetch(url);
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
      
      // Store the decoded buffer
      sfxBuffers[soundName] = audioBuffer;
      
      // Initialize pool for this sound
      sfxPool[soundName] = [];
      for (let i = 0; i < SFX_POOL_SIZE; i++) {
        sfxPool[soundName].push({
          buffer: audioBuffer,
          source: null,
          lastPlayed: 0
        });
      }
      
      console.log(`Preloaded sound: ${soundName}`);
    } catch (error) {
      console.error(`Failed to preload sound ${soundName}:`, error);
    }
  }
}

// Play sound effect using pool system
function playSound(soundName) {
  try {
    if (!isAudioContextInitialized || !sfxPool[soundName]) {
      // Fallback to HTML5 Audio
      playFallbackSound(soundName);
      return;
    }
    
    // Resume audio context if suspended (required by browsers)
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }
    
    // Find available sound from pool
    const pool = sfxPool[soundName];
    const now = Date.now();
    
    // Try to find a sound that's not currently playing
    for (const sound of pool) {
      if (!sound.source || sound.source.playbackState === sound.source.FINISHED) {
        playSoundFromPool(sound);
        return;
      }
    }
    
    // If all sounds are playing, use the one that was played least recently
    let oldestSound = pool[0];
    for (const sound of pool) {
      if (sound.lastPlayed < oldestSound.lastPlayed) {
        oldestSound = sound;
      }
    }
    
    playSoundFromPool(oldestSound);
    
  } catch (error) {
    console.error('Error playing sound:', error);
    playFallbackSound(soundName);
  }
}

function playSoundFromPool(sound) {
  sound.source = audioContext.createBufferSource();
  sound.source.buffer = sound.buffer;
  sound.source.connect(audioContext.destination);
  sound.source.start(0);
  sound.lastPlayed = Date.now();
  
  // Clean up when sound finishes
  sound.source.onended = () => {
    sound.source = null;
  };
}

// Fallback sound playback
function playFallbackSound(soundName) {
  try {
    const audio = fallbackAudioElements[soundName];
    if (audio) {
      audio.currentTime = 0;
      audio.play().catch(e => console.log('Fallback audio play failed:', e));
    }
  } catch (error) {
    console.error('Fallback sound error:', error);
  }
}

// Helper function to load audio buffer
async function loadAudioBuffer(url) {
  const response = await fetch(url);
  const arrayBuffer = await response.arrayBuffer();
  return await audioContext.decodeAudioData(arrayBuffer);
}

// ====================
// UPDATED APP LOGIC WITH FIREBASE CONFIGURABLE DATA
// ====================

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyD0Ne46PQqmvUnsq89GUJlKfLpWvsHmtbk",
  authDomain: "kimi-win-90b82.firebaseapp.com",
  databaseURL: "https://kimi-win-90b82-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "kimi-win-90b82",
  storageBucket: "kimi-win-90b82.firebasestorage.app",
  messagingSenderId: "889222798634",
  appId: "1:889222798634:web:86770b996003152f19d253"
};

// Initialize Firebase
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
const database = firebase.database();
const auth = firebase.auth();

// Configurable variables from Firebase
let currentAppLinks = [];
let amountQrCodes = {};
let UNIVERSAL_UPI_ID = '';
let predefinedAmounts = [];
let customAmountQrFallback = '';

// Function to load configuration from Firebase
async function loadFirebaseConfig() {
  try {
    // Load app links
    const appLinksSnapshot = await database.ref('config/appLinks').once('value');
    currentAppLinks = appLinksSnapshot.val() || [
      'https://play.google.com/store/apps/details?id=com.mobikwik_new',
      'https://play.google.com/store/apps/details?id=com.phonepe.app',
      'https://play.google.com/store/apps/details?id=net.one97.paytm',
      'upi://pay?pa=8099997729-2@axl&pn=******7729&mc=0000&mode=02&purpose=00',
    ];
    
    // Load QR codes for different amounts
    const qrCodesSnapshot = await database.ref('config/amountQrCodes').once('value');
    amountQrCodes = qrCodesSnapshot.val() || {};
    
    // Load UPI ID
    const upiIdSnapshot = await database.ref('config/universalUpiId').once('value');
    UNIVERSAL_UPI_ID = upiIdSnapshot.val() || 'kimiapi92@oksbi';
    
    // Load predefined amounts
    const amountsSnapshot = await database.ref('config/predefinedAmounts').once('value');
    predefinedAmounts = amountsSnapshot.val() || [50, 100, 200, 300, 500, 1000, 1500, 2000, 5000, 10000, 20000, 50000];
    
    // Load fallback QR for custom amounts
    const fallbackQrSnapshot = await database.ref('config/customAmountQrFallback').once('value');
    customAmountQrFallback = fallbackQrSnapshot.val() || 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjfsfEFOY0tOTtp-eJFUUjZ2cDYyFDna-91Gu421llz_3esGgM4q3PT9jJqx8QLlA6pl2GIGbsrZE-o03UKqkHR9j3AlbodUit6G2aVR97kZ-djMUS9XA3N4HgstLmh3pdHqtnT3M_ApmjG6sG6FY28XPRwdzExjBX_ZcgyClooGwHGM-546YVPBXFZjSo/s500/1000110947.png';
    
    console.log('Firebase configuration loaded successfully');
  } catch (error) {
    console.error('Error loading Firebase configuration:', error);
    // Set default values if Firebase load fails
    setDefaultConfig();
  }
}

// Set default configuration if Firebase fails
function setDefaultConfig() {
  currentAppLinks = [
    'https://play.google.com/store/apps/details?id=com.mobikwik_new',
    'https://play.google.com/store/apps/details?id=com.phonepe.app',
    'https://play.google.com/store/apps/details?id=net.one97.paytm',
    'upi://pay?pa=8099997729-2@axl&pn=******7729&mc=0000&mode=02&purpose=00',
  ];
  
  amountQrCodes = {
    50: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjrFfD-Wx6SeMWRFANLoKmdwS43wAokxOR-huzVCgd1bB4kej5pu897KEolYSfYAN3MJprInBcOn3OV07DxVQW49Qlrb6eLsN0OX4pxxGnZfTM6oF7G9YeumSM0CpcbwPmO6RoD3yNM9DtIHhn6Kl3blsxfGYn0iOqgpk1-NYPCy5msTZ7YmBF2Ct1BFyM/s500/1000110948.png',
    100: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgTw1NqQBoQHFkX1dmUqnQXbpacC5elZH1fWTELV4pOJW3O52YcQk6deitbyzk6Z-LuNLbdk7hzOvFJVyN6V2mI9-DS10iAn6AaShQX3WvbPg-buOHjMOz8JlcE38Bs8pSL2u9bU36PSn55RV6haGSfUhiUhW3QvFl_XkRUk9G2p0bD6TiYSGk1knrsQZA/s500/1000110949.png',
    200: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg8KqGRWwe39uYiW2dU7QjDAzUZSukfHouWqhm3Mx51OfnqxDBLaKNkTQSCFszf83gQbraX2kj-ZIL_9-RBjbZqc4pKo7WG1lG2J3_N6N5PQRMz_S-bzuOXkZ4axdkCSGaD9Kkg03GNF_u09t_BPQ6qw9nFP9TuXf3ZbI0O0DWGtdlhk2l5ax16Jfmf4pg/s500/1000110950.png',
    300: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhQgF5dRmar1cE0OrI2Mx1f6M-wSJ4cxaNl1CH_noVEc73YfV2MOx7OV82_4XkMN_pVwg8ZxWLIw4SBbyTuStsMhzXI5FI6ECuxnqS81KPtHfuocw8uzu4HORp-gNsKr7ojDA_0ohb8L8DLkvbDFE7fN10cU5y6WLH2s73-wA8b-wi3sk6KgAhrzwvtw8M/s500/1000110951.png',
    500: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgCaq9vgV5A2qzn5jrsYizYTDxKWNsi5s_eZg2T2jbECxXlehexeTOFos8Bn_fbH0getosy_oT_Gxa_RSQ_qTrP7BeOkIGVXSKA9VGBvQ5XZAYbsI_RTffWZEoTEYgmlHzDlyy_X107e08i4obo_lm-FIUUjE7-P678JSKVpLl8XpEFIPHW9RWi3XIeTes/s500/1000110953.png',
    1000: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEi1RDsoKnB18cxH38Vfm4f1Tu_kRFikS_FqxPOtmgNv7dMCXp1TiRKJ_nvQi-mFAIucHJ7kBdrxocuY-6F_cych7YEopd2vTW5oh2t4hIQDD0LE1NpACGjdOb8fFPjYZHCx5KHvGFQ4CExm7whq7rzxAEsMYxgKbDD1BJLpDU6vrBJFEpj-pGiLSv-vYKQ/s500/1000110954.png',
    1500: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjwXL8HTU8zXmALujYSQ0rixGAFAovOp2TlZ3KnJPnEuTNlWrd4rvOUn-nPOWpBWSm9w1Q4JE_IMUSxlg97PofQCoL18FWKmnyK3vACKtD0Uo65yP_AMoFbt5GWJRqwzCb-OgZFrWgCwRVFHAtxzjEa4CkrstAL7e8_8yLRJ_DjQK37M-Vnx6SkHGQ6ooI/s500/1000110952.png',
    2000: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiqh8vaO-ivCTqwWIw8mR59sDEzeUUTNg_1DOt8ALB7iGH0dC1MqfMkiuesD4faHF5zsAfQ780dp7pPJTTngZV8YFK2NORtz66RO0a64OnucK9aNo-uU6YkByMTWz5MTFFPcC1pTppM-rU9alZt2Xu2fxhh4nKCgeHDf6KU8keEE0Rbiu5ak1tTRFwspx0/s500/1000110955.png',
    5000: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhGujk_awdnPnKLfiMbpwpQvl8luaLBNCANUGoc3zmoHoGVBxnXBjpDzq-glLgRprPWiwiLp0w9xq9gXu6uSxPrmfk6BF5xfdwUTBWgp5sBNHEJXOJaPLf6vU6gedmzRIzHzQqY91_JN8-A21dmhL74DQgQaCu2msttK47MEZqho67dq7C4QQ9uyKmHhGU/s500/1000110958.png',
    10000: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiA3ZukbTgar31ZarOrEtellt9upPiQsbHJXXLdzQVQGq9mpcwG_OzCyysu2PrLNpzEUXoSBe-mTw6Dz5JQ29cirWhBWtJ-3CvzscEPP8dJCUmMmSBSWbHFcHoVeolt8LuDfbyIxEgCiWyKH2Hceg5AcW3HG5xrl752FHeM_3rwW8K6NJSyyHw5OS0IDZ4/s500/1000110959.png',
    20000: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhEZvrFhR7t85buX4QPBDB46hKWStlRs37-ooOFnZiRppLLRqt6OijCZEYm-25PbOzjIReYtIsNocTGbaiSBfMZ_ZYevfKeDWIwEgd-nZ7f3zUyeaoNSF_oGrT2mToXc5Ex_whGAPopTx8pVTmDjmWOdgBJByAwQ88-z0K7ekFV8hqN1luF9i4In7FDmCU/s500/1000110960.png',
    50000: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg_43jrheYGkaWHL6zhf-5Z1QcMGuoVje5eb3AUP5I6WTIjWqG1yY7oNG_eX3dRzmPuCIQ0UODJsIOL0URi_Z17etZDNBswIJiJpnTYCsx7H10tUyWNEy-ewK_4kvUrffUU1uJGh3XbxSl5jszlZwfpqelQQsr-MkaLz0-j5nZ5fkuAkaHkIHPgxqeq70E/s500/1000110961.png'
  };
  
  UNIVERSAL_UPI_ID = 'kimiapi92@oksbi';
  predefinedAmounts = [50, 100, 200, 300, 500, 1000, 1500, 2000, 5000, 10000, 20000, 50000];
  customAmountQrFallback = 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjfsfEFOY0tOTtp-eJFUUjZ2cDYyFDna-91Gu421llz_3esGgM4q3PT9jJqx8QLlA6pl2GIGbsrZE-o03UKqkHR9j3AlbodUit6G2aVR97kZ-djMUS9XA3N4HgstLmh3pdHqtnT3M_ApmjG6sG6FY28XPRwdzExjBX_ZcgyClooGwHGM-546YVPBXFZjSo/s500/1000110947.png';
}

// Array holding app links for openApp function
// Now populated from Firebase

let currentAmount = 200; // Start with 200 as default
let currentQrUrl = ''; // To store current QR URL for download
let currentDeposits = []; // To store user's deposit history

// Function to generate cryptographically secure random digits
function generateSecureRandomDigits(length) {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  let result = '';
  for (let i = 0; i < length; i++) {
    result += array[i] % 10; // Convert to digit 0-9
  }
  return result;
}

// Function to generate Transaction ID (18 characters: DOR + 12 random digits + day of month)
function generateTransactionId() {
  // Generate 12 cryptographically secure random digits
  const randomDigits = generateSecureRandomDigits(12);
  
  // Get current day of month (01-31)
  const now = new Date();
  const dayOfMonth = now.getDate().toString().padStart(2, '0');
  
  // Combine to form 18-character Transaction ID
  return `DOR${randomDigits}${dayOfMonth}`;
}

// Check if user is signed in
function checkAuth() {
  return new Promise((resolve, reject) => {
    auth.onAuthStateChanged(user => {
      if (user) {
        resolve(user);
      } else {
        reject(new Error('User not authenticated'));
        window.location.href = 'index.html';
      }
    });
  });
}

// Function to calculate bonus amount (₹2.5 for every ₹50)
function calculateBonus(amount) {
  // Calculate bonus: every ₹50 gets ₹2.5 bonus
  const bonus = (amount / 50) * 2.5;
  return Math.round(bonus * 100) / 100; // Round to 2 decimal places
}

// Function to select amount from buttons
function selectAmount(amount) {
  playSound('click');
  
  // Remove selected class from all buttons
  const buttons = document.querySelectorAll('.amountoptions');
  buttons.forEach(btn => btn.classList.remove('selected'));
  
  // Add selected class to clicked button
  event.target.classList.add('selected');
  
  // Update amount input
  document.getElementById('amountbox').value = amount;
  
  // Update amount display and details
  updateAmountDetails(amount);
  
  // Clear any error messages
  document.getElementById('amountError').style.display = 'none';
}

// Function to validate custom amount input
function validateCustomAmount() {
  const amountInput = document.getElementById('amountbox');
  const amountError = document.getElementById('amountError');
  const amount = parseInt(amountInput.value);
  
  // Remove selected class from all buttons
  const buttons = document.querySelectorAll('.amountoptions');
  buttons.forEach(btn => btn.classList.remove('selected'));
  
  if (isNaN(amount)) {
    amountError.textContent = 'Please enter a valid amount';
    amountError.style.display = 'block';
    resetAmountDetails();
    return false;
  }
  
  if (amount < 50 || amount > 50000) {
    amountError.textContent = 'Amount must be between ₹50 and ₹50000';
    amountError.style.display = 'block';
    resetAmountDetails();
    return false;
  }
  
  if (amount % 50 !== 0) {
    amountError.textContent = 'Amount must be in multiples of ₹50';
    amountError.style.display = 'block';
    resetAmountDetails();
    return false;
  }
  
  // Clear error if validation passes
  amountError.style.display = 'none';
  
  // Update amount display and details
  updateAmountDetails(amount);
  
  return true;
}

// Function to update amount details display
function updateAmountDetails(amount) {
  currentAmount = amount;
  
  // Update amount display
  document.getElementById('selectedAmountDisplay').textContent = `Selected Amount: ${amount}`;
  
  // Update amount cards
  document.getElementById('depositamount').textContent = `${amount.toFixed(2)}`;
  
  // Calculate and update bonus
  const bonusAmount = calculateBonus(amount);
  document.getElementById('bonusamount').textContent = `${bonusAmount.toFixed(2)}`;
}

// Function to reset amount details
function resetAmountDetails() {
  currentAmount = 0;
  document.getElementById('selectedAmountDisplay').textContent = 'Selected Amount: 0';
  document.getElementById('depositamount').textContent = '0.00';
  document.getElementById('bonusamount').textContent = '0.00';
}

// Function to open deposit modal
function openDepositModal() {
  playSound('click');
  
  // Check if amount is selected/valid
  if (currentAmount === 0 || currentAmount < 50 || currentAmount > 50000) {
    showMessage('Please select or enter a valid amount between ₹50 and ₹50000');
    return;
  }
  
  // Validate amount is multiple of 50
  if (currentAmount % 50 !== 0) {
    showMessage('Amount must be in multiples of ₹50 (e.g., 50, 100, 150, etc.)');
    return;
  }
  
  checkAuth().then(user => {
    // Update modal title
    document.getElementById('appTitle').textContent = `Payable Amount: ₹${currentAmount}`;
    
    // Set QR code based on amount from Firebase config
    if (predefinedAmounts.includes(currentAmount) && amountQrCodes[currentAmount]) {
      // Use predefined QR code from Firebase for specific amounts
      currentQrUrl = amountQrCodes[currentAmount];
    } else {
      // Use fallback QR code from Firebase for custom amounts
      currentQrUrl = customAmountQrFallback;
    }
    
    // Set QR code image
    document.getElementById('paymentQr').src = currentQrUrl;
    
    // Show modal
    document.getElementById('appModal').style.display = 'block';
    
  }).catch(error => {
    showMessage('Please login to make a deposit');
    console.error(error);
  });
}

// Function to close the modal
function closeModal() {
  playSound('modalClose');
  document.getElementById('appModal').style.display = 'none';
  document.getElementById('reviewBox').value = '';
}

// Function to display messages in the custom modal
function showMessage(message, showUtrList = false) {
  if (message.toLowerCase().includes('success') || message.includes('credited') || message.includes('approved')) {
    playSound('success');
  } else if (message.toLowerCase().includes('please') || message.toLowerCase().includes('error') || message.toLowerCase().includes('failed') || message.toLowerCase().includes('already')) {
    playSound('alert');
  } else {
    playSound('click');
  }
  
  document.getElementById('messageText').innerText = message;
  document.getElementById('messageTitle').innerText = showUtrList ? 'UTR record' : 'alert';
  document.getElementById('utrList').style.display = showUtrList ? 'block' : 'none';
  document.getElementById('messageModal').style.display = 'block';
}

// Function to close the message modal
function closeMessageModal() {
  playSound('modalClose');
  document.getElementById('messageModal').style.display = 'none';
  document.getElementById('utrList').style.display = 'none';
}

// Close modals when clicking outside the content box
window.onclick = function (event) {
  const modal = document.getElementById('appModal');
  const messageModal = document.getElementById('messageModal');
  const qrModal = document.getElementById('qrModal');
  const fullscreenQrModal = document.getElementById('fullscreenQrModal');
  const depositHistoryModal = document.getElementById('depositHistoryModal');
  
  if (event.target === modal) {
    closeModal();
  } else if (event.target === messageModal) {
    closeMessageModal();
  } else if (event.target === qrModal) {
    closeQrModal();
  } else if (event.target === fullscreenQrModal) {
    closeFullscreenQr();
  } else if (event.target === depositHistoryModal) {
    closeDepositHistory();
  }
};

// Function to copy text to clipboard
function copyText(text) {
  playSound('copy');
  navigator.clipboard.writeText(text).then(() => {
    const copyBtn = event.target;
    copyBtn.classList.add('copied');
    setTimeout(() => {
      copyBtn.classList.remove('copied');
    }, 2000);
    showMessage('UPI ID copied to clipboard!');
  });
}

// Function to check if UTR already exists in database
function checkUtrExists(utr) {
  return new Promise((resolve, reject) => {
    database.ref('depositRequests').orderByChild('utr').equalTo(utr).once('value')
      .then((snapshot) => {
        // If snapshot has any child, UTR already exists
        resolve(snapshot.exists());
      })
      .catch((error) => {
        console.error('Error checking UTR:', error);
        reject(error);
      });
  });
}

// Function to sync deposit request with Firebase
function syncWithFirebase(utr, uid, amount) {
  return new Promise((resolve, reject) => {
    // Generate Transaction ID
    const transactionId = generateTransactionId();
    
    // Calculate bonus for every deposit (new logic)
    const bonusAmount = calculateBonus(amount);
    
    const depositRef = database.ref('depositRequests').push();
    const depositData = {
      uid: uid,
      utr: utr,
      amount: amount,
      bonusAmount: bonusAmount,
      timestamp: firebase.database.ServerValue.TIMESTAMP,
      status: 'pending',
      processed: false, // Add processed flag to prevent double crediting
      transactionId: transactionId // Add the generated transaction ID
    };
    
    depositRef.set(depositData)
      .then(() => {
        playSound('success');
        showMessage('Deposit request submitted successfully! Funds will be credited to your wallet very soon.');
        resolve();
      })
      .catch(error => {
        console.error('Firebase sync failed:', error);
        reject(error);
      });
  });
}

// Function to view deposit history with status
function viewDepositHistory() {
  playSound('click');
  checkAuth().then(user => {
    // Show loading message
    showMessage('Loading deposit history...');
    
    // Get deposit history from Firebase
    database.ref('depositRequests').orderByChild('uid').equalTo(user.uid).once('value')
      .then((snapshot) => {
        currentDeposits = [];
        snapshot.forEach((childSnapshot) => {
          const deposit = childSnapshot.val();
          currentDeposits.push({
            id: deposit.transactionId || childSnapshot.key, // Use transactionId if available
            amount: deposit.amount,
            utr: deposit.utr,
            status: deposit.status || 'pending',
            bonusAmount: deposit.bonusAmount || 0,
            timestamp: deposit.timestamp // Keep as numeric timestamp for sorting
          });
        });
        
        if (currentDeposits.length === 0) {
          showMessage('No deposit history found');
          return;
        }
        
        // Sort by timestamp NUMERICALLY (newest first, oldest last)
        currentDeposits.sort((a, b) => {
          const timeA = a.timestamp || 0;
          const timeB = b.timestamp || 0;
          return timeB - timeA; // Descending order: newest first
        });
        
        // Display in deposit history modal
        displayDepositsAsCards();
        document.getElementById('messageModal').style.display = 'none';
        document.getElementById('depositHistoryModal').style.display = 'block';
      })
      .catch((error) => {
        console.error('Error getting deposit history:', error);
        showMessage('Failed to load deposit history. Please try again later.');
      });
  }).catch(error => {
    showMessage('Please login to view deposit history');
  });
}

// Function to display deposits as cards
function displayDepositsAsCards() {
  const cardsContainer = document.getElementById('depositCardsContainer');
  cardsContainer.innerHTML = '';
  
  // Show ALL deposits without filtering
  if (currentDeposits.length === 0) {
    cardsContainer.innerHTML = `
      <div class="empty-deposit">
        <i class="fas fa-inbox"></i>
        <div>No deposits found</div>
      </div>
    `;
  } else {
    currentDeposits.forEach(deposit => {
      let statusClass = '';
      let statusText = '';
      switch(deposit.status) {
        case 'pending':
          statusClass = 'status-pending';
          statusText = 'Pending';
          break;
        case 'processing':
          statusClass = 'status-processing';
          statusText = 'Processing';
          break;
        case 'approved':
        case 'success':
          statusClass = 'status-success';
          statusText = 'Success';
          break;
        case 'failed':
          statusClass = 'status-failed';
          statusText = 'Failed';
          break;
        default:
          statusClass = 'status-pending';
          statusText = 'Pending';
      }
      
      // Format timestamp for display
      const formattedTime = deposit.timestamp 
        ? new Date(deposit.timestamp).toLocaleString('en-IN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true
          })
        : 'N/A';
      
      const card = document.createElement('div');
      card.className = 'deposit-card';
      card.innerHTML = `
        <div class="card-row">
          <div class="amount-section">₹${deposit.amount}</div>
          <div class="status-section ${statusClass}">${statusText}</div>
        </div>
        <div class="card-row">
          <div class="code-section">
            ${deposit.utr}
            <button class="copy-btn-small" onclick="playSound('copy'); navigator.clipboard.writeText('${deposit.utr}')">
              <i class="fas fa-copy"></i>
            </button>
          </div>
          <div class="code-section">
            ${deposit.id.length > 18 ? deposit.id.substring(0, 18) : deposit.id}
            <button class="copy-btn-small" onclick="playSound('copy'); navigator.clipboard.writeText('${deposit.id}')">
              <i class="fas fa-copy"></i>
            </button>
          </div>
        </div>
        <div class="card-row bottom-section">
          <div class="datetime">${formattedTime}</div>
          <button class="support-btn" onclick="playSound('click'); contactSupport('${deposit.id}')">
            <i class="fas fa-headset"></i> Support
          </button>
        </div>
      `;
      
      cardsContainer.appendChild(card);
    });
  }
}

// Function to close deposit history modal
function closeDepositHistory() {
  playSound('modalClose');
  document.getElementById('depositHistoryModal').style.display = 'none';
}

// Function to contact support
function contactSupport(transactionId) {
  playSound('click');
  window.location.href = `feedback.html`;
}

// Function to save and submit UTR review in Firebase
function submitReview() {
  playSound('click');
  checkAuth().then(user => {
    const reviewText = document.getElementById('reviewBox').value.trim();
    
    if (reviewText === '') {
      showMessage('Please enter the UTR code before submitting!');
      return;
    }
    
    // Validate that it's exactly 12 digits
    if (!/^\d{12}$/.test(reviewText)) {
      showMessage('Please enter a valid UTR code!');
      return;
    }

    // Check if UTR already exists in database
    checkUtrExists(reviewText)
      .then(utrExists => {
        if (utrExists) {
          // UTR already exists, show error message
          showMessage('This UTR code has already been submitted earlier. Duplicate submissions are not allowed.');
          return;
        }

        // UTR doesn't exist, proceed with submission
        // Sync with Firebase
        syncWithFirebase(reviewText, user.uid, currentAmount)
          .then(() => {
            document.getElementById('reviewBox').value = '';
            closeModal();
            resetAmountDetails();
            
            // Reset amount selection
            const buttons = document.querySelectorAll('.amountoptions');
            buttons.forEach(btn => btn.classList.remove('selected'));
            document.getElementById('amountbox').value = '';
          })
          .catch(error => {
            showMessage('Failed to submit UTR. Please try again later.');
            console.error('Error submitting UTR:', error);
          });
      })
      .catch(error => {
        console.error('Error checking UTR:', error);
        showMessage('Failed to verify UTR. Please try again later.');
      });
  }).catch(error => {
    showMessage('Please login to submit UTR');
  });
}

// Listen for deposit status updates
function setupDepositStatusListener() {
  checkAuth().then(user => {
    database.ref('depositRequests').orderByChild('uid').equalTo(user.uid).on('child_changed', (snapshot) => {
      const deposit = snapshot.val();
      const depositId = snapshot.key;
      
      // Only process if status is approved/success AND not already processed
      if ((deposit.status === 'approved' || deposit.status === 'success') && !deposit.processed) {
        // Show notification if user is on the page
        showMessage(`Deposit of ₹${deposit.amount} has been approved and has been credited to your wallet successfully!`);
      }
    });
  }).catch(error => {
    console.error('Error setting up deposit listener:', error);
  });
}

// Initialize the deposit status listener when page loads
window.addEventListener('load', setupDepositStatusListener);

// Initialize amount validation on page load
document.addEventListener('DOMContentLoaded', function() {
  // Load Firebase configuration first
  loadFirebaseConfig().then(() => {
    // Set up input validation
    const amountInput = document.getElementById('amountbox');
    amountInput.addEventListener('blur', validateCustomAmount);
    
    // Set up enter key to trigger deposit
    amountInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        validateCustomAmount();
      }
    });
    
    // Set default amount to 200
    amountInput.value = 200;
    updateAmountDetails(200);
    
    // Initialize audio system for sound effects only
    setTimeout(initializeAudioSystem, 1000);
  });
});