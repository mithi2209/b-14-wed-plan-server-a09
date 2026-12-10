


// Check customer/vendor/admin role


const verifyRole = (requiredRole) => {

  //runs when a request reaches the route
  const checkUserRole = (req, res, next) => {

    //Check whether the user is authenticated
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Please log in first.",
      });
    }

    //Get the actual role of the logged-in user
    const userRole = req.user.role;

    //Check whether the user has a role
    if (!userRole) {
      return res.status(403).json({
        success: false,
        message: "User role not found.",
      });
    }

    // Compare the actual role with the required role
    if (userRole.toLowerCase() !== requiredRole.toLowerCase()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to perform this action.",
      });
    }

    // If the roles match, continue to the next step
    next();

  };

  return checkUserRole;

};

export default verifyRole;
