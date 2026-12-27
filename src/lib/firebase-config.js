const productionProject = {
  apiKey: "AIzaSyC-cPjn2-lyQo9vgpd62qBcWgA28Pux0Ew",
  authDomain: "masoub-alqarya.firebaseapp.com",
  projectId: "masoub-alqarya",
  storageBucket: "masoub-alqarya.firebasestorage.app",
  messagingSenderId: "868982936652",
  appId: "1:868982936652:web:337e59659e4b8b1642d0e9",
  measurementId: "G-TEPBL70C7E",
};

const developmentProject = {
  apiKey: "AIzaSyCW-0WhcgOxu2TcUiYNjrvsJE2BJ0YU2T4",
  authDomain: "masoub-alqarya-dev.firebaseapp.com",
  projectId: "masoub-alqarya-dev",
  storageBucket: "masoub-alqarya-dev.firebasestorage.app",
  messagingSenderId: "610059863466",
  appId: "1:610059863466:web:01cf0d0590fe854b8417d3",
};

export const firebaseConfig = process.env.NEXT_PUBLIC_FIREBASE_ENV === "production"
  ? productionProject : developmentProject;
