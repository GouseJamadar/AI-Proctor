const mongoose = require('mongoose');

const violationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name: { type: String, required: true },
  email: { type: String, required: true },
  violations: [{
    time: { type: String },
    msg: { type: String }
  }],
  lastUpdate: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Violation', violationSchema);
