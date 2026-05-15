const User = require('../models/User');
const Violation = require('../models/Violation');

// Test API Status
exports.getStatus = async (req, res) => {
  res.status(200).json({ status: 'Online', database: 'MongoDB Atlas' });
};

// Registration Handler
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'User already registered' });
    }
    const newUser = new User({ name, email, password });
    await newUser.save();
    res.status(201).json({ message: 'Candidate registered successfully', user: { name, email } });
  } catch (error) {
    console.error('Registration Error:', error);
    res.status(500).json({ error: 'Database synchronization failed' });
  }
};

// Login Handler
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email, password });
    if (user) {
      res.status(200).json({ message: 'Login successful', user: { name: user.name, email: user.email } });
    } else {
      res.status(401).json({ error: 'Invalid credentials' });
    }
  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ error: 'Authentication service unavailable' });
  }
};

// Log Violation Handler (Renamed from saveLog to match api.js)
exports.logViolation = async (req, res) => {
  try {
    const { name, email, violations } = req.body;
    let userViolation = await Violation.findOne({ email });
    if (userViolation) {
      userViolation.violations.push(...violations);
      userViolation.lastUpdate = Date.now();
      await userViolation.save();
    } else {
      userViolation = new Violation({ name, email, violations });
      await userViolation.save();
    }
    res.status(200).json({ message: 'Log saved to secure vault' });
  } catch (error) {
    console.error('Log Save Error:', error);
    res.status(500).json({ error: 'Forensic logging failed' });
  }
};

// Get Session History
exports.getSessionData = async (req, res) => {
  try {
    const logs = await Violation.find().sort({ lastUpdate: -1 });
    res.status(200).json({ logs });
  } catch (error) {
    console.error('Fetch History Error:', error);
    res.status(500).json({ error: 'Could not retrieve forensic data' });
  }
};
