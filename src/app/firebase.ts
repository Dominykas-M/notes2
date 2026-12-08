import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';
import { firebaseConfig } from '../environments/firebase.env';

export const db = getDatabase(initializeApp(firebaseConfig));
