

import "dotenv/config";
import cors from "cors";
import express from "express";

import connectToMongoDB from "./config/db.js";

import serviceRoutes from "./routes/service.routes.js";


const app = express();
const PORT = process.env.PORT || 5000;



// middleware
app.use(cors());
app.use(express.json());


// Home route 

app.get("/", (req, res) => {
  res.send({
    message: "WedPlan server is running!",
  });
});




// Service routes
app.use("/api/services" , serviceRoutes)
;



// Start server connect
const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectToMongoDB();

   // Start Express server
    app.listen(PORT, () => {
      console.log(`WedPlan server is running on port ${PORT}`);
    });
  } 
  catch (error) {
    console.error("MongoDB connection failed:", error.message || error);
    process.exit(1); // Exit the process with an error code
  }


};

startServer();


export default app;
