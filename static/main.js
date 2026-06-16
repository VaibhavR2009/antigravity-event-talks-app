// Frontend JavaScript for BigQuery Release Notes Hub

document.addEventListener('DOMContentLoaded', () => {
    // State
    let releasesData = [];
    let selectedItemId = null;
    let activeFilter = 'all';
    let searchQuery = '';
    
    // DOM Elements
    const refreshBtn = document.getElementById('refresh-btn');
    const refreshIcon = document.getElementById('refresh-icon');
    const searchInput = document.getElementById('search-input');
    const filterBadges = document.querySelectorAll('.filter-badge');
    const feedContainer = document.getElementById('feed-container');
    const feedLoader = document.getElementById('feed-loader');
    const feedError = document.getElementById('feed-error');
    const feedEmpty = document.getElementById('feed-empty');
    const feedList = document.getElementById('feed-list');
    const retryBtn = document.getElementById('retry-btn');
    
    const readerEmpty = document.getElementById('reader-empty');
    const readerActive = document.getElementById('reader-active');
    const detailTypeBadge = document.getElementById('detail-type-badge');
    const detailDate = document.getElementById('detail-date');
    const detailOriginalLink = document.getElementById('detail-original-link');
    const detailContent = document.getElementById('detail-content');
    
    const tweetTextarea = document.getElementById('tweet-textarea');
    const progressCircle = document.getElementById('progress-circle');
    const charCountNum = document.getElementById('char-count-num');
    const copyTweetBtn = document.getElementById('copy-tweet-btn');
    const copyBtnText = document.getElementById('copy-btn-text');
    const tweetBtn = document.getElementById('tweet-btn');
    const tagHelpers = document.querySelectorAll('.tag-helper');
    const toast = document.getElementById('toast');
    
    // Progress Ring Setup
    const radius = 14;
    const circumference = 2 * Math.PI * radius; // Approx 87.96
    progressCircle.style.strokeDasharray = `${circumference} ${circumference}`;
    progressCircle.style.strokeDashoffset = circumference;

    // Fetch releases on load
    fetchReleases();

    // Event Listeners
    refreshBtn.addEventListener('click', fetchReleases);
    retryBtn.addEventListener('click', fetchReleases);
    
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        renderReleases();
    });

    filterBadges.forEach(badge => {
        badge.addEventListener('click', () => {
            filterBadges.forEach(b => b.classList.remove('active'));
            badge.classList.add('active');
            activeFilter = badge.getAttribute('data-type');
            renderReleases();
        });
    });

    tweetTextarea.addEventListener('input', updateCharCount);

    tagHelpers.forEach(tagBtn => {
        tagBtn.addEventListener('click', () => {
            const tag = tagBtn.getAttribute('data-tag');
            const currentVal = tweetTextarea.value;
            
            // Check if tag is already at the end, if not add space
            if (currentVal.endsWith(tag)) return;
            
            if (currentVal.trim() === '') {
                tweetTextarea.value = tag;
            } else if (currentVal.endsWith(' ') || currentVal.endsWith('\n')) {
                tweetTextarea.value += tag;
            } else {
                tweetTextarea.value += ' ' + tag;
            }
            
            updateCharCount();
            tweetTextarea.focus();
        });
    });

    copyTweetBtn.addEventListener('click', () => {
        const text = tweetTextarea.value;
        navigator.clipboard.writeText(text).then(() => {
            showToast("Copied to clipboard!");
            
            // Temporary button label change for better UI feedback
            copyBtnText.textContent = "Copied!";
            const originalIcon = copyTweetBtn.querySelector('i').className;
            copyTweetBtn.querySelector('i').className = "fa-solid fa-check text-success";
            
            setTimeout(() => {
                copyBtnText.textContent = "Copy Text";
                copyTweetBtn.querySelector('i').className = originalIcon;
            }, 2000);
        }).catch(err => {
            console.error('Could not copy text: ', err);
            showToast("Failed to copy text");
        });
    });

    tweetBtn.addEventListener('click', () => {
        const text = tweetTextarea.value;
        // Verify length (X Web Intent opens even if > 280, but user will get error on X, so let's warn them)
        const encodedText = encodeURIComponent(text);
        const url = `https://twitter.com/intent/tweet?text=${encodedText}`;
        window.open(url, '_blank', 'width=600,height=400,resizable=yes');
    });

    // Functions
    function fetchReleases() {
        // Toggle loader states
        refreshBtn.classList.add('spinning');
        refreshBtn.disabled = true;
        feedLoader.classList.remove('hidden');
        feedError.classList.add('hidden');
        feedEmpty.classList.add('hidden');
        feedList.classList.add('hidden');
        
        fetch('/api/releases')
            .then(res => {
                if (!res.ok) throw new Error('API server returned error');
                return res.json();
            })
            .then(data => {
                if (!data.success) throw new Error(data.error || 'Server error');
                
                releasesData = data.releases;
                renderReleases();
                
                // If we have data and there's a selected item, restore selection
                if (selectedItemId) {
                    const exists = findItemById(selectedItemId);
                    if (exists) {
                        selectCardElement(selectedItemId);
                    } else {
                        resetReader();
                    }
                }
            })
            .catch(err => {
                console.error(err);
                feedError.classList.remove('hidden');
                feedLoader.classList.add('hidden');
            })
            .finally(() => {
                refreshBtn.classList.remove('spinning');
                refreshBtn.disabled = false;
            });
    }

    function renderReleases() {
        feedLoader.classList.add('hidden');
        feedList.innerHTML = '';
        
        let hasVisibleItems = false;
        
        releasesData.forEach(release => {
            // Filter items under this date release
            const filteredItems = release.items.filter(item => {
                const matchesType = activeFilter === 'all' || item.type.toLowerCase() === activeFilter;
                
                const matchesSearch = searchQuery === '' || 
                    item.content_text.toLowerCase().includes(searchQuery) ||
                    item.type.toLowerCase().includes(searchQuery) ||
                    release.formatted_date.toLowerCase().includes(searchQuery);
                    
                return matchesType && matchesSearch;
            });
            
            if (filteredItems.length > 0) {
                hasVisibleItems = true;
                
                // Create Date Group Header
                const dateGroup = document.createElement('div');
                dateGroup.className = 'date-group';
                
                const groupTitle = document.createElement('div');
                groupTitle.className = 'date-group-title';
                groupTitle.textContent = release.formatted_date;
                dateGroup.appendChild(groupTitle);
                
                // Create Cards
                filteredItems.forEach(item => {
                    const card = document.createElement('div');
                    card.className = `feed-card ${selectedItemId === item.id ? 'selected' : ''}`;
                    card.setAttribute('data-id', item.id);
                    
                    const cardHeader = document.createElement('div');
                    cardHeader.className = 'card-header-row';
                    
                    const badge = document.createElement('span');
                    const lowerType = item.type.toLowerCase();
                    badge.className = `badge-micro ${lowerType}`;
                    
                    // Add icons to badges for aesthetics
                    let iconHTML = '';
                    if (lowerType === 'feature') iconHTML = '<i class="fa-solid fa-star" style="margin-right: 4px;"></i>';
                    else if (lowerType === 'issue') iconHTML = '<i class="fa-solid fa-bug" style="margin-right: 4px;"></i>';
                    else if (lowerType === 'changed') iconHTML = '<i class="fa-solid fa-pen-to-square" style="margin-right: 4px;"></i>';
                    else if (lowerType === 'deprecated') iconHTML = '<i class="fa-solid fa-ban" style="margin-right: 4px;"></i>';
                    
                    badge.innerHTML = `${iconHTML}${item.type}`;
                    cardHeader.appendChild(badge);
                    
                    card.appendChild(cardHeader);
                    
                    const preview = document.createElement('div');
                    preview.className = 'card-preview';
                    preview.textContent = item.content_text;
                    card.appendChild(preview);
                    
                    // Click Event
                    card.addEventListener('click', () => {
                        handleItemSelection(item, release);
                    });
                    
                    dateGroup.appendChild(card);
                });
                
                feedList.appendChild(dateGroup);
            }
        });
        
        if (hasVisibleItems) {
            feedList.classList.remove('hidden');
            feedEmpty.classList.add('hidden');
        } else {
            feedList.classList.add('hidden');
            feedEmpty.classList.remove('hidden');
        }
    }

    function handleItemSelection(item, release) {
        selectedItemId = item.id;
        
        // Remove selection class from all cards, add to clicked
        document.querySelectorAll('.feed-card').forEach(card => {
            card.classList.remove('selected');
        });
        const selectedCard = document.querySelector(`.feed-card[data-id="${item.id}"]`);
        if (selectedCard) {
            selectedCard.classList.add('selected');
        }
        
        // Populate Reader
        readerEmpty.classList.add('hidden');
        readerActive.classList.remove('hidden');
        
        detailTypeBadge.className = `type-badge ${item.type.toLowerCase()}`;
        detailTypeBadge.textContent = item.type;
        detailDate.innerHTML = `<i class="fa-regular fa-calendar"></i> ${release.formatted_date}`;
        
        detailOriginalLink.href = item.share_url;
        
        // Set HTML content safely (cleaned up by backend)
        detailContent.innerHTML = item.content_html;
        
        // Generate prefilled Tweet text
        tweetTextarea.value = generateDefaultTweet(item, release);
        updateCharCount();
    }

    function findItemById(id) {
        for (const release of releasesData) {
            const found = release.items.find(item => item.id === id);
            if (found) return found;
        }
        return null;
    }

    function selectCardElement(id) {
        const card = document.querySelector(`.feed-card[data-id="${id}"]`);
        if (card) card.click();
    }

    function resetReader() {
        selectedItemId = null;
        readerEmpty.classList.remove('hidden');
        readerActive.classList.add('hidden');
    }

    function generateDefaultTweet(item, release) {
        const prefix = `BigQuery [${item.type}]: `;
        const hashtags = `\n\n#BigQuery #GoogleCloud`;
        const link = `\n\nDocs: ${item.share_url}`;
        
        let snippet = item.content_text.trim();
        // Replace newlines with spaces for a single-line snippet
        snippet = snippet.replace(/\s+/g, ' ');
        
        return `${prefix}${snippet}${link}${hashtags}`;
    }

    /**
     * Calculates the tweet length accurately according to X/Twitter rules
     * where any URL is counted as exactly 23 characters.
     */
    function calculateTweetLength(text) {
        // Simple regex to match URLs
        const urlRegex = /https?:\/\/[^\s$.?#].[^\s]*/gi;
        const urls = text.match(urlRegex) || [];
        
        // Remove URLs from text to count non-URL characters
        let textWithoutUrls = text.replace(urlRegex, '');
        
        // Base length + 23 characters per URL
        return textWithoutUrls.length + (urls.length * 23);
    }

    function updateCharCount() {
        const text = tweetTextarea.value;
        const length = calculateTweetLength(text);
        const limit = 280;
        const remaining = limit - length;
        
        charCountNum.textContent = remaining;
        
        // Update styling based on characters left
        if (remaining < 0) {
            charCountNum.className = 'char-count-number danger';
            progressCircle.style.stroke = 'var(--color-issue)';
            tweetBtn.disabled = true;
        } else if (remaining <= 20) {
            charCountNum.className = 'char-count-number warn';
            progressCircle.style.stroke = 'var(--color-deprecated)';
            tweetBtn.disabled = false;
        } else {
            charCountNum.className = 'char-count-number';
            progressCircle.style.stroke = 'var(--color-feature)';
            tweetBtn.disabled = false;
        }
        
        // Progress Circle Math
        const percentage = Math.min(length / limit, 1);
        const offset = circumference - (percentage * circumference);
        progressCircle.style.strokeDashoffset = offset;
    }

    function showToast(message) {
        toast.querySelector('.toast-message').textContent = message;
        toast.classList.remove('hidden');
        
        // Wait a tiny bit for display none removal, then add show class for transition
        setTimeout(() => {
            toast.classList.add('show');
        }, 50);
        
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                toast.classList.add('hidden');
            }, 300);
        }, 2500);
    }
});
