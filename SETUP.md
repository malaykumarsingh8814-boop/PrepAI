# PrepAI Firebase PWA — Setup Guide

## ✅ What this gives you
- Add quiz on laptop → appears on mobile INSTANTLY
- Works offline too (cached data available)
- User accounts (each student's progress saved)
- Admin panel syncs subjects/topics everywhere
- Install as app on Android, iOS, Windows, Mac

---

## 🔥 Step 1: Create Firebase Project (5 minutes, FREE)

1. Go to https://console.firebase.google.com
2. Click "Create a project" → name it "prepai-quiz"
3. Disable Google Analytics (optional) → Create project

---

## 🗄️ Step 2: Enable Firestore Database

1. Left sidebar → Build → Firestore Database
2. Click "Create database"
3. Select "Start in test mode" → Next → Enable
4. Done!

---

## 🔐 Step 3: Enable Authentication

1. Left sidebar → Build → Authentication
2. Click "Get started"
3. Sign-in method tab → Email/Password → Enable → Save

---

## ⚙️ Step 4: Get your Firebase Config

1. Click gear icon ⚙️ → Project settings
2. Scroll to "Your apps" → Click Web icon (</>)
3. Register app as "PrepAI Web"
4. Copy the firebaseConfig object shown

---

## 📝 Step 5: Paste Config into index.html

Open index.html, find this section near the top (around line 25):

```javascript
window.FIREBASE_CONFIG = {
  apiKey:            "YOUR_API_KEY",
  authDomain:        "YOUR_PROJECT.firebaseapp.com",
  projectId:         "YOUR_PROJECT_ID",
  storageBucket:     "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId:             "YOUR_APP_ID"
};
```

Replace with YOUR actual values from Firebase console.

---

## 🌐 Step 6: Host the PWA (FREE options)

### Option A — Netlify Drop (Easiest, 30 seconds)
1. Go to https://netlify.com/drop
2. Drag & drop the entire "prepai-firebase" folder
3. Get URL like: https://prepai-xyz.netlify.app
4. Open on mobile → Install as app ✅

### Option B — Firebase Hosting (Same project)
```bash
npm install -g firebase-tools
firebase login
firebase init hosting   # select your project, public dir = "."
firebase deploy
```
Gets you URL like: https://prepai-quiz.web.app

### Option C — GitHub Pages (Free)
1. Create GitHub repo → upload folder contents
2. Settings → Pages → Deploy from main branch
3. Your URL: https://yourusername.github.io/prepai-quiz

---

## 📱 Step 7: Install on Mobile

1. Open your hosted URL in Chrome (Android) or Safari (iOS)
2. Android: Menu → "Add to Home Screen"
3. iOS: Share button → "Add to Home Screen"
4. App icon appears — tap to open like a native app!

---

## 🔄 How Sync Works

| Action | Result |
|--------|--------|
| Add subject on laptop | Appears on mobile in <1 second |
| Upload quiz on mobile | Appears on laptop instantly |
| Student answers question | Progress saved to cloud |
| Go offline | App works with cached data |
| Come back online | Auto-syncs any changes |

---

## 🔒 Firestore Security Rules (When ready for production)

Replace test mode rules with:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /subjects/{id} {
      allow read: if request.auth != null;
      allow write: if request.auth != null; // restrict to admin later
    }
    match /questions/{id} {
      allow read: if request.auth != null;
      allow write: if request.auth != null;
    }
    match /progress/{userId} {
      allow read, write: if request.auth.uid == userId;
    }
  }
}
```

---

## 📁 File Structure
```
prepai-firebase/
├── index.html      ← Full app + Firebase integration
├── manifest.json   ← PWA config
├── sw.js           ← Service worker (offline support)
├── icons/          ← App icons (8 sizes)
└── SETUP.md        ← This file
```
