const bcrypt = require('bcryptjs');

// Generate real bcrypt hash for 'password123'
const hash = bcrypt.hashSync('password123', 10);
console.log('Real bcrypt hash:', hash);

// Copy this output and replace in database.js