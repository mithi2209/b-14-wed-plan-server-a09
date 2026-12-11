
// MongoDB connection

import { MongoClient } from "mongodb";


const client = new MongoClient(process.env.MONGODB_URI);


let db;


// Connect to MongoDB
const connectToMongoDB = async () => {

  try {

    await client.connect();

    db = client.db(process.env.DB_NAME);

    console.log("Successfully connected to MongoDB!");
    
  }
  catch (error) {
    
    console.error("MongoDB connection failed:", error);

    throw error;
  }

};

// Get the connected database for other route to get

 const getDB = () => {

  if (!db) {

    throw new Error("Database is not connected yet!");
    
  }

  return db;
};

export { getDB };

export default connectToMongoDB;