const training = require('./training.js');

const STORAGE_KEY = 'ff_training_profile';

function parseProfile(raw) {
  try {
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return training.normalizeProfile(value);
  } catch (error) {
    return training.normalizeProfile();
  }
}

function getProfile() {
  try {
    return parseProfile(wx.getStorageSync(STORAGE_KEY));
  } catch (error) {
    return training.normalizeProfile();
  }
}

function saveProfile(input) {
  const next = training.normalizeProfile(input);
  try {
    wx.setStorageSync(STORAGE_KEY, next);
    return next;
  } catch (error) {
    return next;
  }
}

module.exports = {
  STORAGE_KEY: STORAGE_KEY,
  parseProfile: parseProfile,
  getProfile: getProfile,
  saveProfile: saveProfile
};
