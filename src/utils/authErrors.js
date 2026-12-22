/** Turns a Google sign-in failure into a message, or null when the user simply closed the popup. */
export function googleErrorMessage(error) {
  switch (error?.code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return null;
    case "auth/popup-blocked":
      return "Your browser blocked the Google window. Allow pop-ups for this site and try again.";
    case "auth/account-exists-with-different-credential":
      return "This email already has an ExoVault password. Sign in with your email and password instead.";
    case "auth/operation-not-allowed":
      return "Google sign-in is not switched on for ExoVault yet. Use your email and password for now.";
    case "auth/unauthorized-domain":
      return "Google sign-in is not allowed on this web address yet.";
    case "auth/network-request-failed":
      return "No connection. Check your internet and try again.";
    default:
      return "Google sign-in did not work. Please try again.";
  }
}
