// Mock OTP storage (in production, use Redis or database)
const otpStore = new Map();

const generateOTP = () => {
  // Generate 6-digit OTP
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const storeOTP = (phone, otp) => {
  const expiry = Date.now() + 10 * 60 * 1000; // 10 minutes
  otpStore.set(phone, { otp, expiry });
  
  // Clean up expired OTPs
  setTimeout(() => {
    otpStore.delete(phone);
  }, 10 * 60 * 1000);
};

const verifyOTP = (phone, otp) => {
  const stored = otpStore.get(phone);
  if (!stored) {
    return false;
  }
  
  if (Date.now() > stored.expiry) {
    otpStore.delete(phone);
    return false;
  }
  
  if (stored.otp === otp) {
    otpStore.delete(phone);
    return true;
  }
  
  return false;
};

module.exports = {
  generateOTP,
  storeOTP,
  verifyOTP,
};
