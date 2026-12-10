import { firebaseConfig } from '../firebaseConfig.js';
import { createLocalStore } from './localStore.js';

const demo = new URLSearchParams(window.location.search).has('demo');

// Both stores expose the same interface. Firebase is loaded only when
// configured, so solo mode doesn't download it.
export async function createStore() {
  if (firebaseConfig && !demo) {
    const { createFirebaseStore } = await import('./firebaseStore.js');
    return createFirebaseStore(firebaseConfig);
  }
  return createLocalStore({ demo });
}
