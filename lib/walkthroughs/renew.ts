import { browserLocalPersistence, setPersistence, type Auth, type User } from 'firebase/auth';

/** Access to the files lasts as long as a sign-in token, so renew it well before that. */
const RENEW_MS = 4 * 60 * 1000;

/**
 * A sign-in token that outlasts the next renewal. Firebase can hand out the same one
 * until its last seconds, which would lock the files until the renewal after that.
 */
export async function freshToken(user: User): Promise<string> {
  const { token, expirationTime } = await user.getIdTokenResult();
  return Date.parse(expirationTime) - Date.now() < 2 * RENEW_MS ? user.getIdToken(true) : token;
}

/**
 * The admin signed in here, or null once they have signed out or changed accounts in
 * another tab. Firebase stops telling a tab about that when an app keeps its sign-in in
 * localStorage, as this one does, so look at what is stored now.
 */
export async function currentUser(auth: Auth): Promise<User | null> {
  await auth.authStateReady();
  await setPersistence(auth, browserLocalPersistence); // waits until the sign-in is stored there
  const stored = localStorage.getItem(`firebase:authUser:${auth.config.apiKey}:${auth.name}`);
  return stored && JSON.parse(stored).uid === auth.currentUser?.uid ? auth.currentUser : null;
}

/** Runs `renew` every few minutes, until the function it returns is called. */
export function keepRenewing(renew: () => void): () => void {
  // Timers stand still while a computer sleeps, so also renew on coming back.
  const back = () => {
    if (document.visibilityState === 'visible') renew();
  };
  const timer = setInterval(renew, RENEW_MS);
  document.addEventListener('visibilitychange', back);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', back);
  };
}
