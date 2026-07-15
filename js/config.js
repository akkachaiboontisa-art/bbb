// Firebase Realtime Database configuration
// Replace these values with your Firebase project config after setup.
// See README.md for step-by-step instructions.
/*export const FIREBASE_CONFIG = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  databaseURL: "https://YOUR_PROJECT-default-rtdb.firebaseio.com",
  projectId: "YOUR_PROJECT",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:xxxxxxxxxxxxxxxxxxxx"
};*/
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBo4q_ntTQ1-rTPiAs6dlxH38QsomCp48c",
  authDomain: "bbbb-a19c8.firebaseapp.com",
  databaseURL: "https://bbbb-a19c8-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "bbbb-a19c8",
  storageBucket: "bbbb-a19c8.firebasestorage.app",
  messagingSenderId: "385505033538",
  appId: "1:385505033538:web:64ce8540c8592c171d1cdb"
};

// Mining difficulty = number of leading zeros required in block hash.
// Higher = harder = slower block time.
export const DEFAULT_DIFFICULTY = 4;
export const MIN_DIFFICULTY = 1;
export const MAX_DIFFICULTY = 8;

// Target block time in milliseconds (used for auto-adjust logic)
export const BLOCK_TIME_TARGET = 5000;

// Peer ID: random hex string identifying this browser node
export const PEER_ID = crypto.randomUUID().slice(0, 12);

// Heartbeat interval in ms (peer presence)
export const HEARTBEAT_INTERVAL = 3000;

// Mining reward
export const MINING_REWARD = 50;
