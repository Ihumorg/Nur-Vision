document.addEventListener('DOMContentLoaded', () => {
  // আগের সেভ করা সেটিংস লোড করা
  chrome.storage.local.get(['mode'], (result) => {
    if (result.mode) {
      document.querySelector(`input[value="${result.mode}"]`).checked = true;
    } else {
      // ডিফল্ট মোড
      document.querySelector('input[value="all_blur"]').checked = true;
    }
  });

  // সেভ বাটনে ক্লিক করলে
  document.getElementById('saveBtn').addEventListener('click', () => {
    const selectedMode = document.querySelector('input[name="mode"]:checked').value;
    
    chrome.storage.local.set({ mode: selectedMode }, () => {
      const status = document.getElementById('status');
      status.textContent = "Settings Saved! Refresh current page.";
      setTimeout(() => status.textContent = '', 2000);
      
      // কারেন্ট ট্যাবে মেসেজ পাঠানো (তাৎক্ষণিক আপডেটের জন্য)
      chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
        chrome.tabs.sendMessage(tabs[0].id, {action: "updateConfig", mode: selectedMode});
      });
    });
  });
});