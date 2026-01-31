  // Import the functions you need from the SDKs you need
  import { initializeApp } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-app.js";
  import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-analytics.js";
  // TODO: Add SDKs for Firebase products that you want to use
  // https://firebase.google.com/docs/web/setup#available-libraries

  // Your web app's Firebase configuration
  // For Firebase JS SDK v7.20.0 and later, measurementId is optional
  const firebaseConfig = {
    apiKey: "AIzaSyCH9jwi3kHMe40F1gO0yRldbJfdCQoNLdo",
    authDomain: "health-plus-c99c0.firebaseapp.com",
    projectId: "health-plus-c99c0",
    storageBucket: "health-plus-c99c0.firebasestorage.app",
    messagingSenderId: "550352425349",
    appId: "1:550352425349:web:046d1cbe6ea5cf630174ec",
    measurementId: "G-0L919R03YX"
  };

  // Initialize Firebase
  const app = initializeApp(firebaseConfig);
  const analytics = getAnalytics(app);