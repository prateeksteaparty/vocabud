import { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } from "@react-native-google-signin/google-signin";

// Basic Google sign-in (name, email, photo). Free: no Firebase or server needed.
// Setup (one time): add an Android OAuth client in Google Cloud with this app's
// package name and signing SHA-1. See GOOGLE_LOGIN.md.
GoogleSignin.configure({});

export type GoogleUser = { id: string; name: string; email: string; photo: string | null };

export type SignInResult =
  | { ok: true; user: GoogleUser }
  | { ok: false; reason: "cancelled" | "not-configured" | "no-play-services" | "error"; message?: string };

export async function signInWithGoogle(): Promise<SignInResult> {
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const res = await GoogleSignin.signIn();
    if (!isSuccessResponse(res)) return { ok: false, reason: "cancelled" };
    const u = res.data.user;
    return { ok: true, user: { id: u.id, name: u.givenName || u.name || "friend", email: u.email, photo: u.photo } };
  } catch (e) {
    if (isErrorWithCode(e)) {
      if (e.code === statusCodes.SIGN_IN_CANCELLED) return { ok: false, reason: "cancelled" };
      if (e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) return { ok: false, reason: "no-play-services" };
      // Code 10 = DEVELOPER_ERROR: the app's SHA-1 / package isn't registered in Google Cloud yet.
      if (String(e.code) === "10" || /DEVELOPER_ERROR/i.test(e.message)) return { ok: false, reason: "not-configured" };
      return { ok: false, reason: "error", message: e.message };
    }
    return { ok: false, reason: "error", message: String(e) };
  }
}

export async function signOutGoogle(): Promise<void> {
  try {
    await GoogleSignin.signOut();
  } catch {
    // already signed out
  }
}
