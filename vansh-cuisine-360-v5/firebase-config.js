// Firebase Web configuration is public by design; protect data with Firestore Rules and Auth.
// Replace these placeholders with the Web App config from Firebase Console.
// Never put service-account JSON, Admin SDK private keys, or other secrets in this file.
export const firebaseConfig = {
  apiKey: "REPLACE_WITH_FIREBASE_WEB_API_KEY",
  authDomain: "REPLACE_WITH_PROJECT_ID.firebaseapp.com",
  projectId: "REPLACE_WITH_PROJECT_ID",
  storageBucket: "REPLACE_WITH_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "REPLACE_WITH_MESSAGING_SENDER_ID",
  appId: "REPLACE_WITH_FIREBASE_APP_ID"
};
export const isFirebaseConfigured = Object.values(firebaseConfig).every(value =>
  typeof value === 'string' && value.length > 0 && !value.startsWith('REPLACE_')
);
