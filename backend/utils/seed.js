const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

dotenv.config();

const DEFAULT_DOCTORS = [
  {
    name: 'Dr. Aarav Mehta',
    specialization: 'General Physician',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Sharma',
    specialization: 'Cardiologist',
    consultationFee: 1200,
    isAvailable: true,
  },
  {
    name: 'Dr. Vikram Patel',
    specialization: 'Dermatologist',
    consultationFee: 800,
    isAvailable: false,
  },
  {
    name: 'Dr. Sneha Nair',
    specialization: 'Pediatrician',
    consultationFee: 600,
    isAvailable: true,
  },
];

const DEFAULT_USERS = [
  {
    name: 'Rohan Desai',
    email: 'patient@medislot.com',
    password: 'password123',
    phone: '9876543210',
    role: 'patient',
  },
  {
    name: 'Dr. Aarav Mehta',
    email: 'doctor@medislot.com',
    password: 'password123',
    phone: '9876543211',
    role: 'doctor',
  },
  {
    name: 'Clinic Admin',
    email: 'admin@medislot.com',
    password: 'password123',
    phone: '9876543212',
    role: 'admin',
  },
];

const seedDatabase = async () => {
  const doctorCount = await Doctor.countDocuments();
  if (doctorCount === 0) {
    await Doctor.insertMany(DEFAULT_DOCTORS);
    console.log('Seeded default doctors (including 1 unavailable doctor).');
  }

  for (const userData of DEFAULT_USERS) {
    const existing = await User.findOne({ email: userData.email });
    if (!existing) {
      await User.create(userData);
      console.log(`Seeded ${userData.role} account: ${userData.email}`);
    }
  }
};

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await seedDatabase();
      console.log('Database seeding completed.');
      await mongoose.connection.close();
      process.exit(0);
    } catch (error) {
      console.error('Seeding failed:', error.message);
      process.exit(1);
    }
  })();
}

module.exports = seedDatabase;
