# Use an official Node.js runtime as a parent image (alpine for smaller footprint)
FROM node:20-alpine

# Set the working directory in the container
WORKDIR /app

# Copy package.json and package-lock.json
COPY package*.json ./

# Install project dependencies
RUN npm install --omit=dev

# Copy the rest of the backend files
COPY . .

# Expose the port the app runs on (matching your default port 10000)
EXPOSE 10000

# Command to run the application in production
CMD ["npm", "start"]
