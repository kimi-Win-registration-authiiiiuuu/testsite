  // ====================== SOUND EFFECTS ====================== //
    // SoundPool implementation for low latency audio playback
    class SoundPool {
        constructor(maxSize = 10) {
            this.pool = [];
            this.maxSize = maxSize;
            this.sounds = {};
            this.init();
        }

        async init() {
            // Placeholder URLs - Update these with actual sound file URLs
            this.soundUrls = {
                click: 'https://audio.jukehost.co.uk/SOrgXYyuSDba9zvEdeTW8RrOGMrYd9y0',
                modalOpen: 'https://audio.jukehost.co.uk/zad5xxM4q02PUSVOETBG3RJpEtvXSH3J',
                modalClose: 'https://audio.jukehost.co.uk/Whky4jETI3TKg8sshzRAoE7znGQoqWV0',
                alert: 'https://audio.jukehost.co.uk/Y5rExcLxu34GqVwjFykiJAU5SploYaGX',
                profileTab: 'https://audio.jukehost.co.uk/PYHf3UV3PYLswk1z10xJmvv08zkZ2yrO',
                sectionOpen: 'https://audio.jukehost.co.uk/93zIHUwOUTFF1mpNMJlB1c647rqFsgEg',
                sectionClose: 'https://audio.jukehost.co.uk/hKORFoyigdJil5uXgqXC8DoOKK9u1KdA'
            };

            // Pre-load all sounds
            await this.preloadSounds();
        }

        async preloadSounds() {
            for (const [key, url] of Object.entries(this.soundUrls)) {
                try {
                    const response = await fetch(url);
                    if (!response.ok) {
                        console.warn(`Failed to load sound: ${key}, using fallback`);
                        continue;
                    }
                    
                    // Create audio context for each sound
                    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
                    const audioBuffer = await audioContext.decodeAudioData(await response.arrayBuffer());
                    
                    this.sounds[key] = {
                        audioContext,
                        audioBuffer,
                        url
                    };
                    
                    console.log(`Preloaded sound: ${key}`);
                } catch (error) {
                    console.error(`Error loading sound ${key}:`, error);
                    // Create a silent fallback audio buffer
                    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
                    const buffer = audioContext.createBuffer(1, audioContext.sampleRate * 0.1, audioContext.sampleRate);
                    this.sounds[key] = {
                        audioContext,
                        audioBuffer: buffer,
                        url: null
                    };
                }
            }
        }

        play(soundName, volume = 0.5) {
            if (!this.sounds[soundName]) {
                console.warn(`Sound not found: ${soundName}`);
                return;
            }

            // Get or create audio context
            let audioContext = this.sounds[soundName].audioContext;
            if (audioContext.state === 'suspended') {
                audioContext.resume();
            }

            // Create source
            const source = audioContext.createBufferSource();
            source.buffer = this.sounds[soundName].audioBuffer;

            // Create gain node for volume control
            const gainNode = audioContext.createGain();
            gainNode.gain.value = volume;

            // Connect nodes
            source.connect(gainNode);
            gainNode.connect(audioContext.destination);

            // Play sound
            source.start(0);

            // Cleanup after playback
            source.onended = () => {
                source.disconnect();
                gainNode.disconnect();
            };

            return source;
        }
    }

    // Initialize SoundPool
    const soundPool = new SoundPool();

    // Sound effect functions
    function playSound(soundName, volume = 0.3) {
        // Play sound if audio context is ready
        if (soundPool.sounds[soundName]) {
            try {
                soundPool.play(soundName, volume);
            } catch (error) {
                console.warn(`Failed to play sound ${soundName}:`, error);
            }
        }
    }

    // ====================== FIREBASE CONFIGURATION ====================== //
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
    firebase.initializeApp(firebaseConfig);
    const auth = firebase.auth();
    const database = firebase.database();

    // Profile pictures (same as invest page)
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

    // User data
    let userData = {
      uid: null,
      email: null,
      profileData: null,
      referralCode: null,
      totalBalance: 0,
      referralEarnings: 0,
      totalReferrals: 0,
      referredVia: null,
      createdAt: null,
      Referrals: {},
      hasUsedReferral: false
    };

    // ====================== AUTHENTICATION CHECK ====================== //
    function checkAuthState() {
      auth.onAuthStateChanged((user) => {
        if (user) {
          // User is signed in
          userData.uid = user.uid;
          userData.email = user.email || "Guest User";
          
          // Load user data from database
          loadUserData();
        } else {
          // User is signed out, redirect to auth page
          window.location.href = 'index.html';
        }
      });
    }

    // ====================== USER DATA FUNCTIONS ====================== //
    function loadUserData() {
      if (!userData.uid) return;
      
      database.ref('appusers/' + userData.uid).on('value', (snapshot) => {
        const data = snapshot.val();
        
        if (data) {
          // Update user data - CORRECTED DATA FETCHING
          userData.referralCode = data.referralCode || "Not generated";
          userData.totalBalance = parseFloat(data.totalBalance) || 0;
          userData.referralEarnings = parseFloat(data.referralEarnings) || 0;
          userData.totalReferrals = data.totalReferrals || 0;
          userData.referredVia = data.referredVia || null;
          userData.createdAt = data.createdAt || null;
          userData.Referrals = data.Referrals || {};
          userData.hasUsedReferral = data.hasUsedReferral || false;
          
          // Load profile data
          if (data.profile) {
            userData.profileData = data.profile;
          } else {
            // Check localStorage for legacy data
            const savedProfile = localStorage.getItem(`profile_${userData.uid}`);
            if (savedProfile) {
              userData.profileData = JSON.parse(savedProfile);
            } else {
              // Initialize default profile data
              userData.profileData = {
                name: '',
                profilePic: PROFILE_PICTURES[0],
                selectedPicIndex: 0
              };
            }
          }
          
          // Update UI
          updateUI();
        } else {
          // If no data exists, initialize user data
          initializeUserData();
        }
      }, (error) => {
        console.error("Error loading user data:", error);
        showToast("Error loading profile data", "error");
        playSound('alert');
      });
    }

    function initializeUserData() {
      // Generate referral code if not exists
      if (!userData.referralCode) {
        userData.referralCode = generateReferralCode();
      }
      
      // Set creation date
      userData.createdAt = Date.now();
      
      // Initialize profile data
      userData.profileData = {
        name: '',
        profilePic: PROFILE_PICTURES[0],
        selectedPicIndex: 0
      };
      
      // Save initial user data to Firebase
      const userRef = database.ref('appusers/' + userData.uid);
      userRef.set({
        email: userData.email,
        referralCode: userData.referralCode,
        totalBalance: 0,
        referralEarnings: 0,
        totalReferrals: 0,
        hasUsedReferral: false,
        createdAt: userData.createdAt,
        createdAtHuman: new Date().toISOString(),
        profile: userData.profileData
      }).then(() => {
        // Also save to referralCodes for quick lookup
        database.ref('referralCodes/' + userData.referralCode).set(userData.uid);
        updateUI();
      }).catch(error => {
        console.error("Error initializing user data:", error);
        playSound('alert');
      });
    }

    function generateReferralCode() {
      // Generate a 10-character alphanumeric code
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let code = '';
      for (let i = 0; i < 10; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      return code;
    }

    function updateUI() {
      // Debug log to confirm UI update
      console.log("Updating UI with:", {
        totalBalance: userData.totalBalance,
        referralEarnings: userData.referralEarnings,
        totalReferrals: userData.totalReferrals,
        profileData: userData.profileData
      });
      
      // Update balances - CORRECTED TO USE CORRECT FIELDS
      document.getElementById('totalBalance').textContent = `₹${userData.totalBalance.toFixed(2)}`;
      document.getElementById('referralEarnings').textContent = `₹${userData.referralEarnings.toFixed(2)}`;
      
      // Update profile avatar
      updateProfileAvatar();
      
      // Update greeting with user's name or email
      const userName = userData.profileData?.name || userData.email.split('@')[0];
      document.getElementById('userGreeting').textContent = `${userName}`;
      
      // Update other display fields
      document.getElementById('userEmailDisplay').textContent = userData.email;
      document.getElementById('infoEmail').textContent = userData.email;
      
      // Update referral info
      document.getElementById('referralCode').textContent = userData.referralCode || "Not generated";
      document.getElementById('referredBy').textContent = userData.referredVia || "Not referred";
      
      // Count total referrals from Referrals object if totalReferrals is not available
      let referralCount = userData.totalReferrals;
      if (!referralCount && userData.Referrals) {
        referralCount = Object.keys(userData.Referrals).length;
      }
      document.getElementById('totalReferrals').textContent = referralCount || 0;
      
      // Update account status
      const accountStatus = auth.currentUser.emailVerified ? "Verified ✔️" : "active";
      document.getElementById('accountStatus').textContent = accountStatus;
      
      // Update member since date
      if (userData.createdAt) {
        const date = new Date(userData.createdAt);
        document.getElementById('memberSince').textContent = formatDate(userData.createdAt);
      } else {
        document.getElementById('memberSince').textContent = "Just now";
      }
    }

    function updateProfileAvatar() {
      const profileAvatar = document.getElementById('profileAvatar');
      if (profileAvatar && userData.profileData?.profilePic) {
        profileAvatar.style.backgroundImage = `url('${userData.profileData.profilePic}')`;
        profileAvatar.style.backgroundSize = '100% 100%';
      }
    }

    function formatDate(timestamp) {
      if (!timestamp) return "N/A";
      const date = new Date(timestamp);
      return date.toLocaleDateString('en-US', {
        year: 'numeric', 
        month: 'short', 
        day: 'numeric'
      });
    }

    // ====================== PROFILE MODAL FUNCTIONS ====================== //
    function showProfileModal() {
      if (!userData.uid) return;
      
      // Play modal open sound
      playSound('modalOpen', 0.4);
      
      // Populate profile form
      document.getElementById('profileName').value = userData.profileData?.name || '';
      
      if (userData.profileData?.profilePic) {
        document.getElementById('currentProfilePic').src = userData.profileData.profilePic;
      } else {
        document.getElementById('currentProfilePic').src = PROFILE_PICTURES[0];
      }
      
      // Populate profile picture grid
      const profilePicGrid = document.getElementById('profilePicGrid');
      profilePicGrid.innerHTML = '';
      
      PROFILE_PICTURES.forEach((picUrl, index) => {
        const img = document.createElement('img');
        img.src = picUrl;
        img.alt = `Profile Pic ${index + 1}`;
        img.className = 'profile-pic-option';
        
        // Check if this is the selected picture
        if (userData.profileData?.profilePic === picUrl || 
            (!userData.profileData?.profilePic && index === 0)) {
          img.classList.add('selected');
        }
        
        img.onclick = () => {
          playSound('click');
          selectProfilePicture(picUrl, index);
        };
        profilePicGrid.appendChild(img);
      });
      
      // Show modal
      document.getElementById('profileModalOverlay').style.display = 'flex';
    }

    function closeProfileModal() {
      playSound('modalClose', 0.4);
      document.getElementById('profileModalOverlay').style.display = 'none';
    }

    function selectProfilePicture(picUrl, index) {
      // Play click sound
      playSound('click');
      
      // Remove selected class from all pictures
      document.querySelectorAll('.profile-pic-option').forEach(img => {
        img.classList.remove('selected');
      });
      
      // Add selected class to clicked picture
      event.target.classList.add('selected');
      
      // Update current profile picture preview
      document.getElementById('currentProfilePic').src = picUrl;
      
      // Update profile data
      if (!userData.profileData) {
        userData.profileData = {
          name: userData.profileData?.name || '',
          profilePic: picUrl,
          selectedPicIndex: index
        };
      } else {
        userData.profileData.profilePic = picUrl;
        userData.profileData.selectedPicIndex = index;
      }
    }

    function openLocalGallery() {
      playSound('click');
      document.getElementById('localGalleryInput').click();
    }

    function handleGalleryImage(event) {
      playSound('click');
      const file = event.target.files[0];
      if (!file) return;
      
      if (!file.type.startsWith('image/')) {
        showToast("Please select an image file", "error");
        playSound('alert');
        return;
      }
      
      // Check file size (limit to 2MB)
      if (file.size > 2 * 1024 * 1024) {
        showToast("Image size should be less than 2MB", "error");
        playSound('alert');
        return;
      }
      
      const reader = new FileReader();
      
      reader.onload = function(e) {
        // Update profile picture with local image
        const localImageUrl = e.target.result;
        document.getElementById('currentProfilePic').src = localImageUrl;
        
        // Update profile data
        if (!userData.profileData) {
          userData.profileData = {
            name: userData.profileData?.name || '',
            profilePic: localImageUrl,
            selectedPicIndex: -1 // -1 indicates local image
          };
        } else {
          userData.profileData.profilePic = localImageUrl;
          userData.profileData.selectedPicIndex = -1;
        }
        
        // Remove selected class from all grid pictures
        document.querySelectorAll('.profile-pic-option').forEach(img => {
          img.classList.remove('selected');
        });
        
        showToast("Local image selected. Click Save Changes to apply.", "success");
      };
      
      reader.readAsDataURL(file);
    }

    function saveProfile() {
      playSound('click');
      
      if (!userData.uid) return;
      
      // Get form values
      const name = document.getElementById('profileName').value.trim();
      
      // Basic validation
      if (!name) {
        showToast("Please enter your name", "error");
        playSound('alert');
        return;
      }
      
      if (name.length < 2) {
        showToast("Name must be at least 2 characters long", "error");
        playSound('alert');
        return;
      }
      
      // Update profile data
      if (!userData.profileData) {
        userData.profileData = {
          name: name,
          profilePic: PROFILE_PICTURES[0],
          selectedPicIndex: 0
        };
      } else {
        userData.profileData.name = name;
        // Ensure profilePic exists
        if (!userData.profileData.profilePic) {
          userData.profileData.profilePic = PROFILE_PICTURES[0];
        }
      }
      
      // Save to Firebase RTDB
      database.ref(`appusers/${userData.uid}/profile`).set(userData.profileData)
        .then(() => {
          // Update UI
          updateProfileAvatar();
          
          // Update greeting with new name
          document.getElementById('userGreeting').textContent = `${name}`;
          
          // Close modal
          closeProfileModal();
          
          showToast("Profile updated successfully!", "success");
        })
        .catch(error => {
          showToast("Failed to save profile. Please try again.", "error");
          playSound('alert');
          console.error('Error saving profile:', error);
        });
    }

    // ====================== UTILITY FUNCTIONS ====================== //
    function toggleSection(sectionId) {
      const content = document.getElementById(sectionId + 'Content');
      const icon = document.getElementById(sectionId + 'Icon');
      
      // Toggle expanded state and play appropriate sound
      if (content.classList.contains('expanded')) {
        // Close section
        content.classList.remove('expanded');
        icon.classList.remove('expanded');
        playSound('sectionClose', 0.3);
      } else {
        // Open section
        content.classList.add('expanded');
        icon.classList.add('expanded');
        playSound('sectionOpen', 0.3);
      }
    }

    function copyToClipboard(elementId) {
      playSound('click');
      
      const element = document.getElementById(elementId);
      const text = element.textContent;
      
      if (text === "loading..." || text === "Not generated") {
        showToast("Nothing to copy", "warning");
        playSound('alert');
        return;
      }
      
      navigator.clipboard.writeText(text)
        .then(() => showToast("Copied to clipboard!", "success"))
        .catch(() => {
          showToast("Failed to copy", "error");
          playSound('alert');
        });
    }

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
        playSound('alert', 0.4);
      } else if (type === 'warning') {
        toastIcon.className = 'fas fa-exclamation-triangle';
        playSound('alert', 0.3);
      } else {
        playSound('click');
      }
      
      toast.classList.add('show');
      
      setTimeout(() => {
        toast.classList.remove('show');
      }, 3000);
    }

    function logout() {
      playSound('click');
      
      auth.signOut()
        .then(() => {
          // Clear local storage if needed
          localStorage.removeItem('uid');
          localStorage.removeItem('email');
          localStorage.removeItem('login_method');
          
          // Redirect to auth page
          window.location.href = 'index.html';
        })
        .catch(error => {
          showToast("Error signing out: " + error.message, "error");
          playSound('alert');
        });
    }

    // ====================== EVENT LISTENERS ====================== //
    document.addEventListener('DOMContentLoaded', function() {
      // Add click sounds to interactive elements
      const clickableElements = [
        'button:not([onclick*="copyToClipboard"]):not([onclick*="logout"]):not([onclick*="showProfileModal"]):not([onclick*="closeProfileModal"]):not([onclick*="saveProfile"]):not([onclick*="openLocalGallery"]):not([onclick*="showTab"])',
        'input[type="submit"]',
        '.btn:not(.profile-tab)',
        '.profile-pic-option',
        '.close-modal'
      ].join(',');
      
      // Delegate click events for dynamic elements
      document.addEventListener('click', function(e) {
        // Check if element matches clickable selectors
        if (e.target.matches(clickableElements) || 
            e.target.closest(clickableElements) ||
            e.target.onclick) {
          // Check if it's not a section toggle (they have their own sounds)
          if (!e.target.closest('[onclick*="toggleSection"]') && 
              !e.target.closest('[onclick*="showTab"]') &&
              !e.target.matches('[onclick*="toggleSection"]') &&
              !e.target.matches('[onclick*="showTab"]')) {
            playSound('click', 0.2);
          }
        }
      });
      
      // Close modal when clicking outside
      document.getElementById('profileModalOverlay').addEventListener('click', function(e) {
        if (e.target === this) {
          closeProfileModal();
        }
      });

      // Initialize toggle sections to be closed by default
      const sectionContents = document.querySelectorAll('.section-content');
      sectionContents.forEach(content => {
        content.classList.remove('expanded');
      });
      
      const sectionIcons = document.querySelectorAll('.section-toggle i');
      sectionIcons.forEach(icon => {
        icon.classList.remove('expanded');
      });
      
      // Initialize the page
      checkAuthState();
    });