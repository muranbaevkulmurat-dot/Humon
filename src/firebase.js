
import { initializeApp } from "firebase/app";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut
} from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyB9pzTgKNxmuac7QhNRrmnHfgTrgs2BtMk",
  authDomain: "mm-ppprroict.firebaseapp.com",
  projectId: "mm-ppprroict",
  storageBucket: "mm-ppprroict.firebasestorage.app",
  messagingSenderId: "444316297070",
  appId: "1:444316297070:web:6fdb21dd1756f91de5c37f",
  measurementId: "G-YR8FFMNQ4S"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

// Создание аккаунта
export const registerUser = async (email, password) => {
  return await createUserWithEmailAndPassword(
    auth,
    email,
    password
  );
};

// Вход в аккаунт
export const loginUser = async (email, password) => {
  return await signInWithEmailAndPassword(
    auth,
    email,
    password
  );
};

// Восстановление пароля
export const resetPassword = async (email) => {
  return await sendPasswordResetEmail(auth, email);
};

// Выход из аккаунта
export const logoutUser = async () => {
  return await signOut(auth);
};
