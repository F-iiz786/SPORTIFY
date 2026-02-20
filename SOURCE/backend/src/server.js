const http = require('http')
const app = require('./app')
const env = require('./config/env')
const connectDB = require('./config/db')
const start = async () => {
  await connectDB()
  const server = http.createServer(app)
  server.listen(env.port, 'localhost', () => {
    console.log(`server running on http://localhost:${env.port}`)
  })
}
start()
