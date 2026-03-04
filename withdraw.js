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

  // Initialize Firebase
  firebase.initializeApp(firebaseConfig);
  const auth = firebase.auth();
  const database = firebase.database();

  // Track current action for confirmation modal
  let currentAction = null;
  let currentTab = 'pending'; // Track current tab
  let currentMethod = 'imps'; // Track current withdrawal method (imps or upi)

  // Generate cryptographically secure random 12-digit number
  function generateSecureRandom12Digits() {
    // Create array for 12 digits
    const digits = new Uint8Array(12);
    
    // Generate cryptographically secure random values
    window.crypto.getRandomValues(digits);
    
    // Convert each byte to a digit 0-9
    let result = '';
    for (let i = 0; i < 12; i++) {
      result += (digits[i] % 10).toString();
    }
    
    return result;
  }

  // Generate order ID in format: WOR + 12 random digits + 2-digit date
  function generateOrderId() {
    const prefix = 'WOR';
    const randomDigits = generateSecureRandom12Digits();
    
    // Get current date in Indian timezone
    const now = new Date();
    const indianDate = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const dayOfMonth = indianDate.getDate();
    
    // Format day as 2 digits (01-31)
    const dayString = dayOfMonth.toString().padStart(2, '0');
    
    // Combine to create 18-character order ID
    const orderId = prefix + randomDigits + dayString;
    
    return orderId;
  }

  // Check authentication status
  function checkAuth() {
    const uid = localStorage.getItem('uid');
    if (!uid) {
      if (confirm('You need to sign in to access this page. Would you like to go to the login page?')) {
        window.location.href = 'index.html';
      }
      return false;
    }
    return true;
  }

  // Switch between IMPS and UPI methods
  function switchMethod(method) {
    currentMethod = method;
    
    // Update method tabs
    document.querySelectorAll('.method-tab').forEach(tab => {
      tab.classList.remove('active');
    });
    document.querySelectorAll(`.method-tab[data-method="${method}"]`).forEach(tab => {
      tab.classList.add('active');
    });
    
    // Show/hide appropriate details
    if (method === 'imps') {
      // Show IMPS details, hide UPI details
      document.querySelectorAll('.imps-details').forEach(el => el.style.display = 'flex');
      document.querySelectorAll('.upi-details').forEach(el => el.style.display = 'none');
    } else {
      // Show UPI details, hide IMPS details
      document.querySelectorAll('.imps-details').forEach(el => el.style.display = 'none');
      document.querySelectorAll('.upi-details').forEach(el => el.style.display = 'flex');
    }
    
    // Load user data to refresh display
    loadUserData();
  }

  // Switch between IMPS and UPI methods in update modal
  function switchUpdateMethod(method) {
    // Update method tabs in update modal
    document.querySelectorAll('#updateMethodTabs .method-tab').forEach(tab => {
      tab.classList.remove('active');
    });
    document.querySelector(`#updateMethodTabs .method-tab[data-method="${method}"]`).classList.add('active');
    
    // Show/hide appropriate update forms
    if (method === 'imps') {
      document.getElementById('impsUpdateForm').style.display = 'block';
      document.getElementById('upiUpdateForm').style.display = 'none';
    } else {
      document.getElementById('impsUpdateForm').style.display = 'none';
      document.getElementById('upiUpdateForm').style.display = 'block';
    }
  }

  // Load user data from Firebase and update bank/UPI details display
  function loadUserData() {
    const uid = localStorage.getItem('uid');
    if (!uid) {
      checkAuth();
      return;
    }

    database.ref('appusers/' + uid).once('value').then(snapshot => {
      const userData = snapshot.val();
      if (userData) {
        // Only use totalBalance now
        let totalBalance = userData.totalBalance || 0;

        document.getElementById('totalBalance').textContent = `₹${totalBalance.toFixed(2)}`;
        document.getElementById('updateTotalBalance').textContent = `₹${totalBalance.toFixed(2)}`;
        
        // Load bank details if they exist
        if (userData.BankDetails) {
          const bankDetails = userData.BankDetails;
          
          // Update display section for IMPS
          document.getElementById('displayAccountNumber').textContent = bankDetails.accountNumber || 'Not set';
          document.getElementById('displayIfsc').textContent = bankDetails.ifscCode || 'Not set';
          document.getElementById('displayAccountName').textContent = bankDetails.accountName || 'Not set';
          
          // Update form fields in update modal for IMPS
          document.getElementById('updateAccountNumber').value = bankDetails.accountNumber || '';
          document.getElementById('updateAccountName').value = bankDetails.accountName || '';
          document.getElementById('updateIfsc').value = bankDetails.ifscCode || '';
        } else {
          // Clear display if no bank details
          document.getElementById('displayAccountNumber').textContent = 'Not set';
          document.getElementById('displayIfsc').textContent = 'Not set';
          document.getElementById('displayAccountName').textContent = 'Not set';
        }
        
        // Load UPI details if they exist
        if (userData.UPIDetails) {
          const upiDetails = userData.UPIDetails;
          
          // Update display section for UPI
          document.getElementById('displayUpiId').textContent = upiDetails.upiId || 'Not set';
          document.getElementById('displayUpiName').textContent = upiDetails.upiName || 'Not set';
          
          // Update form fields in update modal for UPI
          document.getElementById('updateUpiId').value = upiDetails.upiId || '';
          document.getElementById('updateUpiName').value = upiDetails.upiName || '';
        } else {
          // Clear display if no UPI details
          document.getElementById('displayUpiId').textContent = 'Not set';
          document.getElementById('displayUpiName').textContent = 'Not set';
        }
      }
    }).catch(error => {
      console.error("Error loading user data:", error);
      toastr.error("Failed to load user data");
    });
  }

  // Show bank/UPI update modal
  function showBankUpdateModal() {
    // Set the current method in update modal to match the main display
    switchUpdateMethod(currentMethod);
    
    document.getElementById('mainContainer').style.display = 'none';
    document.getElementById('bankUpdateModal').style.display = 'block';
    document.getElementById('back-button').style.display = 'none';
    document.getElementById('viewRecordsBtn').style.display = 'none';
    playSound('notificationSound');
  }

  // Hide bank/UPI update modal and return to main section
  function hideBankUpdateModal() {
    document.getElementById('bankUpdateModal').style.display = 'none';
    document.getElementById('mainContainer').style.display = 'flex';
    document.getElementById('back-button').style.display = 'flex';
    document.getElementById('viewRecordsBtn').style.display = 'flex';
    playSound('clickSound');
  }

  // Validate and save bank/UPI details from update modal
  function confirmBankUpdateModal() {
    if (!checkAuth()) return;

    const uid = localStorage.getItem('uid');
    const updateMethod = document.querySelector('#updateMethodTabs .method-tab.active').getAttribute('data-method');
    
    if (updateMethod === 'imps') {
      // Validate and save IMPS details
      const bankDetails = {
        accountNumber: document.getElementById('updateAccountNumber').value.trim(),
        ifscCode: document.getElementById('updateIfsc').value.trim().toUpperCase(),
        accountName: document.getElementById('updateAccountName').value.trim()
      };

      // Validate inputs
      if (!bankDetails.accountNumber || !bankDetails.ifscCode || !bankDetails.accountName) {
        showMessagePopup('Please fill all bank details!');
        playSound('errorSound');
        return;
      }

      if (bankDetails.accountNumber.length < 9 || bankDetails.accountNumber.length > 18) {
        showMessagePopup('Account number must be between 9-18 digits!');
        playSound('errorSound');
        return;
      }

      if (!bankDetails.ifscCode.match(/^[A-Z]{4}0[A-Z0-9]{6}$/)) {
        showMessagePopup('Invalid IFSC code format!');
        playSound('errorSound');
        return;
      }

      // Prepare data for Firebase
      const bankData = {
        accountNumber: bankDetails.accountNumber,
        ifscCode: bankDetails.ifscCode,
        accountName: bankDetails.accountName
      };

      // Save to Firebase
      database.ref('appusers/' + uid + '/BankDetails').set(bankData)
        .then(() => {
          showSuccessPopup('Bank details updated successfully!');
          playSound('successSound');
          // Update display immediately
          loadUserData();
          // Return to main section after 1.5 seconds
          setTimeout(hideBankUpdateModal, 1500);
        })
        .catch(error => {
          console.error("Error updating bank details:", error);
          showMessagePopup('Failed to update bank details. Please try again.');
          playSound('errorSound');
        });
    } else {
      // Validate and save UPI details
      const upiDetails = {
        upiId: document.getElementById('updateUpiId').value.trim(),
        upiName: document.getElementById('updateUpiName').value.trim()
      };

      // Validate inputs
      if (!upiDetails.upiId || !upiDetails.upiName) {
        showMessagePopup('Please fill all UPI details!');
        playSound('errorSound');
        return;
      }

      // Validate UPI ID format
      if (!upiDetails.upiId.match(/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/)) {
        showMessagePopup('Invalid UPI ID format! Please use format: user@upi');
        playSound('errorSound');
        return;
      }

      // Prepare data for Firebase
      const upiData = {
        upiId: upiDetails.upiId,
        upiName: upiDetails.upiName
      };

      // Save to Firebase
      database.ref('appusers/' + uid + '/UPIDetails').set(upiData)
        .then(() => {
          showSuccessPopup('UPI details updated successfully!');
          playSound('successSound');
          // Update display immediately
          loadUserData();
          // Return to main section after 1.5 seconds
          setTimeout(hideBankUpdateModal, 1500);
        })
        .catch(error => {
          console.error("Error updating UPI details:", error);
          showMessagePopup('Failed to update UPI details. Please try again.');
          playSound('errorSound');
        });
    }
  }

  // Validate withdrawal amount
  function isValidWithdrawalAmount(amount) {
    // Check if amount is at least 200
    if (amount < 200) return false;
    
    // Check if amount follows the pattern: 200,300,400,500,600,700,800,900,1000,1100,1200, etc.
    // This means amounts should be in increments of 100 starting from 200
    return amount % 100 === 0 && amount >= 200;
  }

  // Process withdrawal
  function processWithdrawal() {
    if (!checkAuth()) return;

    const uid = localStorage.getItem('uid');
    const amount = parseFloat(document.getElementById('customAmount').value) || 200;
    const tax = amount * 0.03;
    const serviceFee = 10; // Fixed ₹10 for all withdrawals
    const totalAmount = amount + tax + serviceFee;

    // Validate withdrawal amount
    if (!isValidWithdrawalAmount(amount)) {
      showMessagePopup('Invalid withdrawal amount! Please use amounts like 200, 300, 400, etc. (increments of 100 starting from 200)');
      playSound('errorSound');
      return;
    }

    let withdrawalDetails = {};
    
    if (currentMethod === 'imps') {
      // Get bank details from display
      withdrawalDetails = {
        method: 'imps',
        accountNumber: document.getElementById('displayAccountNumber').textContent,
        ifscCode: document.getElementById('displayIfsc').textContent,
        accountName: document.getElementById('displayAccountName').textContent
      };

      // Check if bank details are set
      if (withdrawalDetails.accountNumber === 'Not set' || withdrawalDetails.ifscCode === 'Not set' || withdrawalDetails.accountName === 'Not set') {
        showMessagePopup('Please add your bank details first! Click the edit button to add bank details.');
        playSound('errorSound');
        return;
      }
    } else {
      // Get UPI details from display
      withdrawalDetails = {
        method: 'upi',
        upiId: document.getElementById('displayUpiId').textContent,
        upiName: document.getElementById('displayUpiName').textContent
      };

      // Check if UPI details are set
      if (withdrawalDetails.upiId === 'Not set' || withdrawalDetails.upiName === 'Not set') {
        showMessagePopup('Please add your UPI details first! Click the edit button to add UPI details.');
        playSound('errorSound');
        return;
      }
    }

    // Check balance
    database.ref('appusers/' + uid).once('value').then(snapshot => {
      const userData = snapshot.val();
      const totalBalance = userData.totalBalance || 0;

      if (totalAmount > totalBalance) {
        showMessagePopup(`Insufficient balance! You need ₹${totalAmount.toFixed(2)} but only have ₹${totalBalance.toFixed(2)} available.`);
        playSound('errorSound');
        return;
      }

      // Generate new order ID
      const withdrawalId = generateOrderId();
      const withdrawalData = {
        amount: amount,
        fee: tax,
        serviceFee: serviceFee,
        status: 'pending',
        timestamp: firebase.database.ServerValue.TIMESTAMP,
        method: currentMethod,
        withdrawalDetails: withdrawalDetails
      };

      // Update balance and save withdrawal
      const updates = {};
      const newTotalBalance = Math.max(totalBalance - totalAmount, 0);

      updates['totalBalance'] = newTotalBalance;
      updates['withdrawalHistory/' + withdrawalId] = withdrawalData;

      database.ref('appusers/' + uid).update(updates)
        .then(() => {
          let methodText = currentMethod === 'imps' ? 'Bank (IMPS)' : 'UPI';
          const message = `
            <div style="text-align: left;">
              <p style="font-weight: 900; color:rgba(255,255,255,0.7); margin-bottom: 5px; text-align:left;">Withdrawal Request Submit Successful!</p>
              <p><span style="display: inline-block; width: 100px;">Amount:</span> <strong>₹${amount.toFixed(2)}</strong></p>
              <p><span style="display: inline-block; width: 100px;">Service Fee:</span> <strong>₹${serviceFee.toFixed(2)}</strong></p>
              <p><span style="display: inline-block; width: 100px;">Tax (3%):</span> <strong>₹${tax.toFixed(2)}</strong></p>
              <p><span style="display: inline-block; width: 100px;">Total:</span> <strong>₹${totalAmount.toFixed(2)}</strong></p>
              <hr style="border: none; border-top: 1px dashed #ddd; margin: 6px 0;">
              <p><span style="display: inline-block; width: 100px;">Method:</span> <strong>${methodText}</strong></p>
              <p><span style="display: inline-block; width: 100px;">Order ID:</span> <strong>${withdrawalId}</strong></p>
              <p style="margin-top: 5px; font-size: 9px; color:#12AD2B;">Your withdrawal request is being processed.<br> It may take 3-7 business days for Bank Settlement.</p>
            </div>
          `;
          
          showSuccessPopup(message);
          playSound('cashSound');
          loadUserData(); // Refresh balance
        })
        .catch(error => {
          console.error("Error processing withdrawal:", error);
          showMessagePopup('Failed to process withdrawal. Please try again.');
          playSound('errorSound');
        });
    });
  }

  // Initiate withdrawal (confirmation)
  function initiateWithdrawal() {
    const amount = parseFloat(document.getElementById('customAmount').value) || 200;
    
    // Validate minimum withdrawal amount
    if (amount < 200) {
      showMessagePopup('Minimum withdrawal amount is ₹200!');
      playSound('errorSound');
      return;
    }

    // Validate withdrawal amount pattern
    if (!isValidWithdrawalAmount(amount)) {
      showMessagePopup('Invalid withdrawal amount! Please use amounts like 200, 300, 400, etc. (increments of 100 starting from 200)');
      playSound('errorSound');
      return;
    }

    const tax = amount * 0.03;
    const serviceFee = 10; // Fixed ₹10 for all withdrawals
    const totalAmount = amount + tax + serviceFee;

    let withdrawalDetails = {};
    let methodText = '';
    
    if (currentMethod === 'imps') {
      // Get bank details from display
      withdrawalDetails = {
        method: 'imps',
        accountNumber: document.getElementById('displayAccountNumber').textContent,
        ifscCode: document.getElementById('displayIfsc').textContent,
        accountName: document.getElementById('displayAccountName').textContent
      };
      methodText = 'Bank (IMPS)';

      // Check if bank details are set
      if (withdrawalDetails.accountNumber === 'Not set' || withdrawalDetails.ifscCode === 'Not set' || withdrawalDetails.accountName === 'Not set') {
        showMessagePopup('Please add your bank details first! Click the edit button to add bank details.');
        playSound('errorSound');
        return;
      }
    } else {
      // Get UPI details from display
      withdrawalDetails = {
        method: 'upi',
        upiId: document.getElementById('displayUpiId').textContent,
        upiName: document.getElementById('displayUpiName').textContent
      };
      methodText = 'UPI';

      // Check if UPI details are set
      if (withdrawalDetails.upiId === 'Not set' || withdrawalDetails.upiName === 'Not set') {
        showMessagePopup('Please add your UPI details first! Click the edit button to add UPI details.');
        playSound('errorSound');
        return;
      }
    }

    // Show confirmation popup
    let detailsHtml = '';
    if (currentMethod === 'imps') {
      detailsHtml = `
        <p><span style="display: inline-block; width: 120px;">Account:</span> <strong>${withdrawalDetails.accountNumber}</strong></p>
        <p><span style="display: inline-block; width: 120px;">IFSC:</span> <strong>${withdrawalDetails.ifscCode}</strong></p>
      `;
    } else {
      detailsHtml = `
        <p><span style="display: inline-block; width: 120px;">UPI ID:</span> <strong>${withdrawalDetails.upiId}</strong></p>
        <p><span style="display: inline-block; width: 120px;">Name:</span> <strong>${withdrawalDetails.upiName}</strong></p>
      `;
    }

    const message = `
      <div style="text-align: left;">
        <p style="font-weight: 900; color:rgba(255,255,255,0.7); margin-bottom: 5px; text-align:left;">Confirm Amount and account details</p>
        <p><span style="display: inline-block; width: 120px;">Method:</span> <strong>${methodText}</strong></p>
        <p><span style="display: inline-block; width: 120px;">Amount:</span> <strong>₹${amount.toFixed(2)}</strong></p>
        <p><span style="display: inline-block; width: 120px;">Service Fee:</span> <strong>₹${serviceFee.toFixed(2)}</strong></p>
        <p><span style="display: inline-block; width: 120px;">Tax (3%):</span> <strong>₹${tax.toFixed(2)}</strong></p>
        <p><span style="display: inline-block; width: 120px;">Total:</span> <strong>₹${totalAmount.toFixed(2)}</strong></p>
        <hr style="border: none; border-top: 1px dashed #ddd; margin: 6px 0;">
        ${detailsHtml}
        <p style="margin-top: 5px; font-size: 10px; color:#12AD2B;">Please confirm to proceed with withdrawal.</p>
      </div>
    `;

    showConfirmationPopup('Confirm Withdrawal', message, 'withdrawal');
  }

  // Load withdrawal history with tab system
  function loadWithdrawalHistory(status = 'pending') {
    const uid = localStorage.getItem('uid');
    if (!uid) return;

    database.ref('appusers/' + uid + '/withdrawalHistory').once('value').then(snapshot => {
        const recordsList = document.getElementById('recordsList');
        recordsList.innerHTML = '';

        const withdrawals = snapshot.val() || {};
        if (Object.keys(withdrawals).length === 0) {
            recordsList.innerHTML = '<div class="no-records">No withdrawal records found</div>';
            return;
        }

        // Convert withdrawals object to array and sort by timestamp (newest first)
        const sortedWithdrawals = Object.entries(withdrawals)
            .map(([withdrawalId, withdrawal]) => ({
                id: withdrawalId,
                ...withdrawal
            }))
            .filter(withdrawal => withdrawal.status === status)
            .sort((a, b) => b.timestamp - a.timestamp); // Sort by timestamp descending

        if (sortedWithdrawals.length === 0) {
            recordsList.innerHTML = `<div class="no-records">No withdrawal records found</div>`;
            return;
        }

        // Loop through sorted withdrawals
        sortedWithdrawals.forEach(withdrawal => {
            // Format date to Indian timezone in 12-hour format
            const date = new Date(withdrawal.timestamp);
            const options = { 
                timeZone: 'Asia/Kolkata',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
            };
            const formattedDate = date.toLocaleString('en-IN', options);
            
            // Create withdrawal record row based on method
            const recordItem = document.createElement('div');
            recordItem.className = 'withdrawal-record';
            
            let detailsHtml = '';
            if (withdrawal.method === 'imps') {
                detailsHtml = `
                    <div class="record-row">
                        <div class="record-label">Account</div>
                        <div class="record-value">${withdrawal.withdrawalDetails?.accountNumber || 'N/A'}</div>
                    </div>

                    <div class="record-row">
                        <div class="record-label">IFSC</div>
                        <div class="record-value">${withdrawal.withdrawalDetails?.ifscCode || 'N/A'}</div>
                    </div>
                `;
            } else {
                detailsHtml = `
                    <div class="record-row">
                        <div class="record-label">UPI ID</div>
                        <div class="record-value">${withdrawal.withdrawalDetails?.upiId || 'N/A'}</div>
                    </div>

                    <div class="record-row">
                        <div class="record-label">Name</div>
                        <div class="record-value">${withdrawal.withdrawalDetails?.upiName || 'N/A'}</div>
                    </div>
                `;
            }
            
            recordItem.innerHTML = `
                <div class="record-section">
                    <div class="record-label">${withdrawal.method === 'imps' ? 'Bank' : 'UPI'}</div>
                    <div class="record-value">+ ₹${withdrawal.amount.toFixed(0)}</div>
                    <div class="record-time">${formattedDate}</div>
                    <div class="record-divider"></div>
                </div>

                <div class="record-row">
                    <div class="record-label">Withdrawal ID</div>
                    <div class="record-value">${withdrawal.id}</div>
                </div>

                ${detailsHtml}
                <div class="record-divider2"></div>
            `;
            
            recordsList.appendChild(recordItem);
        });
    });
  }

  // NEW: Switch between tabs
  function switchTab(status) {
    // Update active tab
    document.querySelectorAll('.records-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelector(`.records-tab[data-status="${status}"]`).classList.add('active');
    
    // Update current tab and load records
    currentTab = status;
    loadWithdrawalHistory(status);
  }

  // UI Functions
  function showConfirmationPopup(title, message, action) {
    const popupContainer = document.getElementById('popupContainer');
    const popupTitle = document.getElementById('popupTitle');
    const popupMessage = document.getElementById('popupMessage');
    const popupConfirm = document.getElementById('popupConfirm');
    const popupCancel = document.getElementById('popupCancel');
    const popupCloseBtn = document.getElementById('popupCloseBtn');
    
    // Set title and message
    popupTitle.textContent = title;
    popupMessage.innerHTML = message;
    
    // Show confirmation buttons, hide close button
    popupConfirm.style.display = 'block';
    popupCancel.style.display = 'block';
    popupCloseBtn.style.display = 'none';
    
    // Set current action
    currentAction = action;
    
    // Set up confirm button based on action
    popupConfirm.onclick = function() {
      if (currentAction === 'withdrawal') {
        processWithdrawal();
      }
      hidePopup();
    };
    
    popupContainer.style.display = 'flex';
    playSound('notificationSound');
  }

  function showSuccessPopup(message) {
    const popupContainer = document.getElementById('popupContainer');
    const popupTitle = document.getElementById('popupTitle');
    const popupMessage = document.getElementById('popupMessage');
    const popupConfirm = document.getElementById('popupConfirm');
    const popupCancel = document.getElementById('popupCancel');
    const popupCloseBtn = document.getElementById('popupCloseBtn');
    
    // Set title and message
    popupTitle.textContent = 'Success';
    popupMessage.innerHTML = message;
    
    // Hide confirmation buttons, show close button
    popupConfirm.style.display = 'none';
    popupCancel.style.display = 'none';
    popupCloseBtn.style.display = 'block';
    
    popupContainer.style.display = 'flex';
    playSound('notificationSound');
  }

  function showMessagePopup(message) {
    const popupContainer = document.getElementById('popupContainer');
    const popupTitle = document.getElementById('popupTitle');
    const popupMessage = document.getElementById('popupMessage');
    const popupConfirm = document.getElementById('popupConfirm');
    const popupCancel = document.getElementById('popupCancel');
    const popupCloseBtn = document.getElementById('popupCloseBtn');
    
    // Set title and message
    popupTitle.textContent = 'Notice';
    popupMessage.innerHTML = message;
    
    // Hide confirmation buttons, show close button
    popupConfirm.style.display = 'none';
    popupCancel.style.display = 'none';
    popupCloseBtn.style.display = 'block';
    
    popupContainer.style.display = 'flex';
    playSound('notificationSound');
  }

  function hidePopup() {
    document.getElementById('popupContainer').style.display = 'none';
    playSound('clickSound');
    currentAction = null;
  }

  function showRecordsModal() {
    document.getElementById('recordsModal').style.display = 'flex';
    loadWithdrawalHistory(currentTab);
    playSound('notificationSound');
  }

  function hideRecordsModal() {
    document.getElementById('recordsModal').style.display = 'none';
    playSound('notificationSound');
  }

  function selectAmount(amount) {
    document.querySelectorAll('.withdraw-option').forEach(btn => {
      btn.classList.remove('selected');
    });
    event.currentTarget.classList.add('selected');
    
    const customInput = document.getElementById('customAmount');
    customInput.style.display = 'none';
    customInput.value = '';
    
    if (amount === 'custom') {
      customInput.style.display = 'block';
      customInput.focus();
    } else {
      customInput.value = amount;
    }
    
    setTimeout(updateTaxCalculation, 50);
  }

  function updateTaxCalculation() {
    let amount = parseFloat(document.getElementById('customAmount').value) || 0;
    const serviceFee = 10; // Fixed ₹10 for all withdrawals
    const tax = amount * 0.03;
    const total = amount + tax + serviceFee;
    
    if (amount > 0) {
      document.getElementById('taxCalculation').style.display = 'block';
      document.getElementById('calcAmount').textContent = `₹${amount.toFixed(2)}`;
      document.getElementById('calcFee').textContent = `₹${serviceFee.toFixed(2)}`;
      document.getElementById('calcTax').textContent = `₹${tax.toFixed(2)}`;
      document.getElementById('calcNet').textContent = `₹${total.toFixed(2)}`;
    } else {
      document.getElementById('taxCalculation').style.display = 'none';
    }
  }

  function playSound(soundId) {
    const sound = document.getElementById(soundId);
    if (sound) {
      sound.currentTime = 0;
      sound.play().catch(e => console.log("Sound play prevented:", e));
    }
  }

  // Initialize the page
  document.addEventListener('DOMContentLoaded', function() {
    // Check authentication first
    if (!checkAuth()) return;

    // Load user data
    loadUserData();

    // Set up event listeners
    document.getElementById('customAmount').addEventListener('input', updateTaxCalculation);
    
    document.querySelectorAll('.withdraw-option').forEach(btn => {
      btn.addEventListener('click', function() {
        playSound('clickSound');
        setTimeout(updateTaxCalculation, 50);
      });
    });
    
    document.querySelectorAll('button').forEach(button => {
      button.addEventListener('click', function() {
        playSound('clickSound');
        this.classList.add('button-click');
        setTimeout(() => {
          this.classList.remove('button-click');
        }, 300);
      });
    });
    
    // NEW: Set up method tab event listeners
    document.querySelectorAll('#methodTabs .method-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            const method = this.getAttribute('data-method');
            switchMethod(method);
        });
    });
    
    // NEW: Set up update method tab event listeners
    document.querySelectorAll('#updateMethodTabs .method-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            const method = this.getAttribute('data-method');
            switchUpdateMethod(method);
        });
    });
    
    // NEW: Set up records tab event listeners
    document.querySelectorAll('.records-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            const status = this.getAttribute('data-status');
            switchTab(status);
        });
    });
    
    // NEW: Edit bank/UPI button
    document.getElementById('editBankBtn').addEventListener('click', showBankUpdateModal);
    
    // NEW: Bank/UPI update back button
    document.getElementById('bankUpdateBackBtn').addEventListener('click', hideBankUpdateModal);
    
    document.getElementById('viewRecordsBtn').addEventListener('click', showRecordsModal);
    document.getElementById('closeRecords').addEventListener('click', hideRecordsModal);
    document.getElementById('popupClose').addEventListener('click', hidePopup);
    document.getElementById('popupCancel').addEventListener('click', hidePopup);
    document.getElementById('popupCloseBtn').addEventListener('click', hidePopup);

    // Hide loading screen
    setTimeout(() => {
      document.getElementById('loadingProgress').style.width = '100%';
      setTimeout(() => {
        document.getElementById('loadingScreen').style.opacity = '0';
        setTimeout(() => {
          document.getElementById('loadingScreen').style.display = 'none';
        }, 300);
      }, 500);
    }, 1500);

    // Select default amount
    selectAmount(200);
  });
    // Back button behavior (unchanged)
    document.querySelector('.back-button').addEventListener('click', (e) => {
      e.preventDefault();
      if (window.history.length > 1) { window.history.back(); }
      else { window.location.href = 'home.html'; }
    });

    // Draggable FAB logic (IDs and behavior preserved)
    document.addEventListener('DOMContentLoaded', function() {
      const fab = document.getElementById('fab');
      const maxWidth = window.innerWidth;
      const maxHeight = window.innerHeight;
      const fabSize = 52;

      let posX = window.innerWidth - fabSize - 10;
      let posY = window.innerHeight - fabSize - 10;
      let velX = 0, velY = 0;
      let lastTime;
      let isDragging = false;
      let dragStartX, dragStartY;
      let touchId = null;
      let tapStartTime = 0;
      let tapStartX = 0;
      let tapStartY = 0;

      fab.style.left = posX + 'px';
      fab.style.top = posY + 'px';

      const friction = 0.92;
      const bounce = -0.7;
      const throwFactor = -1;
      const tapThreshold = 10;
      const tapTimeThreshold = 180;

      fab.addEventListener('touchstart', handleTouchStart, { passive: false });
      document.addEventListener('touchmove', handleTouchMove, { passive: false });
      document.addEventListener('touchend', handleTouchEnd);

      requestAnimationFrame(updatePosition);

      function handleTouchStart(e) {
        if (touchId !== null) return;
        const touch = e.touches[0];
        touchId = touch.identifier;
        tapStartTime = Date.now();
        tapStartX = touch.clientX;
        tapStartY = touch.clientY;
        startDrag(touch.clientX, touch.clientY);
        e.preventDefault();
      }
      function handleTouchMove(e) {
        if (!isDragging) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === touchId) {
            updateDrag(t.clientX, t.clientY);
            e.preventDefault();
            break;
          }
        }
      }
      function handleTouchEnd(e) {
        if (!isDragging) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === touchId) {
            const dx = Math.abs(t.clientX - tapStartX);
            const dy = Math.abs(t.clientY - tapStartY);
            const tapDuration = Date.now() - tapStartTime;
            if (dx < tapThreshold && dy < tapThreshold && tapDuration < tapTimeThreshold) {
              window.location.href = 'chat.html';
            }
            endDrag();
            touchId = null;
            break;
          }
        }
      }
      function startDrag(x, y) {
        isDragging = true;
        fab.style.animation = 'none';
        fab.style.cursor = 'grabbing';
        fab.style.transition = 'none';
        dragStartX = x - posX;
        dragStartY = y - posY;
        velX = 0; velY = 0;
      }
      function updateDrag(x, y) {
        const newX = x - dragStartX;
        const newY = y - dragStartY;
        if (lastTime) {
          const now = performance.now();
          const dt = (now - lastTime) / 1000;
          if (dt > 0) {
            velX = (newX - posX) / dt * throwFactor;
            velY = (newY - posY) / dt * throwFactor;
          }
        }
        posX = newX; posY = newY;
        lastTime = performance.now();
        constrain(); render();
      }
      function endDrag() {
        isDragging = false;
        fab.style.cursor = 'pointer';
        fab.style.transition = 'transform .25s var(--trans)';
        if (posY <= 0) { velY = Math.abs(velY) * bounce; }
        else if (posY >= maxHeight - fabSize) { velY = -Math.abs(velY) * bounce; }
        if (posX <= 0) { velX = Math.abs(velX) * bounce; }
        else if (posX >= maxWidth - fabSize) { velX = -Math.abs(velX) * bounce; }
      }
      function constrain() {
        posX = Math.max(0, Math.min(posX, maxWidth - fabSize));
        posY = Math.max(0, Math.min(posY, maxHeight - fabSize));
      }
      function render() {
        fab.style.left = posX + 'px';
        fab.style.top = posY + 'px';
      }
      function updatePosition(ts) {
        if (!isDragging) {
          if (lastTime) {
            const dt = (ts - lastTime) / 1000;
            velX *= friction; velY *= friction;
            posX += velX * dt; posY += velY * dt;
            if (posX < 0){ posX = 0; velX = -velX * bounce; }
            else if (posX > maxWidth - fabSize){ posX = maxWidth - fabSize; velX = -velX * bounce; }
            if (posY < 0){ posY = 0; velY = -velY * bounce; }
            else if (posY > maxHeight - fabSize){ posY = maxHeight - fabSize; velY = -velY * bounce; }
            render();
          }
        }
        lastTime = ts;
        requestAnimationFrame(updatePosition);
      }
    });