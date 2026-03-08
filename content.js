let currentMode = 'all_blur';
const colors = ['#34495e', '#2c3e50', '#7f8c8d', '#95a5a6', '#16a085', '#27ae60'];

// সেটিংস লোড করা
chrome.storage.local.get(['mode'], (result) => {
  if (result.mode) currentMode = result.mode;
  initProtection();
});

// পপআপ থেকে লাইভ আপডেট পাওয়ার জন্য
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "updateConfig") {
    currentMode = request.mode;
    location.reload(); 
  }
});

// মূল প্রোটেকশন ফাংশন
function initProtection() {
  // ১. পেজে আগে থেকে থাকা ইমেজগুলো প্রসেস করা
  const existingImages = document.querySelectorAll('img');
  existingImages.forEach(img => processImage(img));

  // ২. MutationObserver: স্ক্রল করলে বা নতুন ইমেজ লোড হলে সাথে সাথে ধরবে
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.addedNodes) {
        mutation.addedNodes.forEach((node) => {
          // যদি সরাসরি <img> ট্যাগ অ্যাড হয়
          if (node.tagName === 'IMG') {
            processImage(node);
          } 
          // অথবা যদি কোনো <div> এর ভেতর <img> থাকে
          else if (node.nodeType === Node.ELEMENT_NODE) {
            const newImages = node.querySelectorAll('img');
            newImages.forEach(img => processImage(img));
          }
        });
      }
    });
  });

  // পুরো ওয়েবসাইটের ওপর নজরদারি চালু করা
  observer.observe(document.body, { childList: true, subtree: true });
}

// প্রতিটি ইমেজ প্রসেস করার ফাংশন
function processImage(img) {
  if (img.dataset.nurProcessed) return; // আগে প্রসেস হলে বাদ দিবে
  
  img.dataset.nurProcessed = "true";
  
  // শুরুতেই ইমেজ হাইড করে দেওয়া, যাতে চোখের সামনে না পড়ে
  img.style.visibility = 'hidden';

  if (currentMode === 'all_blur') {
    handleOverlayTiming(img, true); 
  } else if (currentMode === 'ai_blur') {
    runAICheck(img, true); 
  } else if (currentMode === 'strict_block') {
    runAICheck(img, false); 
  }
}

// AI লজিক ডামি (ভবিষ্যতের জন্য)
async function runAICheck(img, allowView) {
  const isHaramSimulated = true; // এখন সব ব্লক করবে
  if (isHaramSimulated) {
    handleOverlayTiming(img, allowView);
  } else {
    img.style.visibility = 'visible'; // হালাল হলে দেখিয়ে দেবে
  }
}

// ইমেজের সাইজ ঠিকমতো পাওয়ার জন্য টাইমিং কন্ট্রোল (Lazy Load Fix)
function handleOverlayTiming(img, allowView) {
  // যদি ইমেজটি পুরোপুরি লোড হয়ে থাকে এবং সাইজ থাকে
  if (img.complete && img.naturalWidth > 0) {
    applyOverlay(img, allowView);
  } else {
    // ইমেজ লোড হওয়ার জন্য অপেক্ষা করবে, তারপর ওভারলে বসাবে
    img.addEventListener('load', () => {
      applyOverlay(img, allowView);
    });
    // যদি ইমেজ লোড হতে এরর হয় (Broken image)
    img.addEventListener('error', () => {
      img.style.display = 'none';
    });
  }
}

// চূড়ান্তভাবে ওভারলে (ব্যানার) বসানোর ফাংশন
function applyOverlay(img, allowView) {
  const width = img.width || img.naturalWidth;
  const height = img.height || img.naturalHeight;

  // খুব ছোট আইকন (যেমন লোগো, ইমোজি) বাদ দেওয়া
  if(width < 35 || height < 35) {
      img.style.visibility = 'visible';
      return;
  }

  const overlay = document.createElement('div');
  const randomColor = colors[Math.floor(Math.random() * colors.length)];
  
  overlay.className = 'nur-vision-overlay';
  overlay.style.width = `${width}px`;
  overlay.style.height = `${height}px`;
  overlay.style.backgroundColor = randomColor;
  
  // ইমেজের পজিশন অনুযায়ী ওভারলে বসানো
  overlay.style.position = 'absolute';
  
  // View Button বা Blocked Text
  if (allowView) {
    const btn = document.createElement('button');
    btn.className = 'nur-vision-btn';
    btn.innerText = "View Image";
    
    btn.onclick = (e) => {
      e.preventDefault();
      img.style.visibility = 'visible';
      img.classList.add('nur-vision-revealed');
      overlay.style.opacity = '0';
      setTimeout(() => overlay.remove(), 300);
    };
    overlay.appendChild(btn);
  } else {
    const textSpan = document.createElement('span');
    textSpan.className = 'nur-vision-text';
    textSpan.innerText = "Blocked by Nur Vision";
    overlay.appendChild(textSpan);
  }

  // ইমেজের প্যারেন্টের ভেতর ওভারলে ইনসার্ট করা
  if(img.parentNode) {
    // Relative positioning নিশ্চিত করা যাতে overlay ঠিক ইমেজের ওপরেই থাকে
    const parentStyle = window.getComputedStyle(img.parentNode);
    if (parentStyle.position === 'static') {
        img.parentNode.style.position = 'relative';
    }
    img.parentNode.insertBefore(overlay, img);
  }
}