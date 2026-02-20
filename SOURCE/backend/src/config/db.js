const mongoose = require('mongoose')
const env = require('./env')
const connectDB = async () => {
  try {
    mongoose.set('bufferCommands', false)
    await mongoose.connect(env.mongoUri, {
      autoIndex: true,
      serverSelectionTimeoutMS: 5000
    })
    console.log('db:connected')
  } catch (error) {
    console.error('db:error', error.message)
  }
}
module.exports = connectDB
