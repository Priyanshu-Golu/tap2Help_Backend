const admin = require('firebase-admin');
const logger = require('../utils/logger');

let firebaseApp = null;

const initializeFirebase = () => {
  try {
    if (!firebaseApp) {
      const serviceAccountEnv = process.env.FIREBASE_SERVICE_ACCOUNT;
      
      if (!serviceAccountEnv || serviceAccountEnv.trim() === '') {
        logger.warn('Firebase service account not configured. Push notifications will be disabled.');
        return null;
      }

      try {
        const serviceAccount = JSON.parse(serviceAccountEnv);
        
        if (serviceAccount && typeof serviceAccount === 'object') {
          firebaseApp = admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
          });
          logger.info('Firebase Admin initialized successfully');
        } else {
          logger.warn('Invalid Firebase service account format. Push notifications will be disabled.');
        }
      } catch (parseError) {
        logger.warn(`Firebase service account JSON parse error: ${parseError.message}. Push notifications will be disabled.`);
      }
    }
    return firebaseApp;
  } catch (error) {
    logger.warn(`Firebase initialization error: ${error.message}. Push notifications will be disabled.`);
    return null;
  }
};

module.exports = {
  initializeFirebase,
  getFirebaseApp: () => firebaseApp,
};
