const NodeCache = require('node-cache');

// Cache TTL: 60 seconds
const doctorCache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

const DOCTORS_CACHE_KEY = 'doctors:all';

module.exports = {
  doctorCache,
  DOCTORS_CACHE_KEY,
};
