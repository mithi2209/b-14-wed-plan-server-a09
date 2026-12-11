

import { ObjectId } from "mongodb";

import { jwtVerify, createRemoteJWKSet } from "jose";
import { getDB } from "../config/db.js";


// Better Auth public signing keys
const AUTH_URL = process.env.BETTER_AUTH_URL;

  if (!AUTH_URL) {
    throw new Error("BETTER_AUTH_URL is missing from environment variables.");
  }

  // Better Auth public keys
  const JWKS = createRemoteJWKSet(
    new URL(`${AUTH_URL}/api/auth/jwks`)
  );



  // Verify JWT
  const verifyToken = async (req, res, next) => {

    try {

      // Step 1: Get the Authorization header
      const authHeader = req.headers.authorization;

      // Step 2: Check whether the token exists
      if (!authHeader || !authHeader. startsWith("Bearer ")) {
        return res.status(401).json({
          success: false,
          message: "Authentication required.",
        });
      }

      // Step 3: Extract the JWT token
      const token = authHeader.split(" ")[1];

   

      // Step 4: Verify the JWT token
      const { payload } = await jwtVerify(token, JWKS);

      // Step 5: Get the authenticated user's ID
      const userId = payload.sub;

      if (!userId || !ObjectId.isValid(userId)) {
        return res.status(401).json({
          success: false,
          message: "Invalid user ID.",
        });
      }


     // Step 6: Connect to the user collection
      const db = getDB();
      const usersCollection = db.collection("user");

      // Step 7: Find the user in MongoDB
      const user = await usersCollection. findOne({
        _id: new ObjectId(userId),
      });


      // Step 8: Check whether the user exists
      if (!user) {
        return res.status(401).json({
          success: false,
          message: "User not found.",
        });
      }
      
      // Step 9: Attach the user's ID and role to the request
      req.user = {
        id: userId,
        role: user.role,
      };

      // Step 10: Continue to the route
      next();

    } 
    catch (error) {
      console.error("Token verification failed:", error.message);

      return res.status(401).json({
        success: false,
        message: "Invalid or expired token.",
      });
    }
  };

export default verifyToken;