// Scripts for firebase messaging
importScripts('https://www.gstatic.com/firebasejs/8.10.1/firebase-app.js');
importScripts('https://www.gstatic.com/firebasejs/8.10.1/firebase-messaging.js');

// Initialize the Firebase app in the service worker by passing in the messagingSenderId.
firebase.initializeApp({
  apiKey: "AIzaSyDxvUgFnYAghEiX6W26TNqJRvLl7Gx0utI",
  projectId: "healthybite-3fa96",
  messagingSenderId: "334039721398",
  appId: "1:334039721398:web:c31e7f414eded65cc18d17"
});

// Retrieve an instance of Firebase Messaging so that it can handle background messages.
firebase.messaging();

// Our messages carry their own title and text, so Firebase shows them. Showing them here too would double them.
