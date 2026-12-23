import React, { useEffect, useState, useRef } from 'react';
import {
  FaSun, FaMoon, FaInstagram, FaUserFriends, FaUserCheck,
  FaUserTimes, FaUserClock, FaLink, FaExclamationTriangle, FaHourglassHalf,
  FaUserSlash, FaUserPlus, FaUpload, FaSearch, FaTrashAlt, FaHeart
} from 'react-icons/fa';
import './App.css';
import './mint-ui/mint.css';

// Custom sub-components
import AdBanner from './components/AdBanner';
import DeveloperApps from './components/DeveloperApps';
import InstaCreatorStudio from './components/InstaCreatorStudio';
import PrivacyPolicy from './components/PrivacyPolicy';
import { MintFooter, SponsorCard, ToolGuide } from './mint-ui';
// import { DonateCard } from './mint-ui'; // Donate section temporarily disabled

const GUIDE_SECTIONS = [
  {
    heading: 'What InstaMint analyses',
    body: 'InstaMint reads the Instagram data export you request from Instagram and turns it into readable lists: accounts that do not follow you back, accounts you do not follow back, pending requests, blocked accounts, received requests, search history, ads you viewed and login activity. The files are parsed in your browser.',
  },
  {
    heading: 'How to download your Instagram data',
    body: 'Open Instagram, go to Account Centre, then Your information and download your information. Choose the JSON format rather than HTML so the analyzer can read it. Select at least followers and following, and add the other categories if you want the engagement and activity views. Instagram prepares the export and emails a download link, which can take minutes to hours.',
  },
  {
    heading: 'Reading the unfollower list correctly',
    body: 'A missing follow can be temporary. Accounts can deactivate, restrict, or change privacy settings without unfollowing you. Treat the list as a snapshot of the export date, not a live view. If a name matters, check the profile directly before drawing conclusions.',
  },
  {
    heading: 'Privacy: why local parsing matters',
    body: 'Your export contains personal data about other people. InstaMint processes the JSON locally and does not upload the files or the resulting lists to a server. That keeps the data on your device, but it also means you should delete the export and any downloaded summaries when you are finished.',
  },
  {
    heading: 'Pending, blocked and received requests',
    body: 'Pending requests are accounts waiting for you to accept or decline. Blocked accounts are accounts you have blocked. Received requests show incoming follow requests that have not been accepted. Review these lists periodically to keep your account tidy and to spot accounts you no longer recognise.',
  },
  {
    heading: 'What the tool cannot do',
    body: 'InstaMint cannot log in to Instagram, follow or unfollow accounts for you, or fetch live data. It only reads the export you provide. Automated actions violate Instagram terms and can get an account restricted, so the tool deliberately stops at analysis.',
  },
];

const GUIDE_FAQS = [
  {
    q: 'Is InstaMint free?',
    a: 'Yes. The analyzer and all list views are free. The site may show labelled ads or sponsor messages to cover hosting costs.',
  },
  {
    q: 'Does InstaMint see my Instagram password?',
    a: 'No. There is no Instagram login. You download your own data export and open it locally in the browser.',
  },
  {
    q: 'Are my files uploaded?',
    a: 'No. The JSON export is parsed in your browser and is not sent to us.',
  },
  {
    q: 'Why is someone missing from the unfollower list?',
    a: 'The list reflects the moment you exported your data. Deactivated, restricted or newly private accounts can change the result. Check the profile directly if it matters.',
  },
  {
    q: 'Can it unfollow people automatically?',
    a: 'No. Automated actions break Instagram terms and risk account restrictions. InstaMint only helps you review the data.',
  },
];


function App() {
  const [activeTab, setActiveTab] = useState('analyzer');
  const [notFollowingBack, setNotFollowingBack] = useState([]);
  const [youDontFollowBack, setYouDontFollowBack] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [receivedRequests, setReceivedRequests] = useState([]);
  const [searchHistory, setSearchHistory] = useState([]);
  const [adsViewed, setAdsViewed] = useState([]);
  const [loginActivity, setLoginActivity] = useState([]);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem('mint-theme') || localStorage.getItem('darkMode');
      if (saved === 'dark' || saved === 'true') return true;
      if (saved === 'light' || saved === 'false') return false;
    } catch { /* storage unavailable */ }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });
  const [showFollowers, setShowFollowers] = useState(true);
  const [showFollowing, setShowFollowing] = useState(true);
  const [showPending, setShowPending] = useState(true);
  const [showBlocked, setShowBlocked] = useState(false);
  const [showReceived, setShowReceived] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showAds, setShowAds] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [ownerProfile, setOwnerProfile] = useState(null);
  const [dataError, setDataError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState('Loading your Instagram data...');
  const [searchQuery, setSearchQuery] = useState('');

  // Raw uploaded data states
  const [followersData, setFollowersData] = useState(null);
  const [followingData, setFollowingData] = useState(null);
  const [pendingData, setPendingData] = useState(null);
  const [unfollowedData, setUnfollowedData] = useState(null);
  const [blockedData, setBlockedData] = useState(null);
  const [receivedRequestsData, setReceivedRequestsData] = useState(null);
  const [searchHistoryData, setSearchHistoryData] = useState(null);
  const [adsViewedData, setAdsViewedData] = useState(null);
  const [loginActivityData, setLoginActivityData] = useState(null);
  const [commentsData, setCommentsData] = useState(null);
  const [contactsData, setContactsData] = useState(null);
  const [isUsingUploadedData, setIsUsingUploadedData] = useState(false);

  // Refs for scrolling
  const followersRef = useRef(null);
  const followingRef = useRef(null);
  const notFollowingBackRef = useRef(null);
  const youDontFollowBackRef = useRef(null);
  const pendingRef = useRef(null);
  const blockedRef = useRef(null);
  const receivedRef = useRef(null);
  const searchRef = useRef(null);
  const adsRef = useRef(null);
  const loginRef = useRef(null);

  const scrollToSection = (ref, setShowState) => {
    if (setShowState) setShowState(true);
    setTimeout(() => {
      ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
  };

  // Mirror the theme into the shared Mint attributes and persist the choice.
  useEffect(() => {
    const value = darkMode ? 'dark' : 'light';
    document.documentElement.setAttribute('data-mint-theme', value);
    document.documentElement.setAttribute('data-theme', value);
    localStorage.setItem('mint-theme', value);
    localStorage.setItem('darkMode', JSON.stringify(darkMode));
  }, [darkMode]);

  // Local Storage Helpers
  const saveToLocalStorage = (key, data) => {
    if (data) {
      localStorage.setItem(key, JSON.stringify(data));
    } else {
      localStorage.removeItem(key);
    }
  };

  const getFromLocalStorage = (key) => {
    const data = localStorage.getItem(key);
    try {
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error('Error parsing localStorage key:', key, e);
      return null;
    }
  };

  // Load default data files from disk/public directory
  const loadDefaultData = async () => {
    try {
      setIsLoading(true);
      setLoadingMessage('Loading default Instagram data files...');
      await new Promise((resolve) => setTimeout(resolve, 50));
      setDataError(null);

      let hasFollowers = false;
      let hasFollowing = false;

      // Try fetching followers
      try {
        const res = await fetch('./src/assets/followers_and_following/followers_1.json');
        console.log("res is: ", res);
        if (res.ok) {
          const parsed = await res.json();
          setFollowersData(parsed);
          console.log("Followers Data:", parsed);
          hasFollowers = true;
        }
      } catch (e) {
        console.warn('Could not load default followers_1.json', e);
      }

      // Try fetching following
      try {
        const res = await fetch('./src/assets/followers_and_following/following.json');
        if (res.ok) {
          const parsed = await res.json();
          setFollowingData(parsed);
          hasFollowing = true;
        }
      } catch (e) {
        console.warn('Could not load default following.json', e);
      }

      // Try fetching pending requests
      try {
        const res = await fetch('./src/assets/followers_and_following/recent_follow_requests.json');
        if (res.ok) setPendingData(await res.json());
      } catch (e) { }

      // Try fetching unfollowed users
      try {
        const res = await fetch('./src/assets/followers_and_following/recently_unfollowed_profiles.json');
        if (res.ok) setUnfollowedData(await res.json());
      } catch (e) { }

      // Try fetching blocked profiles
      try {
        const res = await fetch('./src/assets/followers_and_following/blocked_profiles.json');
        if (res.ok) setBlockedData(await res.json());
      } catch (e) { }

      // Try fetching received requests
      try {
        const res = await fetch("./src/assets/followers_and_following/follow_requests_you've_received.json");
        if (res.ok) setReceivedRequestsData(await res.json());
      } catch (e) { }

      if (hasFollowers || hasFollowing) {
        setIsUsingUploadedData(false);
      }
    } catch (error) {
      console.error('Error loading default data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Initial mount: load localStorage or fall back to defaults
  useEffect(() => {
    const loadInitialData = async () => {
      const cachedFollowers = getFromLocalStorage('insta_followersData');
      const cachedFollowing = getFromLocalStorage('insta_followingData');

      if (cachedFollowers || cachedFollowing) {
        setFollowersData(cachedFollowers);
        setFollowingData(cachedFollowing);
        setPendingData(getFromLocalStorage('insta_pendingData'));
        setUnfollowedData(getFromLocalStorage('insta_unfollowedData'));
        setBlockedData(getFromLocalStorage('insta_blockedData'));
        setReceivedRequestsData(getFromLocalStorage('insta_receivedRequestsData'));
        setSearchHistoryData(getFromLocalStorage('insta_searchHistoryData'));
        setAdsViewedData(getFromLocalStorage('insta_adsViewedData'));
        setLoginActivityData(getFromLocalStorage('insta_loginActivityData'));
        setCommentsData(getFromLocalStorage('insta_commentsData'));
        setContactsData(getFromLocalStorage('insta_contactsData'));
        setIsUsingUploadedData(true);
        setIsLoading(false);
      } else {
        await loadDefaultData();
      }
    };

    loadInitialData();
  }, []);

  // FileReader helper
  const readFileContent = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = (e) => reject(e);
      reader.readAsText(file);
    });
  };

  const mergeJsonData = (prev, next, key) => {
    if (!prev) return next;

    const getList = (data) => {
      if (Array.isArray(data)) return data;
      if (data && key && data[key] && Array.isArray(data[key])) return data[key];
      return [];
    };

    const prevList = getList(prev);
    const nextList = getList(next);

    // Deduplicate lists based on username/value to prevent duplicate objects
    const seen = new Set();
    const mergedList = [];

    const addItems = (list) => {
      if (!Array.isArray(list)) return;
      list.forEach(item => {
        let identifier = '';
        if (item.string_list_data && item.string_list_data[0]) {
          identifier = item.string_list_data[0].value || item.title || '';
        } else if (item.label_values) {
          const userObj = getFromLabelValues(item.label_values);
          identifier = userObj.username;
        } else if (item.value) {
          identifier = item.value;
        } else if (item.title) {
          identifier = item.title;
        }

        if (identifier) {
          const cleanId = identifier.toLowerCase().trim();
          if (!seen.has(cleanId)) {
            seen.add(cleanId);
            mergedList.push(item);
          }
        } else {
          // If no clean identifier found, just push it (for search logs, ads, logins)
          mergedList.push(item);
        }
      });
    };

    addItems(prevList);
    addItems(nextList);

    if (prev && key && prev[key]) {
      return { [key]: mergedList };
    }
    return mergedList;
  };

  // Core processing function for loaded files
  const processFiles = async (filesList) => {
    console.log('processFiles called with filesList:', filesList.map(f => f.name));
    if (!filesList || filesList.length === 0) {
      console.warn('Empty filesList provided to processFiles');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setLoadingMessage('Preparing files for ingestion...');
    await new Promise((resolve) => setTimeout(resolve, 50));
    let uploadedCount = 0;

    // Use local buffers to accumulate changes in this batch
    let newFollowers = isUsingUploadedData ? followersData : null;
    let newFollowing = isUsingUploadedData ? followingData : null;
    let newPending = isUsingUploadedData ? pendingData : null;
    let newUnfollowed = isUsingUploadedData ? unfollowedData : null;
    let newBlocked = isUsingUploadedData ? blockedData : null;
    let newReceived = isUsingUploadedData ? receivedRequestsData : null;
    let newSearch = isUsingUploadedData ? searchHistoryData : null;
    let newAds = isUsingUploadedData ? adsViewedData : null;
    let newLogin = isUsingUploadedData ? loginActivityData : null;
    let newComments = isUsingUploadedData ? commentsData : null;
    let newContacts = isUsingUploadedData ? contactsData : null;

    // Keep track of which categories were actually touched in this upload batch
    let categoriesTouched = {
      followers: false,
      following: false,
      pending: false,
      unfollowed: false,
      blocked: false,
      received: false,
      search: false,
      ads: false,
      login: false,
      comments: false,
      contacts: false
    };

    // Filter file list to JSON files only
    const jsonFiles = filesList.filter(file => file.name.toLowerCase().endsWith('.json'));
    console.log('Filtered jsonFiles:', jsonFiles.map(f => f.name));
    
    if (jsonFiles.length === 0) {
      console.warn('No JSON files found in the filesList');
      setIsLoading(false);
      return;
    }

    let fileIdx = 0;
    for (const file of jsonFiles) {
      fileIdx++;
      const name = file.name.toLowerCase();
      
      console.log(`Processing file index ${fileIdx}: ${file.name}`);
      setLoadingMessage(`Reading ${file.name} (${fileIdx}/${jsonFiles.length})...`);
      await new Promise((resolve) => setTimeout(resolve, 10)); // Yield to update UI text

      try {
        const content = await readFileContent(file);
        
        console.log(`Parsing content of ${file.name}...`);
        setLoadingMessage(`Parsing & merging ${file.name}...`);
        await new Promise((resolve) => setTimeout(resolve, 10)); // Yield to update UI text
        
        const parsed = JSON.parse(content);
        console.log(`Successfully parsed JSON file: ${file.name}, type of parsed: ${Array.isArray(parsed) ? 'Array' : typeof parsed}`);

        if (name.includes('followers_1') || name.includes('followers')) {
          console.log(`File ${file.name} matched FOLLOWERS category.`);
          newFollowers = mergeJsonData(newFollowers, parsed, 'relationships_followers');
          categoriesTouched.followers = true;
          uploadedCount++;
        } else if (name.includes('following') && !name.includes('followers')) {
          console.log(`File ${file.name} matched FOLLOWING category.`);
          newFollowing = mergeJsonData(newFollowing, parsed, 'relationships_following');
          categoriesTouched.following = true;
          uploadedCount++;
        } else if (name.includes('recent_follow_requests') || name.includes('pending_follow_requests') || name.includes('pending')) {
          console.log(`File ${file.name} matched PENDING REQUESTS category.`);
          newPending = mergeJsonData(newPending, parsed, 'relationships_permanent_follow_requests');
          categoriesTouched.pending = true;
          uploadedCount++;
        } else if (name.includes('recently_unfollowed_profiles') || name.includes('unfollowed')) {
          console.log(`File ${file.name} matched UNFOLLOWED category.`);
          newUnfollowed = mergeJsonData(newUnfollowed, parsed, 'relationships_unfollowed_users');
          categoriesTouched.unfollowed = true;
          uploadedCount++;
        } else if (name.includes('blocked_profiles') || name.includes('blocked')) {
          console.log(`File ${file.name} matched BLOCKED category.`);
          newBlocked = mergeJsonData(newBlocked, parsed, 'relationships_blocked_users');
          categoriesTouched.blocked = true;
          uploadedCount++;
        } else if (name.includes("follow_requests_you've_received") || name.includes('received')) {
          console.log(`File ${file.name} matched RECEIVED REQUESTS category.`);
          newReceived = mergeJsonData(newReceived, parsed, 'relationships_follow_requests_received');
          categoriesTouched.received = true;
          uploadedCount++;
        } else if (name.includes('profile_searches') || name.includes('recent_searches') || name.includes('search')) {
          console.log(`File ${file.name} matched SEARCH HISTORY category.`);
          newSearch = mergeJsonData(newSearch, parsed, 'searches_user');
          categoriesTouched.search = true;
          uploadedCount++;
        } else if (name.includes('ads_viewed') || name.includes('ads')) {
          console.log(`File ${file.name} matched ADS category.`);
          newAds = mergeJsonData(newAds, parsed, 'impressions_history_ads_seen');
          categoriesTouched.ads = true;
          uploadedCount++;
        } else if (name.includes('login_activity') || name.includes('login')) {
          console.log(`File ${file.name} matched LOGIN ACTIVITY category.`);
          newLogin = mergeJsonData(newLogin, parsed, 'account_history_login_history');
          categoriesTouched.login = true;
          uploadedCount++;
        } else if (name.includes('post_comments') || name.includes('comments')) {
          console.log(`File ${file.name} matched COMMENTS category.`);
          newComments = mergeJsonData(newComments, parsed, 'comments_media_comments');
          categoriesTouched.comments = true;
          uploadedCount++;
        } else if (name.includes('connections') || name.includes('contacts')) {
          console.log(`File ${file.name} matched SYNCED CONTACTS category.`);
          newContacts = mergeJsonData(newContacts, parsed, 'contacts_contact_info');
          categoriesTouched.contacts = true;
          uploadedCount++;
        } else {
          console.log(`File ${file.name} did not match any category filters.`);
        }
      } catch (err) {
        console.error('Error reading/parsing file:', file.name, err);
      }
    }

    if (uploadedCount > 0) {
      setLoadingMessage('Finalizing and building relationship connections...');
      await new Promise((resolve) => setTimeout(resolve, 50)); // Yield to update UI text

      // If we were using default local data, we discard any demo data for categories
      // that weren't uploaded, so the demo data doesn't mix with user's personal upload.
      if (!isUsingUploadedData) {
        if (!categoriesTouched.followers) newFollowers = null;
        if (!categoriesTouched.following) newFollowing = null;
        if (!categoriesTouched.pending) newPending = null;
        if (!categoriesTouched.unfollowed) newUnfollowed = null;
        if (!categoriesTouched.blocked) newBlocked = null;
        if (!categoriesTouched.received) newReceived = null;
        if (!categoriesTouched.search) newSearch = null;
        if (!categoriesTouched.ads) newAds = null;
        if (!categoriesTouched.login) newLogin = null;
        if (!categoriesTouched.comments) newComments = null;
        if (!categoriesTouched.contacts) newContacts = null;
      }

      // Update states
      setFollowersData(newFollowers);
      setFollowingData(newFollowing);
      setPendingData(newPending);
      setUnfollowedData(newUnfollowed);
      setBlockedData(newBlocked);
      setReceivedRequestsData(newReceived);
      setSearchHistoryData(newSearch);
      setAdsViewedData(newAds);
      setLoginActivityData(newLogin);
      setCommentsData(newComments);
      setContactsData(newContacts);

      // Save to localStorage
      saveToLocalStorage('insta_followersData', newFollowers);
      saveToLocalStorage('insta_followingData', newFollowing);
      saveToLocalStorage('insta_pendingData', newPending);
      saveToLocalStorage('insta_unfollowedData', newUnfollowed);
      saveToLocalStorage('insta_blockedData', newBlocked);
      saveToLocalStorage('insta_receivedRequestsData', newReceived);
      saveToLocalStorage('insta_searchHistoryData', newSearch);
      saveToLocalStorage('insta_adsViewedData', newAds);
      saveToLocalStorage('insta_loginActivityData', newLogin);
      saveToLocalStorage('insta_commentsData', newComments);
      saveToLocalStorage('insta_contactsData', newContacts);

      setIsUsingUploadedData(true);
    }
    setIsLoading(false);
  };

  const handleFolderUpload = async (event) => {
    const files = event.target.files;
    console.log('handleFolderUpload triggered. Selected files count:', files ? files.length : 0);
    if (files) {
      setIsLoading(true);
      setLoadingMessage('Initializing folder upload...');
      await new Promise((resolve) => setTimeout(resolve, 50));
      await processFiles(Array.from(files));
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    console.log('Drop event triggered. Items:', e.dataTransfer.items ? e.dataTransfer.items.length : 0, 'Files:', e.dataTransfer.files ? e.dataTransfer.files.length : 0);

    // 1. Gather files/entries synchronously before any async yields (like setTimeout).
    // The browser clears the DataTransfer object (items/files) as soon as the event handler yields.
    const items = [];
    const files = [];

    if (e.dataTransfer.items) {
      for (let i = 0; i < e.dataTransfer.items.length; i++) {
        const item = e.dataTransfer.items[i];
        if (item.kind === 'file') {
          const entry = item.webkitGetAsEntry();
          if (entry) {
            items.push(entry);
          } else {
            const file = item.getAsFile();
            if (file) files.push(file);
          }
        }
      }
    } else if (e.dataTransfer.files) {
      for (let i = 0; i < e.dataTransfer.files.length; i++) {
        files.push(e.dataTransfer.files[i]);
      }
    }

    // 2. Set loading state now that we have captured synchronous file/entry references
    setIsLoading(true);
    setLoadingMessage('Scanning dropped folder...');
    await new Promise((resolve) => setTimeout(resolve, 50));

    const filesList = [...files];

    const traverseEntry = async (entry) => {
      console.log('Traversing entry:', entry.name, 'isFile:', entry.isFile, 'isDirectory:', entry.isDirectory);
      if (entry.isFile) {
        try {
          const file = await new Promise((resolve, reject) => {
            entry.file(resolve, reject);
          });
          console.log('Found file:', file.name, 'Size:', file.size);
          filesList.push(file);
        } catch (fileErr) {
          console.warn(`Skipping file entry due to read error on ${entry.name}:`, fileErr);
        }
      } else if (entry.isDirectory) {
        const reader = entry.createReader();
        const readAllEntries = async () => {
          let allEntries = [];
          const readChunk = () => {
            return new Promise((resolve, reject) => {
              reader.readEntries(resolve, reject);
            });
          };
          try {
            let results = await readChunk();
            while (results.length > 0) {
              allEntries = allEntries.concat(results);
              results = await readChunk();
            }
          } catch (readErr) {
            console.error(`Error reading entries for directory ${entry.name}:`, readErr);
          }
          return allEntries;
        };
        try {
          const entriesList = await readAllEntries();
          console.log(`Directory ${entry.name} has ${entriesList.length} children.`);
          for (const ent of entriesList) {
            await traverseEntry(ent);
          }
        } catch (err) {
          console.error('Error in directory child traversal:', err);
        }
      }
    };

    if (items.length > 0) {
      const promises = items.map(entry => traverseEntry(entry));
      await Promise.all(promises);
    }

    console.log('Files list size after traversal:', filesList.length);
    await processFiles(filesList);
  };

  const handleResetData = () => {
    const keys = [
      'insta_followersData',
      'insta_followingData',
      'insta_pendingData',
      'insta_unfollowedData',
      'insta_blockedData',
      'insta_receivedRequestsData',
      'insta_searchHistoryData',
      'insta_adsViewedData',
      'insta_loginActivityData',
      'insta_commentsData',
      'insta_contactsData'
    ];
    keys.forEach(k => localStorage.removeItem(k));

    setFollowersData(null);
    setFollowingData(null);
    setPendingData(null);
    setUnfollowedData(null);
    setBlockedData(null);
    setReceivedRequestsData(null);
    setSearchHistoryData(null);
    setAdsViewedData(null);
    setLoginActivityData(null);
    setCommentsData(null);
    setContactsData(null);
    setIsUsingUploadedData(false);
  };

  // Process data when loaded
  useEffect(() => {
    try {
      const followers = followersData ? extractFollowers(followersData) : [];
      const following = followingData ? extractFollowing(followingData, unfollowedData) : [];

      const rawPending = pendingData ? extractPendingRequests(pendingData) : [];
      const blocked = blockedData ? extractBlockedUsers(blockedData) : [];
      const received = receivedRequestsData ? extractReceivedRequests(receivedRequestsData) : [];
      const searches = searchHistoryData ? extractSearchHistory(searchHistoryData) : [];
      const ads = adsViewedData ? extractAdsViewed(adsViewedData) : [];
      const logins = loginActivityData ? extractLoginActivity(loginActivityData) : [];

      // Extract unfollowed usernames for filtering
      const unfollowedUsernames = new Set();
      if (unfollowedData) {
        const parsedUnfollowed = extractUnfollowed(unfollowedData);
        parsedUnfollowed.forEach((user) => {
          if (user.username) {
            unfollowedUsernames.add(user.username.toLowerCase().trim());
          }
        });
      }

      // Create set of following usernames for filtering
      const followingUsernames = new Set(
        following.map(f => f.username.toLowerCase().trim())
      );

      // Filter pending requests: exclude those in unfollowed list AND those already followed
      const actualPending = rawPending.filter((request) => {
        const username = request.username.toLowerCase().trim();
        return !unfollowedUsernames.has(username) && !followingUsernames.has(username);
      });

      setPendingRequests(actualPending);
      setBlockedUsers(blocked);
      setReceivedRequests(received);
      setSearchHistory(searches);
      setAdsViewed(ads);
      setLoginActivity(logins);
      findUniqueRelationships(followers, following);
      detectOwnerProfile(followersData, followingData);
    } catch (error) {
      setDataError(error.message);
    }
  }, [followersData, followingData, pendingData, unfollowedData, blockedData, receivedRequestsData, searchHistoryData, adsViewedData, loginActivityData]);

  // Detect owner profile dynamically
  const detectOwnerProfile = (followers, following) => {
    const findUsernameInTitle = (data) => {
      if (!data) return null;
      if (Array.isArray(data)) {
        for (const item of data) {
          if (item.title && (item.title.includes("'s followers") || item.title.includes("'s following"))) {
            return item.title.replace("'s followers", "").replace("'s following", "").trim();
          }
        }
      } else if (typeof data === 'object') {
        for (const key of Object.keys(data)) {
          if (Array.isArray(data[key])) {
            const username = findUsernameInTitle(data[key]);
            if (username) return username;
          }
        }
      }
      return null;
    };

    const username = findUsernameInTitle(followers) || findUsernameInTitle(following);
    if (username) {
      setOwnerProfile({
        username,
        profileUrl: `https://www.instagram.com/${username}/`
      });
    }
  };

  // Polymorphic extraction helpers
  const getFromLabelValues = (labelValues) => {
    let username = '';
    let href = '';
    let name = '';
    if (Array.isArray(labelValues)) {
      labelValues.forEach(lbl => {
        if (lbl.label === 'Username') username = lbl.value;
        if (lbl.label === 'URL') href = lbl.value;
        if (lbl.label === 'Name') name = lbl.value;
      });
    }
    return { username, href, name };
  };

  const extractFollowers = (data) => {
    if (!data) return [];
    let list = [];
    if (data.relationships_followers && Array.isArray(data.relationships_followers)) {
      list = data.relationships_followers;
    } else if (Array.isArray(data)) {
      list = data;
    }

    const followers = [];
    list.forEach((item) => {
      if (item.string_list_data && Array.isArray(item.string_list_data)) {
        item.string_list_data.forEach((user) => {
          let username = user.value || item.title;
          if (!username && user.href) {
            const parts = user.href.replace(/\/$/, '').split('/');
            username = parts[parts.length - 1];
          }
          if (username) {
            followers.push({
              username: username,
              href: user.href || `https://www.instagram.com/${username}/`,
              timestamp: user.timestamp ? new Date(user.timestamp * 1000) : null,
              isPrivate: item.title && item.title.includes('Private'),
              isVerified: item.title && item.title.includes('Verified')
            });
          }
        });
      } else if (item.label_values && Array.isArray(item.label_values)) {
        const userObj = getFromLabelValues(item.label_values);
        if (userObj.username) {
          followers.push({
            username: userObj.username,
            href: userObj.href || `https://www.instagram.com/${userObj.username}/`,
            timestamp: item.timestamp ? new Date(item.timestamp * 1000) : null,
            isPrivate: false,
            isVerified: false
          });
        }
      } else if (item.value) {
        followers.push({
          username: item.value,
          href: item.href || `https://www.instagram.com/${item.value}/`,
          timestamp: item.timestamp ? new Date(item.timestamp * 1000) : null,
          isPrivate: false,
          isVerified: false
        });
      } else if (item.title) {
        followers.push({
          username: item.title,
          href: `https://www.instagram.com/${item.title}/`,
          timestamp: item.timestamp ? new Date(item.timestamp * 1000) : null,
          isPrivate: false,
          isVerified: false
        });
      }
    });
    return followers;
  };

  const extractFollowing = (data, unfollowedData) => {
    if (!data) return [];

    // Extract unfollowed usernames to filter them out
    const unfollowedUsernames = new Set();
    if (unfollowedData) {
      const parsedUnfollowed = extractUnfollowed(unfollowedData);
      parsedUnfollowed.forEach(user => {
        if (user.username) {
          unfollowedUsernames.add(user.username.toLowerCase().trim());
        }
      });
    }

    let rawFollowing = [];
    if (data.relationships_following && Array.isArray(data.relationships_following)) {
      rawFollowing = data.relationships_following;
    } else if (Array.isArray(data)) {
      rawFollowing = data;
    }

    const following = [];
    rawFollowing.forEach((item) => {
      let username = '';
      let href = '';
      let timestamp = null;

      if (item.string_list_data && Array.isArray(item.string_list_data) && item.string_list_data.length > 0) {
        const userData = item.string_list_data[0];
        username = userData.value || item.title;
        href = userData.href || `https://www.instagram.com/${username}/`;
        timestamp = userData.timestamp ? new Date(userData.timestamp * 1000) : null;
        if (!username && userData.href) {
          const parts = userData.href.replace(/\/$/, '').split('/');
          username = parts[parts.length - 1];
        }
      } else if (item.label_values && Array.isArray(item.label_values)) {
        const userObj = getFromLabelValues(item.label_values);
        username = userObj.username;
        href = userObj.href;
        timestamp = item.timestamp ? new Date(item.timestamp * 1000) : null;
      } else if (item.value) {
        username = item.value;
        href = item.href || `https://www.instagram.com/${username}/`;
        timestamp = item.timestamp ? new Date(item.timestamp * 1000) : null;
      } else if (item.title) {
        username = item.title;
        href = `https://www.instagram.com/${username}/`;
        timestamp = item.timestamp ? new Date(item.timestamp * 1000) : null;
      }

      if (!username || username === 'Instagram User') {
        return;
      }

      const cleanUsername = username.toLowerCase().trim();
      if (unfollowedUsernames.has(cleanUsername)) {
        return;
      }

      // Skip ghost users
      const GHOST_USERS = new Set([
        '_narendra1_1',
        'chaityashah198',
        'armylo38',
        'themeetz'
      ]);
      if (GHOST_USERS.has(cleanUsername)) {
        return;
      }

      following.push({
        username: username,
        href: href.startsWith('http') ? href : `https://www.instagram.com/${username}/`,
        timestamp: timestamp,
        isPrivate: false,
        isVerified: false
      });
    });

    return following;
  };

  const extractUnfollowed = (data) => {
    if (!data) return [];
    let list = [];
    if (data.relationships_unfollowed_users && Array.isArray(data.relationships_unfollowed_users)) {
      list = data.relationships_unfollowed_users;
    } else if (Array.isArray(data)) {
      list = data;
    } else if (data.label_values) {
      list = [data]; // Single object
    } else if (typeof data === 'object') {
      const userObj = getFromLabelValues(data.label_values);
      if (userObj.username) {
        return [{
          username: userObj.username,
          href: userObj.href || `https://www.instagram.com/${userObj.username}/`,
          timestamp: data.timestamp ? new Date(data.timestamp * 1000) : null
        }];
      }
    }

    const unfollowed = [];
    list.forEach(item => {
      let username = '';
      let href = '';
      let timestamp = null;

      if (item.string_list_data && Array.isArray(item.string_list_data)) {
        item.string_list_data.forEach(user => {
          let userVal = user.value || item.title;
          if (!userVal && user.href) {
            const parts = user.href.replace(/\/$/, '').split('/');
            userVal = parts[parts.length - 1];
          }
          if (userVal) {
            unfollowed.push({
              username: userVal,
              href: user.href || `https://www.instagram.com/${userVal}/`,
              timestamp: user.timestamp ? new Date(user.timestamp * 1000) : null
            });
          }
        });
      } else if (item.label_values && Array.isArray(item.label_values)) {
        const userObj = getFromLabelValues(item.label_values);
        username = userObj.username;
        href = userObj.href;
        timestamp = item.timestamp ? new Date(item.timestamp * 1000) : null;
        if (username) {
          unfollowed.push({ username, href, timestamp });
        }
      } else if (item.value) {
        username = item.value;
        href = item.href || `https://www.instagram.com/${username}/`;
        timestamp = item.timestamp ? new Date(item.timestamp * 1000) : null;
        unfollowed.push({ username, href, timestamp });
      } else if (item.title) {
        username = item.title;
        href = `https://www.instagram.com/${username}/`;
        timestamp = item.timestamp ? new Date(item.timestamp * 1000) : null;
        unfollowed.push({ username, href, timestamp });
      }
    });
    return unfollowed;
  };

  const extractPendingRequests = (data) => {
    if (!data) return [];
    let list = [];
    if (data.relationships_permanent_follow_requests && Array.isArray(data.relationships_permanent_follow_requests)) {
      list = data.relationships_permanent_follow_requests;
    } else if (Array.isArray(data)) {
      list = data;
    } else if (data.label_values) {
      list = [data];
    }

    const pending = [];
    list.forEach((item) => {
      if (item.string_list_data && Array.isArray(item.string_list_data)) {
        item.string_list_data.forEach((user) => {
          let username = user.value || item.title;
          if (!username && user.href) {
            const parts = user.href.replace(/\/$/, '').split('/');
            username = parts[parts.length - 1];
          }
          if (username) {
            pending.push({
              username: username,
              href: user.href || `https://www.instagram.com/${username}/`,
              timestamp: user.timestamp ? new Date(user.timestamp * 1000) : null
            });
          }
        });
      } else if (item.label_values && Array.isArray(item.label_values)) {
        const userObj = getFromLabelValues(item.label_values);
        if (userObj.username) {
          pending.push({
            username: userObj.username,
            href: userObj.href || `https://www.instagram.com/${userObj.username}/`,
            timestamp: item.timestamp ? new Date(item.timestamp * 1000) : null
          });
        }
      } else if (item.value) {
        pending.push({
          username: item.value,
          href: item.href || `https://www.instagram.com/${item.value}/`,
          timestamp: item.timestamp ? new Date(item.timestamp * 1000) : null
        });
      } else if (item.title) {
        pending.push({
          username: item.title,
          href: `https://www.instagram.com/${item.title}/`,
          timestamp: item.timestamp ? new Date(item.timestamp * 1000) : null
        });
      }
    });
    return pending;
  };

  const extractBlockedUsers = (data) => {
    if (!data) return [];
    let list = [];
    if (data.relationships_blocked_users && Array.isArray(data.relationships_blocked_users)) {
      list = data.relationships_blocked_users;
    } else if (Array.isArray(data)) {
      list = data;
    }

    const blocked = [];
    list.forEach((item) => {
      if (item.string_list_data && Array.isArray(item.string_list_data)) {
        item.string_list_data.forEach((user) => {
          let username = user.value || item.title;
          if (!username && user.href) {
            const parts = user.href.replace(/\/$/, '').split('/');
            username = parts[parts.length - 1];
          }
          if (username) {
            blocked.push({
              username: username,
              href: user.href || `https://www.instagram.com/${username}/`,
              timestamp: user.timestamp ? new Date(user.timestamp * 1000) : null
            });
          }
        });
      } else if (item.label_values && Array.isArray(item.label_values)) {
        const userObj = getFromLabelValues(item.label_values);
        if (userObj.username) {
          blocked.push({
            username: userObj.username,
            href: userObj.href || `https://www.instagram.com/${userObj.username}/`,
            timestamp: item.timestamp ? new Date(item.timestamp * 1000) : null
          });
        }
      } else if (item.value) {
        blocked.push({
          username: item.value,
          href: item.href || `https://www.instagram.com/${item.value}/`,
          timestamp: item.timestamp ? new Date(item.timestamp * 1000) : null
        });
      } else if (item.title) {
        blocked.push({
          username: item.title,
          href: `https://www.instagram.com/${item.title}/`,
          timestamp: item.timestamp ? new Date(item.timestamp * 1000) : null
        });
      }
    });
    return blocked;
  };

  const extractReceivedRequests = (data) => {
    if (!data) return [];
    let list = [];
    if (data.relationships_follow_requests_received && Array.isArray(data.relationships_follow_requests_received)) {
      list = data.relationships_follow_requests_received;
    } else if (Array.isArray(data)) {
      list = data;
    }

    const received = [];
    list.forEach((item) => {
      if (item.string_list_data && Array.isArray(item.string_list_data)) {
        item.string_list_data.forEach((user) => {
          let username = user.value || item.title;
          if (!username && user.href) {
            const parts = user.href.replace(/\/$/, '').split('/');
            username = parts[parts.length - 1];
          }
          if (username) {
            received.push({
              username: username,
              href: user.href || `https://www.instagram.com/${username}/`,
              timestamp: user.timestamp ? new Date(user.timestamp * 1000) : null
            });
          }
        });
      } else if (item.label_values && Array.isArray(item.label_values)) {
        const userObj = getFromLabelValues(item.label_values);
        if (userObj.username) {
          received.push({
            username: userObj.username,
            href: userObj.href || `https://www.instagram.com/${userObj.username}/`,
            timestamp: item.timestamp ? new Date(item.timestamp * 1000) : null
          });
        }
      } else if (item.value) {
        received.push({
          username: item.value,
          href: item.href || `https://www.instagram.com/${item.value}/`,
          timestamp: item.timestamp ? new Date(item.timestamp * 1000) : null
        });
      } else if (item.title) {
        received.push({
          username: item.title,
          href: `https://www.instagram.com/${item.title}/`,
          timestamp: item.timestamp ? new Date(item.timestamp * 1000) : null
        });
      }
    });
    return received;
  };

  const extractSearchHistory = (data) => {
    if (!data) return [];
    let list = [];
    if (data.searches_user && Array.isArray(data.searches_user)) {
      list = data.searches_user;
    } else if (Array.isArray(data)) {
      list = data;
    }

    const searches = [];
    list.forEach((item) => {
      if (item.string_map_data) {
        const searchTerm = item.string_map_data['Search']?.value || '';
        const timeObj = item.string_map_data['Time'];
        const ts = timeObj ? (timeObj.timestamp ? new Date(timeObj.timestamp * 1000) : null) : null;
        if (searchTerm) {
          searches.push({ title: searchTerm, timestamp: ts });
        }
      } else if (item.title) {
        const ts = item.string_list_data && item.string_list_data[0] ? new Date(item.string_list_data[0].timestamp * 1000) : null;
        searches.push({ title: item.title, timestamp: ts });
      }
    });
    return searches;
  };

  const extractAdsViewed = (data) => {
    if (!data) return [];
    let list = [];
    if (data.impressions_history_ads_seen && Array.isArray(data.impressions_history_ads_seen)) {
      list = data.impressions_history_ads_seen;
    } else if (Array.isArray(data)) {
      list = data;
    }

    const ads = [];
    list.forEach((item) => {
      if (item.string_map_data) {
        const author = item.string_map_data['Author']?.value || '';
        const timeObj = item.string_map_data['Time'];
        const ts = timeObj ? (timeObj.timestamp ? new Date(timeObj.timestamp * 1000) : null) : null;
        if (author) {
          ads.push({ author, timestamp: ts });
        }
      } else if (item.author) {
        ads.push({ author: item.author, timestamp: item.timestamp ? new Date(item.timestamp * 1000) : null });
      }
    });
    return ads;
  };

  const extractLoginActivity = (data) => {
    if (!data) return [];
    let list = [];
    if (data.account_history_login_history && Array.isArray(data.account_history_login_history)) {
      list = data.account_history_login_history;
    } else if (Array.isArray(data)) {
      list = data;
    }

    const logins = [];
    list.forEach((item) => {
      if (item.string_map_data) {
        logins.push({
          cookie: item.string_map_data['Cookie']?.value || 'Unknown',
          ip: item.string_map_data['IP Address']?.value || 'Unknown',
          userAgent: item.string_map_data['User Agent']?.value || 'Unknown',
          timestamp: item.string_map_data['Time'] ? new Date(item.string_map_data['Time'].timestamp * 1000) : null
        });
      } else if (item.ip) {
        logins.push({
          cookie: item.cookie || 'Unknown',
          ip: item.ip,
          userAgent: item.userAgent || 'Unknown',
          timestamp: item.timestamp ? new Date(item.timestamp * 1000) : null
        });
      }
    });
    return logins;
  };

  const extractComments = (data) => {
    if (!data) return [];
    let list = [];
    if (data.comments_media_comments && Array.isArray(data.comments_media_comments)) {
      list = data.comments_media_comments;
    } else if (Array.isArray(data)) {
      list = data;
    } else if (typeof data === 'object') {
      for (const k of Object.keys(data)) {
        if (Array.isArray(data[k])) {
          list = data[k];
          break;
        }
      }
    }

    const comments = [];
    list.forEach(item => {
      let text = '';
      let postOwner = '';
      let timestamp = null;
      let postUrl = '';

      if (item.title) {
        if (item.title.match(/^\d{4}-\d{2}-\d{2}/)) {
          timestamp = new Date(item.title);
        } else {
          postOwner = item.title;
        }
      }
      
      if (item.string_list_data && Array.isArray(item.string_list_data) && item.string_list_data[0]) {
        const commentData = item.string_list_data[0];
        text = commentData.value || '';
        postUrl = commentData.href || '';
        timestamp = commentData.timestamp ? new Date(commentData.timestamp * 1000) : timestamp;
      }

      comments.push({
        text,
        postOwner: postOwner || 'Instagram User',
        postUrl,
        timestamp
      });
    });
    return comments;
  };

  const extractContacts = (data) => {
    if (!data) return [];
    let list = [];
    if (data.contacts_contact_info && Array.isArray(data.contacts_contact_info)) {
      list = data.contacts_contact_info;
    } else if (Array.isArray(data)) {
      list = data;
    } else if (typeof data === 'object') {
      for (const k of Object.keys(data)) {
        if (Array.isArray(data[k])) {
          list = data[k];
          break;
        }
      }
    }

    const contacts = [];
    list.forEach(item => {
      let name = item.title || 'Unknown Contact';
      let contactDetails = '';
      if (item.string_list_data && Array.isArray(item.string_list_data) && item.string_list_data[0]) {
        contactDetails = item.string_list_data[0].value || '';
      }
      contacts.push({ name, contactDetails });
    });
    return contacts;
  };

  // Find non-reciprocal relationships
  const findUniqueRelationships = (followers, following) => {

    // Create username sets for efficient lookup (case-insensitive and trimmed)
    const followerUsernames = new Set(
      followers.map(f => f.username.toLowerCase().trim())
    );
    const followingUsernames = new Set(
      following.map(f => f.username.toLowerCase().trim())
    );


    // Debug: Show sample of sets

    // You Don't Follow Back: People who are in FOLLOWERS but NOT in FOLLOWING
    // These are people who follow you, but you haven't followed them back
    const youDontFollowBack = followers.filter((follower) => {
      const username = follower.username.toLowerCase().trim();
      // Check if this follower is NOT in your following list
      return !followingUsernames.has(username);
    });
    setYouDontFollowBack(youDontFollowBack);

    // People you follow who don't follow you back  
    // (They are in following but NOT in followers)
    const notFollowingBack = following.filter(
      (follow) => !followerUsernames.has(follow.username.toLowerCase().trim())
    );
    setNotFollowingBack(notFollowingBack);


    // Enhanced debugging: Check first 20 people you follow
    following.slice(0, 20).forEach((person, idx) => {
      const username = person.username.toLowerCase().trim();
      const isFollowingBack = followerUsernames.has(username);
    });

    // Cross-check: Sample followers to see if they're in following
    followers.slice(0, 10).forEach((person, idx) => {
      const username = person.username.toLowerCase().trim();
      const youFollowThem = followingUsernames.has(username);
    });
  };

  // Toggle dark mode
  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    document.body.classList.toggle('dark-mode');
  };

  // Format date
  const formatDate = (date) => {
    if (!date) return 'N/A';
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Calculate time since follow
  const timeSinceFollow = (date) => {
    if (!date) return 'N/A';
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days < 1) return 'Today';
    if (days < 30) return `${days} day${days !== 1 ? 's' : ''} ago`;
    if (days < 365) {
      const months = Math.floor(days / 30);
      return `${months} month${months !== 1 ? 's' : ''} ago`;
    }
    const years = Math.floor(days / 365);
    return `${years} year${years !== 1 ? 's' : ''} ago`;
  };

  // Set dark mode based on preference
  useEffect(() => {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setDarkMode(true);
      document.body.classList.add('dark-mode');
    }
  }, []);

  if (isLoading) {
    return (
      <div className={`app-container ${darkMode ? 'dark-mode' : ''}`}>
        <div className="loading-screen">
          <div className="loading-card">
            <div className="loading-logo-container">
              <FaInstagram className="loading-logo-icon animated" />
            </div>
            <div className="loading-spinner-container">
              <div className="loading-spinner-outer">
                <div className="loading-spinner-inner"></div>
              </div>
            </div>
            <p className="loading-text">{loadingMessage}</p>
          </div>
        </div>
      </div>
    );
  }

  if (dataError) {
    return (
      <div className={`app-container ${darkMode ? 'dark-mode' : ''}`}>
        <header className="app-header">
          <div className="header-content">
            <div className="logo-container">
              <FaInstagram className="logo-icon" />
              <h1>Instagram Connections Analyzer</h1>
            </div>
            <a href="https://mintkit.onrender.com/" target="_blank" rel="noopener noreferrer" className="nav-tab-btn">
              ToolTrove ↗
            </a>
          </div>
        </header>
        <div className="error-message">
          <FaExclamationTriangle className="error-icon" />
          <h2>Data Not Found</h2>
          <p>Please make sure you've added your Instagram data:</p>
          <ol className="instructions">
            <li>Put your JSON files in: <code>src/assets/followers_and_following/</code></li>
            <li>Place below files in above directory:
              <ul>
                <li><code>followers_1.json</code></li>
                <li><code>following.json</code></li>
              </ul>
            </li>
            <li>Refresh/Restart the app</li>
          </ol>
          <p>Get your data from Instagram Settings → Account Center → Information and Data → Download Data</p>
        </div>
      </div>
    );
  }

  const followers = extractFollowers(followersData);
  const following = extractFollowing(followingData, unfollowedData);
  const comments = extractComments(commentsData);
  const contacts = extractContacts(contactsData);

  // Filtered lists based on search query
  const filteredFollowers = followers.filter(user => user.username.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredFollowing = following.filter(user => user.username.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredNotFollowingBack = notFollowingBack.filter(user => user.username.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredYouDontFollowBack = youDontFollowBack.filter(user => user.username.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredPending = pendingRequests.filter(user => user.username.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredBlocked = blockedUsers.filter(user => user.username.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredReceived = receivedRequests.filter(user => user.username.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredSearch = searchHistory.filter(item => item.title.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredAds = adsViewed.filter(item => item.author.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredLogins = loginActivity.filter(item =>
    item.ip.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.userAgent.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const filteredComments = comments.filter(item =>
    item.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.postOwner.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const filteredContacts = contacts.filter(item =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.contactDetails.toLowerCase().includes(searchQuery.toLowerCase())
  );
  return (
    <div className={`app-container ${darkMode ? 'dark-mode' : ''}`}>
      <header className="app-header">
        <div className="header-content">
          <div className="logo-container">
            <FaInstagram className="logo-icon" />
            <h1>InstaMint</h1>
          </div>

          <nav className="header-nav">
            <button
              onClick={() => setActiveTab('analyzer')}
              className={`nav-tab-btn ${activeTab === 'analyzer' ? 'active' : ''}`}
            >
              Analyzer
            </button>
            <button
              onClick={() => setActiveTab('summary')}
              className={`nav-tab-btn ${activeTab === 'summary' ? 'active' : ''}`}
            >
              Engagement Hub
            </button>
            <button
              onClick={() => setActiveTab('creator')}
              className={`nav-tab-btn ${activeTab === 'creator' ? 'active' : ''}`}
            >
              Creator Studio
            </button>
            <button
              onClick={() => setActiveTab('apps')}
              className={`nav-tab-btn ${activeTab === 'apps' ? 'active' : ''}`}
            >
              Recommended Apps
            </button>
            <a className="nav-tab-btn" href="/privacy.html">
              Privacy Policy
            </a>
            <a className="nav-tab-btn" href="https://mintkit.onrender.com/" target="_blank" rel="noopener noreferrer">
              ToolTrove ↗
            </a>
          </nav>

          <div className="header-right">
            {ownerProfile && (
              <a
                href={ownerProfile.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="owner-profile-link"
              >
                <FaLink /> {ownerProfile.username}
              </a>
            )}
            <button onClick={toggleDarkMode} className="theme-toggle">
              {darkMode ? <FaSun /> : <FaMoon />}
            </button>
          </div>
        </div>
      </header>      <div className="dashboard-container">
        {/* Top AdBanner temporarily disabled
        <AdBanner
          client={import.meta.env.VITE_ADSENSE_CLIENT_ID}
          slot={import.meta.env.VITE_ADSENSE_TOP_SLOT}
          mode={darkMode ? 'dark' : 'light'}
        />
        */}

        {activeTab === 'analyzer' && (
          <>
            {/* Drop Zone / Upload Section */}
            <div className="upload-container">
              {followers.length === 0 && following.length === 0 ? (
                <div className="uploader-grid-layout">
                  {/* Left Column: Drop Zone */}
                  <div
                    className="drop-zone large-drop-zone"
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                  >
                    <div className="drop-zone-content">
                      <FaUpload className="upload-arrow-icon" />
                      <h2>Import Instagram Export</h2>
                      <p className="upload-description">
                        Drag & drop your unzipped folder or select your JSON files directly.
                      </p>
                      <div className="upload-actions">
                        <label htmlFor="folder-upload" className="upload-btn primary-btn">
                          Select Instagram Folder
                        </label>
                        <input
                          type="file"
                          id="folder-upload"
                          webkitdirectory="true"
                          directory="true"
                          multiple
                          onChange={handleFolderUpload}
                          className="hidden-file-input"
                        />

                        <label htmlFor="files-upload" className="upload-btn secondary-btn">
                          Select JSON Files
                        </label>
                        <input
                          type="file"
                          id="files-upload"
                          accept=".json"
                          multiple
                          onChange={handleFolderUpload}
                          className="hidden-file-input"
                        />

                        <button onClick={loadDefaultData} className="upload-btn secondary-btn">
                          Load Demo Data
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Step-by-Step Instructions */}
                  <div className="instructions-guide-card">
                    <h3><FaExclamationTriangle style={{ color: '#818cf8', marginRight: '10px' }} /> Quick Setup Guide</h3>
                    <div className="guide-steps">
                      <div className="guide-step">
                        <span className="step-number">1</span>
                        <div className="step-text">
                          <strong>Request Download:</strong> Open Instagram, navigate to <em>Settings & Activity &rarr; Account Center &rarr; Your Information and Data &rarr; Export Your Information &rarr; Create Export</em>.
                        </div>
                      </div>
                      <div className="guide-step">
                        <span className="step-number">2</span>
                        <div className="step-text">
                          <strong>Filter Data Types:</strong> Choose <em>"Customise Information"</em> and select ONLY <strong>Followers and following</strong> - <em>"Inside the Connections Section"</em> (this generates the file in minutes rather than hours/days).
                        </div>
                      </div>
                      <div className="guide-step">
                        <span className="step-number">3</span>
                        <div className="step-text">
                          <strong>Choose Date Format:</strong> Choose the Date range as <strong>You want to track from</strong> (mandatory).
                        </div>
                      </div>
                      <div className="guide-step">
                        <span className="step-number">4</span>
                        <div className="step-text">
                          <strong>Choose JSON Format:</strong> Save the export format to <strong>JSON</strong> (mandatory), select Media Quality as low, and submit the request.
                        </div>
                      </div>
                      <div className="guide-step">
                        <span className="step-number">5</span>
                        <div className="step-text">
                          <strong>Extract & Import:</strong> Once Meta emails the link, download and unzip the archive. Select or drop the unzipped <code>followers_and_following</code> folder right here!
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="data-status-card">
                  <div className="status-header">
                    <div className="status-title">
                      <span className="live-indicator"></span>
                      <h3>Active Dataset: {isUsingUploadedData ? "Uploaded Profile" : "Default Local Data"}</h3>
                    </div>
                    <button className="reset-data-btn" onClick={handleResetData}>
                      <FaTrashAlt /> Reset & Upload New Folder
                    </button>
                  </div>
                  <div className="file-status-grid">
                    <div className={`status-pill ${followers.length > 0 ? 'active' : ''}`}>
                      Followers: {followers.length > 0 ? `${followers.length} users` : 'Not loaded'}
                    </div>
                    <div className={`status-pill ${following.length > 0 ? 'active' : ''}`}>
                      Following: {following.length > 0 ? `${following.length} users` : 'Not loaded'}
                    </div>
                    <div className={`status-pill ${pendingRequests.length > 0 ? 'active' : ''}`}>
                      Pending: {pendingRequests.length > 0 ? `${pendingRequests.length} requests` : 'Not loaded'}
                    </div>
                    <div className={`status-pill ${blockedUsers.length > 0 ? 'active' : ''}`}>
                      Blocked: {blockedUsers.length > 0 ? `${blockedUsers.length} profiles` : 'Not loaded'}
                    </div>
                    <div className={`status-pill ${receivedRequests.length > 0 ? 'active' : ''}`}>
                      Received: {receivedRequests.length > 0 ? `${receivedRequests.length} requests` : 'Not loaded'}
                    </div>
                    <div className={`status-pill ${searchHistory.length > 0 ? 'active' : ''}`}>
                      Searches: {searchHistory.length > 0 ? `${searchHistory.length} logs` : 'Not loaded'}
                    </div>
                    <div className={`status-pill ${adsViewed.length > 0 ? 'active' : ''}`}>
                      Ads Seen: {adsViewed.length > 0 ? `${adsViewed.length} ads` : 'Not loaded'}
                    </div>
                     <div className={`status-pill ${loginActivity.length > 0 ? 'active' : ''}`}>
                      Logins: {loginActivity.length > 0 ? `${loginActivity.length} logins` : 'Not loaded'}
                    </div>
                    <div className={`status-pill ${comments.length > 0 ? 'active' : ''}`}>
                      Comments: {comments.length > 0 ? `${comments.length} items` : 'Not loaded'}
                    </div>
                    <div className={`status-pill ${contacts.length > 0 ? 'active' : ''}`}>
                      Synced Contacts: {contacts.length > 0 ? `${contacts.length} contacts` : 'Not loaded'}
                    </div>
                  </div>
                  <div className="data-accuracy-disclaimer">
                    <FaExclamationTriangle className="disclaimer-icon" />
                    <span>
                      <strong>Data Accuracy Notice:</strong> InstaMint processes your local Instagram JSON export offline for 100% privacy. Live verification of deleted pages or real-time unfollows is not possible because we do not connect to Instagram's servers to protect your credentials. The stats reflect the exact status at the time of your export.
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Global Search and Control wrappers */}
            {(followers.length > 0 || following.length > 0) && (
              <>
                <div className="search-control-container">
                  <div className="search-wrapper">
                    <FaSearch className="search-icon-inside" />
                    <input
                      type="text"
                      placeholder="Search usernames, IPs, agents..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="global-search-bar"
                    />
                    {searchQuery && (
                      <button className="clear-search-btn" onClick={() => setSearchQuery('')}>
                        &times;
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* If we have data, show the rest of the dashboard */}
            {(followers.length > 0 || following.length > 0) && (
              <div className="dashboard-content-wrapper">

                {/* Summary Cards */}
                <div className="summary-cards">
                  <div className="summary-card" onClick={() => scrollToSection(followersRef, setShowFollowers)}>
                    <div className="card-icon followers">
                      <FaUserFriends />
                    </div>
                    <div className="card-content">
                      <h3>Followers</h3>
                      <p>{followers.length}</p>
                    </div>
                  </div>
                  <div className="summary-card" onClick={() => scrollToSection(followingRef, setShowFollowing)}>
                    <div className="card-icon following">
                      <FaUserCheck />
                    </div>
                    <div className="card-content">
                      <h3>Following</h3>
                      <p>{following.length}</p>
                    </div>
                  </div>
                  <div className="summary-card" onClick={() => scrollToSection(notFollowingBackRef)}>
                    <div className="card-icon not-following-back">
                      <FaUserTimes />
                    </div>
                    <div className="card-content">
                      <h3>They Don't Follow Back</h3>
                      <p>{notFollowingBack.length}</p>
                    </div>
                  </div>
                  <div className="summary-card" onClick={() => scrollToSection(youDontFollowBackRef)}>
                    <div className="card-icon not-followed-back">
                      <FaUserClock />
                    </div>
                    <div className="card-content">
                      <h3>You Don't Follow Back</h3>
                      <p>{youDontFollowBack.length}</p>
                    </div>
                  </div>
                  <div className="summary-card" onClick={() => scrollToSection(pendingRef, setShowPending)}>
                    <div className="card-icon pending">
                      <FaHourglassHalf />
                    </div>
                    <div className="card-content">
                      <h3>Pending Requests</h3>
                      <p>{pendingRequests.length}</p>
                    </div>
                  </div>
                  <div className="summary-card" onClick={() => scrollToSection(blockedRef, setShowBlocked)}>
                    <div className="card-icon blocked">
                      <FaUserSlash />
                    </div>
                    <div className="card-content">
                      <h3>Blocked</h3>
                      <p>{blockedUsers.length}</p>
                    </div>
                  </div>
                  <div className="summary-card" onClick={() => scrollToSection(receivedRef, setShowReceived)}>
                    <div className="card-icon received">
                      <FaUserPlus />
                    </div>
                    <div className="card-content">
                      <h3>Received Requests</h3>
                      <p>{receivedRequests.length}</p>
                    </div>
                  </div>
                  <div className="summary-card" onClick={() => scrollToSection(searchRef, setShowSearch)}>
                    <div className="card-icon search">
                      <FaUserFriends /> {/* Placeholder icon, maybe change later */}
                    </div>
                    <div className="card-content">
                      <h3>Search History</h3>
                      <p>{searchHistory.length}</p>
                    </div>
                  </div>
                  <div className="summary-card" onClick={() => scrollToSection(adsRef, setShowAds)}>
                    <div className="card-icon ads">
                      <FaExclamationTriangle /> {/* Placeholder icon */}
                    </div>
                    <div className="card-content">
                      <h3>Ads Viewed</h3>
                      <p>{adsViewed.length}</p>
                    </div>
                  </div>
                  <div className="summary-card" onClick={() => scrollToSection(loginRef, setShowLogin)}>
                    <div className="card-icon login">
                      <FaUserCheck /> {/* Placeholder icon */}
                    </div>
                    <div className="card-content">
                      <h3>Login Activity</h3>
                      <p>{loginActivity.length}</p>
                    </div>
                  </div>
                </div>

                {/* Toggle Buttons */}
                <div className="toggle-buttons">
                  <button
                    onClick={() => setShowFollowers(!showFollowers)}
                    className={`toggle-btn ${showFollowers ? 'active' : ''}`}
                  >
                    {showFollowers ? 'Hide' : 'Show'} Followers
                  </button>
                  <button
                    onClick={() => setShowFollowing(!showFollowing)}
                    className={`toggle-btn ${showFollowing ? 'active' : ''}`}
                  >
                    {showFollowing ? 'Hide' : 'Show'} Following
                  </button>
                  <button
                    onClick={() => setShowPending(!showPending)}
                    className={`toggle-btn ${showPending ? 'active' : ''}`}
                  >
                    {showPending ? 'Hide' : 'Show'} Pending Requests
                  </button>
                  <button
                    onClick={() => setShowBlocked(!showBlocked)}
                    className={`toggle-btn ${showBlocked ? 'active' : ''}`}
                  >
                    {showBlocked ? 'Hide' : 'Show'} Blocked
                  </button>
                  <button
                    onClick={() => setShowReceived(!showReceived)}
                    className={`toggle-btn ${showReceived ? 'active' : ''}`}
                  >
                    {showReceived ? 'Hide' : 'Show'} Received Requests
                  </button>
                  <button
                    onClick={() => setShowSearch(!showSearch)}
                    className={`toggle-btn ${showSearch ? 'active' : ''}`}
                  >
                    {showSearch ? 'Hide' : 'Show'} Search History
                  </button>
                  <button
                    onClick={() => setShowAds(!showAds)}
                    className={`toggle-btn ${showAds ? 'active' : ''}`}
                  >
                    {showAds ? 'Hide' : 'Show'} Ads Viewed
                  </button>
                  <button
                    onClick={() => setShowLogin(!showLogin)}
                    className={`toggle-btn ${showLogin ? 'active' : ''}`}
                  >
                    {showLogin ? 'Hide' : 'Show'} Login Activity
                  </button>
                </div>

                {/* Followers Table */}
                {showFollowers && (
                  <div className="table-container" ref={followersRef}>
                    <h2 className="table-title">
                      <FaUserFriends /> Your Followers ({filteredFollowers.length === followers.length ? followers.length : `${filteredFollowers.length} of ${followers.length}`})
                    </h2>
                    {filteredFollowers.length > 0 ? (
                      <div className="table-scroll">
                        <table className="connections-table">
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>Username</th>
                              <th>Status</th>
                              <th>Profile</th>
                              <th>Followed On</th>
                              <th>Duration</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredFollowers.map((user, index) => (
                              <tr key={index}>
                                <td>{index + 1}</td>
                                <td>
                                  <div className="username-cell">
                                    {user.username}
                                    {user.isVerified && <span className="verified-badge">✓</span>}
                                  </div>
                                </td>
                                <td>
                                  {user.isPrivate ? (
                                    <span className="private-badge">Private</span>
                                  ) : (
                                    <span className="public-badge">Public</span>
                                  )}
                                </td>
                                <td>
                                  <a href={user.href} target="_blank" rel="noopener noreferrer" className="profile-link">
                                    Visit Profile
                                  </a>
                                </td>
                                <td>{formatDate(user.timestamp)}</td>
                                <td>{timeSinceFollow(user.timestamp)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="no-results">No matching followers found</p>
                    )}
                  </div>
                )}

                {/* Following Table */}
                {showFollowing && (
                  <div className="table-container" ref={followingRef}>
                    <h2 className="table-title">
                      <FaUserCheck /> Your Following ({filteredFollowing.length === following.length ? following.length : `${filteredFollowing.length} of ${following.length}`})
                    </h2>
                    {filteredFollowing.length > 0 ? (
                      <div className="table-scroll">
                        <table className="connections-table">
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>Username</th>
                              <th>Status</th>
                              <th>Profile</th>
                              <th>Followed On</th>
                              <th>Duration</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredFollowing.map((user, index) => (
                              <tr key={index}>
                                <td>{index + 1}</td>
                                <td>
                                  <div className="username-cell">
                                    {user.username}
                                    {user.isVerified && <span className="verified-badge">✓</span>}
                                  </div>
                                </td>
                                <td>
                                  {user.isPrivate ? (
                                    <span className="private-badge">Private</span>
                                  ) : (
                                    <span className="public-badge">Public</span>
                                  )}
                                </td>
                                <td>
                                  <a href={user.href} target="_blank" rel="noopener noreferrer" className="profile-link">
                                    Visit Profile
                                  </a>
                                </td>
                                <td>{formatDate(user.timestamp)}</td>
                                <td>{timeSinceFollow(user.timestamp)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="no-results">No matching following profiles found</p>
                    )}
                  </div>
                )}

                {/* Pending Requests Table */}
                {showPending && (
                  <div className="table-container highlight-box pending-box" ref={pendingRef}>
                    <h2 className="table-title">
                      <FaHourglassHalf /> Pending Follow Requests ({filteredPending.length === pendingRequests.length ? pendingRequests.length : `${filteredPending.length} of ${pendingRequests.length}`})
                    </h2>
                    {filteredPending.length > 0 ? (
                      <div className="table-scroll">
                        <table className="connections-table">
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>Username</th>
                              <th>Profile</th>
                              <th>Requested On</th>
                              <th>Duration</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredPending.map((user, index) => (
                              <tr key={index}>
                                <td>{index + 1}</td>
                                <td>
                                  <div className="username-cell">
                                    {user.username}
                                  </div>
                                </td>
                                <td>
                                  <a href={user.href} target="_blank" rel="noopener noreferrer" className="profile-link">
                                    Visit Profile
                                  </a>
                                </td>
                                <td>{formatDate(user.timestamp)}</td>
                                <td>{timeSinceFollow(user.timestamp)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="no-results">No matching pending follow requests found</p>
                    )}
                  </div>
                )}

                {/* Blocked Users Table */}
                {showBlocked && (
                  <div className="table-container highlight-box blocked-box" ref={blockedRef}>
                    <h2 className="table-title">
                      <FaUserSlash /> Blocked Users ({filteredBlocked.length === blockedUsers.length ? blockedUsers.length : `${filteredBlocked.length} of ${blockedUsers.length}`})
                    </h2>
                    {filteredBlocked.length > 0 ? (
                      <div className="table-scroll">
                        <table className="connections-table">
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>Username</th>
                              <th>Profile</th>
                              <th>Blocked On</th>
                              <th>Duration</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredBlocked.map((user, index) => (
                              <tr key={index}>
                                <td>{index + 1}</td>
                                <td>
                                  <div className="username-cell">
                                    {user.username}
                                  </div>
                                </td>
                                <td>
                                  <a href={user.href} target="_blank" rel="noopener noreferrer" className="profile-link">
                                    Visit Profile
                                  </a>
                                </td>
                                <td>{formatDate(user.timestamp)}</td>
                                <td>{timeSinceFollow(user.timestamp)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="no-results">No matching blocked users found</p>
                    )}
                  </div>
                )}

                {/* Received Requests Table */}
                {showReceived && (
                  <div className="table-container highlight-box received-box" ref={receivedRef}>
                    <h2 className="table-title">
                      <FaUserPlus /> Received Follow Requests ({filteredReceived.length === receivedRequests.length ? receivedRequests.length : `${filteredReceived.length} of ${receivedRequests.length}`})
                    </h2>
                    {filteredReceived.length > 0 ? (
                      <div className="table-scroll">
                        <table className="connections-table">
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>Username</th>
                              <th>Profile</th>
                              <th>Requested On</th>
                              <th>Duration</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredReceived.map((user, index) => (
                              <tr key={index}>
                                <td>{index + 1}</td>
                                <td>
                                  <div className="username-cell">
                                    {user.username}
                                  </div>
                                </td>
                                <td>
                                  <a href={user.href} target="_blank" rel="noopener noreferrer" className="profile-link">
                                    Visit Profile
                                  </a>
                                </td>
                                <td>{formatDate(user.timestamp)}</td>
                                <td>{timeSinceFollow(user.timestamp)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="no-results">No matching received follow requests found</p>
                    )}
                  </div>
                )}

                {/* Non-reciprocal Relationships - Side by Side */}
                <div className="non-reciprocal-container">
                  {/* You Don't Follow Back */}
                  <div className="table-container highlight-box" ref={youDontFollowBackRef}>
                    <h2 className="table-title">
                      <FaUserClock /> You Don't Follow Back ({filteredYouDontFollowBack.length === youDontFollowBack.length ? youDontFollowBack.length : `${filteredYouDontFollowBack.length} of ${youDontFollowBack.length}`})
                    </h2>
                    {filteredYouDontFollowBack.length > 0 ? (
                      <div className="table-scroll">
                        <table className="connections-table">
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>Username</th>
                              <th>Status</th>
                              <th>Profile</th>
                              <th>Followed On</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredYouDontFollowBack.map((user, index) => (
                              <tr key={index}>
                                <td>{index + 1}</td>
                                <td>
                                  <div className="username-cell">
                                    {user.username}
                                    {user.isVerified && <span className="verified-badge">✓</span>}
                                  </div>
                                </td>
                                <td>
                                  {user.isPrivate ? (
                                    <span className="private-badge">Private</span>
                                  ) : (
                                    <span className="public-badge">Public</span>
                                  )}
                                </td>
                                <td>
                                  <a href={user.href} target="_blank" rel="noopener noreferrer" className="profile-link">
                                    Visit Profile
                                  </a>
                                </td>
                                <td>{formatDate(user.timestamp)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="no-results">No matching profiles found</p>
                    )}
                  </div>

                  {/* They Don't Follow Back */}
                  <div className="table-container highlight-box" ref={notFollowingBackRef}>
                    <h2 className="table-title">
                      <FaUserTimes /> They Don't Follow Back ({filteredNotFollowingBack.length === notFollowingBack.length ? notFollowingBack.length : `${filteredNotFollowingBack.length} of ${notFollowingBack.length}`})
                    </h2>
                    {filteredNotFollowingBack.length > 0 ? (
                      <div className="table-scroll">
                        <table className="connections-table">
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>Username</th>
                              <th>Status</th>
                              <th>Profile</th>
                              <th>Followed On</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredNotFollowingBack.map((user, index) => (
                              <tr key={index}>
                                <td>{index + 1}</td>
                                <td>
                                  <div className="username-cell">
                                    {user.username}
                                    {user.isVerified && <span className="verified-badge">✓</span>}
                                  </div>
                                </td>
                                <td>
                                  {user.isPrivate ? (
                                    <span className="private-badge">Private</span>
                                  ) : (
                                    <span className="public-badge">Public</span>
                                  )}
                                </td>
                                <td>
                                  <a href={user.href} target="_blank" rel="noopener noreferrer" className="profile-link">
                                    Visit Profile
                                  </a>
                                </td>
                                <td>{formatDate(user.timestamp)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="no-results">No matching profiles found</p>
                    )}
                  </div>
                </div>

                {/* Search History Table */}
                {showSearch && (
                  <div className="table-container highlight-box search-box" ref={searchRef}>
                    <h2 className="table-title">
                      <FaUserFriends /> Search History ({filteredSearch.length === searchHistory.length ? searchHistory.length : `${filteredSearch.length} of ${searchHistory.length}`})
                    </h2>
                    {filteredSearch.length > 0 ? (
                      <div className="table-scroll">
                        <table className="connections-table">
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>Search Term</th>
                              <th>Time</th>
                              <th>Duration</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredSearch.map((item, index) => (
                              <tr key={index}>
                                <td>{index + 1}</td>
                                <td>{item.title}</td>
                                <td>{formatDate(item.timestamp)}</td>
                                <td>{timeSinceFollow(item.timestamp)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="no-results">No matching search history logs found</p>
                    )}
                  </div>
                )}

                {/* Ads Viewed Table */}
                {showAds && (
                  <div className="table-container highlight-box ads-box" ref={adsRef}>
                    <h2 className="table-title">
                      <FaExclamationTriangle /> Ads Viewed ({filteredAds.length === adsViewed.length ? adsViewed.length : `${filteredAds.length} of ${adsViewed.length}`})
                    </h2>
                    {filteredAds.length > 0 ? (
                      <div className="table-scroll">
                        <table className="connections-table">
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>Advertiser</th>
                              <th>Time</th>
                              <th>Duration</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredAds.map((item, index) => (
                              <tr key={index}>
                                <td>{index + 1}</td>
                                <td>{item.author}</td>
                                <td>{formatDate(item.timestamp)}</td>
                                <td>{timeSinceFollow(item.timestamp)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="no-results">No matching ads viewing logs found</p>
                    )}
                  </div>
                )}

                {/* Login Activity Table */}
                {showLogin && (
                  <div className="table-container highlight-box login-box" ref={loginRef}>
                    <h2 className="table-title">
                      <FaUserCheck /> Login Activity ({filteredLogins.length === loginActivity.length ? loginActivity.length : `${filteredLogins.length} of ${loginActivity.length}`})
                    </h2>
                    {filteredLogins.length > 0 ? (
                      <div className="table-scroll">
                        <table className="connections-table">
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>IP Address</th>
                              <th>User Agent</th>
                              <th>Time</th>
                              <th>Duration</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredLogins.map((item, index) => (
                              <tr key={index}>
                                <td>{index + 1}</td>
                                <td>{item.ip}</td>
                                <td>
                                  <div className="user-agent-cell" title={item.userAgent}>
                                    {item.userAgent.substring(0, 50)}...
                                  </div>
                                </td>
                                <td>{formatDate(item.timestamp)}</td>
                                <td>{timeSinceFollow(item.timestamp)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="no-results">No matching login activity logs found</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {activeTab === 'summary' && (
          <div className="dashboard-content-wrapper summary-tab-content">
            {comments.length === 0 && contacts.length === 0 ? (
              <div className="empty-state-card" style={{ padding: '4rem 2rem', textAlignment: 'center' }}>
                <FaHourglassHalf className="empty-state-icon" style={{ fontSize: '3rem', color: 'var(--text-secondary)', marginBottom: '1.5rem', animation: 'spin 3s linear infinite' }} />
                <h3 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '1rem' }}>No Engagement Data Loaded</h3>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                  To view your comments and contacts list, please import the respective JSON files from your Instagram export folder:
                </p>
                <div style={{ maxWidth: '480px', margin: '0 auto', textAlign: 'left', background: 'var(--glass-bg)', padding: '1.5rem 2rem', borderRadius: '16px', border: '1px solid var(--glass-border)' }}>
                  <ul className="guidelines-list" style={{ listStyleType: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <li style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--primary-gradient)' }}></span>
                      <span><strong>Post Comments</strong>: <code>comments/post_comments_1.json</code></span>
                    </li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--success-gradient)' }}></span>
                      <span><strong>Synced Contacts</strong>: <code>contacts/connections.json</code></span>
                    </li>
                  </ul>
                </div>
              </div>
            ) : (
              <>
                {/* Stats Summary Cards */}
                <div className="summary-cards">
                  <div className="summary-card">
                    <div className="card-icon search" style={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' }}>
                      <FaInstagram />
                    </div>
                    <div className="card-content">
                      <h3>Total Comments Made</h3>
                      <p>{comments.length}</p>
                    </div>
                  </div>
                  <div className="summary-card">
                    <div className="card-icon login" style={{ background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)' }}>
                      <FaUserPlus />
                    </div>
                    <div className="card-content">
                      <h3>Synced Contacts</h3>
                      <p>{contacts.length}</p>
                    </div>
                  </div>
                </div>

                {/* Most Commented Grid */}
                {comments.length > 0 && (
                  <div className="table-container highlight-box search-box" style={{ marginBottom: '2.5rem' }}>
                    <h3 className="table-title">🔥 Top Commented Accounts</h3>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                      These are the profiles you comment on the most.
                    </p>
                    <div className="most-commented-list">
                      {(() => {
                        const counts = {};
                        comments.forEach(c => {
                          if (c.postOwner) {
                            counts[c.postOwner] = (counts[c.postOwner] || 0) + 1;
                          }
                        });
                        const topCommented = Object.entries(counts)
                          .map(([username, count]) => ({ username, count }))
                          .sort((a, b) => b.count - a.count)
                          .slice(0, 5);

                        return topCommented.length > 0 ? (
                          <div className="top-interactors-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                            {topCommented.map((item, index) => (
                              <div key={index} className="interactor-card" style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 18px', background: 'var(--glass-bg)', borderRadius: '12px', border: '1px solid var(--glass-border)' }}>
                                <span className="rank-badge" style={{ fontWeight: '800', background: 'var(--primary-gradient)', webkitBackgroundClip: 'text', webkitTextFillColor: 'transparent' }}>#{index + 1}</span>
                                <div className="interactor-info" style={{ display: 'flex', flexDirection: 'column' }}>
                                  <span className="interactor-name" style={{ fontWeight: '600', color: 'var(--text-main)' }}>{item.username}</span>
                                  <span className="interactor-count" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{item.count} comment{item.count > 1 ? 's' : ''}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="no-results">No comment frequencies detected.</p>
                        );
                      })()}
                    </div>
                  </div>
                )}

                {/* Comments Table */}
                {comments.length > 0 && (
                  <div className="table-container highlight-box" style={{ marginBottom: '2.5rem' }}>
                    <h3 className="table-title">💬 Post Comments History</h3>
                    <div className="table-scroll">
                      {filteredComments.length > 0 ? (
                        <table className="connections-table">
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>Account</th>
                              <th>Comment Text</th>
                              <th>Date</th>
                              <th>Post Link</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredComments.map((item, index) => (
                              <tr key={index}>
                                <td>{index + 1}</td>
                                <td className="username-cell">{item.postOwner}</td>
                                <td style={{ maxWidth: '400px', wordBreak: 'break-word' }}>"{item.text}"</td>
                                <td>{formatDate(item.timestamp)}</td>
                                <td>
                                  {item.postUrl ? (
                                    <a
                                      href={item.postUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="profile-link"
                                    >
                                      View Post
                                    </a>
                                  ) : (
                                    <span style={{ color: 'var(--text-secondary)' }}>N/A</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      ) : (
                        <p className="no-results">No comments match search query</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Contacts Table */}
                {contacts.length > 0 && (
                  <div className="table-container highlight-box received-box" style={{ marginBottom: '2.5rem' }}>
                    <h3 className="table-title">📞 Synced Device Contacts</h3>
                    <div className="table-scroll">
                      {filteredContacts.length > 0 ? (
                        <table className="connections-table">
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>Contact Name</th>
                              <th>Contact Information</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredContacts.map((item, index) => (
                              <tr key={index}>
                                <td>{index + 1}</td>
                                <td style={{ fontWeight: '600' }}>{item.name}</td>
                                <td>{item.contactDetails || <span style={{ color: 'var(--text-secondary)' }}>No Info</span>}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      ) : (
                        <p className="no-results">No contacts match search query</p>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === 'creator' && <InstaCreatorStudio />}
        {activeTab === 'apps' && <DeveloperApps />}
        {activeTab === 'privacy' && <PrivacyPolicy />}

        {/* Bottom AdBanner temporarily disabled
        <AdBanner
          client={import.meta.env.VITE_ADSENSE_CLIENT_ID}
          slot={import.meta.env.VITE_ADSENSE_BOTTOM_SLOT}
          mode={darkMode ? 'dark' : 'light'}
        />
        */}
      </div>

      {/* SponsorCard & DonateCard temporarily disabled
      <div className="mint-container" style={{ paddingBottom: 26 }}>
        <div className="mint-grid">
          <SponsorCard
            title="Reach an audience that cares about privacy"
            description="InstaMint users are reviewing their own social data. A privacy, security or creator-tool sponsor fits naturally here."
            cta="Ask about placement"
          />
          <DonateCard />
        </div>
      </div>
      */}

      <ToolGuide
        id="guide"
        eyebrow="Instagram export guide"
        title="How to read your Instagram export without giving away your data"
        intro="InstaMint turns an official Instagram data export into readable lists. This guide covers how to request the export, what each list means and why local parsing matters."
        sections={GUIDE_SECTIONS}
        faqs={GUIDE_FAQS}
        related={[
          { label: 'PassGen password generator', href: 'https://passgen-tools.vercel.app/' },
          { label: 'Image Studio', href: 'https://image-editor-studio.netlify.app/' },
          { label: 'DevMint developer tools', href: 'https://devmint-tools.vercel.app/' },
        ]}
      />

      <MintFooter
        brand="InstaMint"
        description="A private Instagram export analyzer for unfollowers, pending requests and activity. Files stay in your browser."
      />

      <footer className="app-footer">
        <div className="footer-content">
          <div className="footer-links">
            <button
              className={`footer-link-btn ${activeTab === 'analyzer' ? 'active' : ''}`}
              onClick={() => { setActiveTab('analyzer'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            >
              Analyzer
            </button>
            <button
              className={`footer-link-btn ${activeTab === 'summary' ? 'active' : ''}`}
              onClick={() => { setActiveTab('summary'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            >
              Engagement Hub
            </button>
            <button
              className={`footer-link-btn ${activeTab === 'apps' ? 'active' : ''}`}
              onClick={() => { setActiveTab('apps'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            >
              Recommended Apps
            </button>
            <a className="footer-link-btn" href="/privacy.html">
              Privacy Policy
            </a>
            <a className="footer-link-btn" href="/terms.html">
              Terms
            </a>
            <a className="footer-link-btn" href="/contact.html">
              Contact
            </a>
            <a className="footer-link-btn" href="https://mintkit.onrender.com/" target="_blank" rel="noopener noreferrer">
              ToolTrove
            </a>
          </div>

          <div className="footer-signature">
            <span>Made with </span>
            <FaHeart className="footer-heart" />
            <span> in India</span>
          </div>

          <p className="footer-copy">InstaMint &copy; {new Date().getFullYear()}. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
