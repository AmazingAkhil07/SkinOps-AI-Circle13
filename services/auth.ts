
import { UserAuth, UserProfile } from '../types.ts';
import { INITIAL_PROFILE } from '../constants.ts';
import { loginWithGoogle, logout, subscribeToAuthChanges } from './firebaseClient.ts';

const PROFILE_KEY_PREFIX = 'SKINOPS_PROFILE_';

export const AuthService = {
  login: async (): Promise<UserAuth> => {
    const user = await loginWithGoogle();
    const token = await user.getIdToken();
    
    const session: UserAuth = {
      uid: user.uid,
      email: user.email || '',
      role: 'OPERATIVE',
      mfaEnabled: true,
      lastLoginAt: new Date().toISOString(),
      sessionToken: token
    };

    // Store generic identity data in header
    const profileKey = `${PROFILE_KEY_PREFIX}${user.uid}`;
    if (!localStorage.getItem(profileKey)) {
        localStorage.setItem(profileKey, JSON.stringify({
          ...INITIAL_PROFILE,
          displayName: user.displayName,
          photoURL: user.photoURL
        }));
    }
    
    return session;
  },

  handleLogout: async () => {
    await logout();
  },

  getProfile: (uid: string): UserProfile & { displayName?: string; photoURL?: string } => {
    const data = localStorage.getItem(`${PROFILE_KEY_PREFIX}${uid}`);
    return data ? JSON.parse(data) : INITIAL_PROFILE;
  },

  updateProfile: async (uid: string, updates: Partial<UserProfile>): Promise<UserProfile> => {
    const current = AuthService.getProfile(uid);
    const updated = { ...current, ...updates };
    localStorage.setItem(`${PROFILE_KEY_PREFIX}${uid}`, JSON.stringify(updated));
    await new Promise(r => setTimeout(r, 400));
    return updated;
  }
};
