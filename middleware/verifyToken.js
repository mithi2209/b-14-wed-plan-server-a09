


import { jwtVerify, createRemoteJWKSet } from "jose";


    // Better Auth or client  server URL
    const AUTH_URL = process.env.CLIENT_URL;

    if (!AUTH_URL) {
    throw new Error("BETTER_AUTH_URL is missing from environment variables.");
    }

    // Better Auth public keys
    const JWKS = createRemoteJWKSet(
    new URL(`${process.env.AUTH_URL}/api/auth/jwks`)
    );



// Verify JWT
const verifyToken = async (req, res, next) => {

  try {

    // Get token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader) {
    return res.status(401).json({
        success: false,
        message: "Authentication required.",
    });
    }

    // trim the word bearer
    const token = authHeader.split(" ")[1];

    // Verify token signature, issuer and audience
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: AUTH_URL,
      audience: AUTH_URL,
    });

    // Check user ID
    if (typeof payload.sub !== "string") {
      return res.status(401).json({
        success: false,
        message: "Invalid user information.",
      });
    }

    // Attach authenticated user information
    req.user = {
      id: payload.sub,
    };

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