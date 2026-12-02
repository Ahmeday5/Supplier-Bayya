// Production environment (used by `ng build` — the default configuration).
export const environment = {
  production: true,
  apiUrl: 'http://78.89.159.126:9393/TheOneAPIBayyaa',
  /**
   * Show the Talabat OTP code (and the server's Otp/save response) in a toast
   * instead of sending an SMS.
   * ⚠️ TEMPORARILY ON in production until the SMS provider is wired — set back to
   * false then: anyone could log in to any store-owner account while this is on.
   */
  otpDebug: true,
};
