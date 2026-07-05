import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import aesjs from 'aes-js';

/**
 * Encrypted storage adapter for the Supabase auth session.
 *
 * Plain AsyncStorage keeps the access/refresh tokens in clear text on disk. A
 * Supabase session is larger than SecureStore's 2 KB per-value limit, so we:
 *   1. generate a random 256-bit AES key,
 *   2. encrypt the value with it,
 *   3. keep the small key in the device Keychain/Keystore via SecureStore,
 *   4. store the (unbounded) ciphertext in AsyncStorage.
 *
 * On web — where SecureStore/native crypto are unavailable — we fall back to
 * plain AsyncStorage (the browser has no equivalent secure element).
 */

const isNative = Platform.OS === 'ios' || Platform.OS === 'android';

// SecureStore keys must match [A-Za-z0-9._-]; Supabase keys can contain other
// characters, so sanitise into a stable id.
function keyId(key: string): string {
  return 'sb_' + key.replace(/[^A-Za-z0-9._-]/g, '_');
}

async function encrypt(key: string, value: string): Promise<string> {
  const encryptionKey = Array.from(Crypto.getRandomBytes(32));
  const cipher = new aesjs.ModeOfOperation.ctr(encryptionKey, new aesjs.Counter(1));
  const encryptedBytes = cipher.encrypt(aesjs.utils.utf8.toBytes(value));
  await SecureStore.setItemAsync(keyId(key), aesjs.utils.hex.fromBytes(encryptionKey));
  return aesjs.utils.hex.fromBytes(encryptedBytes);
}

async function decrypt(key: string, ciphertextHex: string): Promise<string | null> {
  const keyHex = await SecureStore.getItemAsync(keyId(key));
  if (!keyHex) return null;
  const cipher = new aesjs.ModeOfOperation.ctr(
    aesjs.utils.hex.toBytes(keyHex),
    new aesjs.Counter(1),
  );
  const decryptedBytes = cipher.decrypt(aesjs.utils.hex.toBytes(ciphertextHex));
  return aesjs.utils.utf8.fromBytes(decryptedBytes);
}

export const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    if (!isNative) return AsyncStorage.getItem(key);
    const ciphertext = await AsyncStorage.getItem(key);
    if (!ciphertext) return null;
    try {
      return await decrypt(key, ciphertext);
    } catch {
      // Corrupt or legacy (unencrypted) value — drop it so the user simply
      // re-authenticates instead of getting stuck.
      await secureStorage.removeItem(key);
      return null;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    if (!isNative) {
      await AsyncStorage.setItem(key, value);
      return;
    }
    const ciphertext = await encrypt(key, value);
    await AsyncStorage.setItem(key, ciphertext);
  },
  async removeItem(key: string): Promise<void> {
    await AsyncStorage.removeItem(key);
    if (isNative) {
      await SecureStore.deleteItemAsync(keyId(key)).catch(() => {});
    }
  },
};