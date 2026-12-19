


//  Add, view, update and delete services


import express from "express";
import { ObjectId } from "mongodb";


import { getDB } from "../config/db.js";
import verifyRole from "../middleware/verifyRole.js";
import verifyToken from "../middleware/verifyToken.js";



const router = express.Router();

// Get all approved and active services
router.get("/", async (req, res) => {

  try {

    const db = getDB();

    const servicesCollection = db.collection("services");

    const usersCollection = db.collection("user");

    // Step 1: Get services
    const services = await servicesCollection
      .find({
        status: "approved",
        isActive: true,
      })
      .sort({ createdAt: -1 })
      .toArray();

    
    // Step 2: Get all vendor IDs
    const vendorIds = services
      .filter(
        (service) =>
          service.vendorId && ObjectId.isValid(String(service.vendorId))
      )
      .map((service) => new ObjectId(String(service.vendorId)));



    // Step 3: Find matching vendors
   const vendors = await usersCollection
          .find({
            _id: { $in: vendorIds },
        })
        .toArray();
  

    // Step 4: Attach vendor information to services
    const servicesWithVendors = services.map((service) => {

      const vendor = vendors.find(
        (vendor) => vendor._id.toString() === service.vendorId?.toString()

      );

      return {
        ...service,
        vendor: vendor
          ? {
              name: vendor.name,
              image: vendor.image,
            }
          : null,


      };
      
    });

    res.status(200).json({
      success: true,
      message: "Services fetched successfully",
      totalServices: servicesWithVendors.length,
      services: servicesWithVendors,
    });
  } 
  catch (error) {
    console.error("Error fetching services:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch services",
    });
  }

});


// get my services after vendor adding a service or more

router.get("/my-services", verifyToken, verifyRole("vendor"), async (req, res) => {
  try {
    const db = getDB();

    // Get the logged-in vendor's ID
    const vendorId = new ObjectId(req.user.id);

    // Get all services submitted by this vendor
    const services = await db
      .collection("services")
      .find({ vendorId: vendorId })
      .sort({ createdAt: -1 })
      .toArray();

    // Send the services to the frontend
    res.status(200).json({
      success: true,
      message: "Vendor services fetched successfully",
      totalServices: services.length,
      services: services,
    });

  } 
  catch (error) {
    console.error("Error fetching vendor services:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch your services",
    });
  }
});



// Vendor updates an existing service
router.put("/:id", verifyToken, verifyRole("vendor"), async (req, res) => {
  
  try {

    const db = getDB();

    // Step 1: Get the service ID from the URL
    const { id } = req.params;

    // Step 2: Check whether the ID is valid
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID.",
      });
    }

    // Step 3: Get the logged-in vendor's ID
    const vendorId = new ObjectId(req.user.id);

    // Step 4: Get the updated information from the frontend
    const {
      serviceName,
      category,
      price,
      location,
      description,
      images,
    } = req.body;

    // Step 5: Validate the required fields
    const numericPrice = Number(price);

    if (
      !serviceName?.trim() ||
      !category?.trim() ||
      price === undefined ||
      price === null ||
      price === "" ||
      !Number.isFinite(numericPrice) ||
      numericPrice <= 0 ||
      !location?.trim() ||
      !description?.trim() ||
      !Array.isArray(images) ||
      images.length === 0 ||
      !images.every(
        (image) => typeof image === "string" && image.trim() !== ""
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid service information.",
      });
    }

    const servicesCollection = db.collection("services");

    // Step 6: Find the service belonging to this vendor
    const service = await servicesCollection.findOne({
      _id: new ObjectId(id),
      vendorId: vendorId,
    });

    // Check whether the service exists
    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found or you are not authorized to edit it.",
      });
    }

    // Step 7: Prepare the updated information
    const updatedService = {
      serviceName: serviceName.trim(),
      category: category.trim(),
      price: numericPrice,
      location: location.trim(),
      description: description.trim(),
      images: images,

      // Send the service for admin approval again
      status: "pending",

      updatedAt: new Date(),
    };

    // Step 8: Update the service in MongoDB
    await servicesCollection.updateOne(
      {
        _id: new ObjectId(id),
        vendorId: vendorId,
      },
      {
        $set: updatedService,
      }
    );

    // Step 9: Send a success response
    res.status(200).json({
      success: true,
      message: "Service updated successfully.",
    });

  } 
  catch (error) {
    console.error("Error updating service:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update service.",
    });
  }
});



// Get one service belonging to the logged-in vendor
router.get("/my-services/:id", verifyToken,verifyRole("vendor"),
  async (req, res) => {

    try {

      const { id } = req.params;

      // Check whether the ID is valid
      if (!ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid service ID.",
        });
      }

      const db = getDB();
      const servicesCollection = db.collection("services");

      // Find the service owned by this vendor
      const service = await servicesCollection.findOne({
        _id: new ObjectId(id),
        vendorId: new ObjectId(req.user.id),
      });

      if (!service) {
        return res.status(404).json({
          success: false,
          message: "Service not found.",
        });
      }

      res.status(200).json({
        success: true,
        message: "Service fetched successfully.",
        service,
      });
    } 
    catch (error) {
      console.error("Get vendor service error:", error);

      res.status(500).json({
        success: false,
        message: "Failed to fetch service.",
      });
    }
  }
);

// Get one service by ID for details of services
router.get("/:id", verifyToken, async (req, res) => {

  try {

    const db = getDB();

    const { id } = req.params;

    // Check whether the ID is valid
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID",
      });
    }

    const servicesCollection = db.collection("services");

    const usersCollection = db.collection("user");

    // Find the service
    const service = await servicesCollection.findOne({
      _id: new ObjectId(id),
      status: "approved",
      isActive: true,
    });

    // Check whether the service exists
    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    // Find the vendor
    let vendor = null;

    if (service.vendorId &&
        ObjectId.isValid(String(service.vendorId))
      ) 
      {
        vendor = await usersCollection.findOne({
          _id: new ObjectId(String(service.vendorId)),
        });
      }

    // Attach vendor information
    const serviceWithVendor = {
      ...service,
      vendor: vendor
        ? {
            name: vendor.name,
            image: vendor.image,
          }
        : null,
    };

    res.status(200).json({
      success: true,
      message: "Service fetched successfully",
      service: serviceWithVendor,
    });

  } 
  catch (error) {
    console.error("Error fetching service:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch service",
    });
  }
});



// Delete a vendor's own service
router.delete("/:id", verifyToken, verifyRole("vendor"), async (req, res) => {

  try {

    const db = getDB();

    const servicesCollection = db.collection("services");

    // Get the service ID from the URL
    const serviceId = req.params.id;

    // Check whether the ID is valid
    if (!ObjectId.isValid(serviceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID.",
      });
    }

    // Get the logged-in vendor's ID
    const vendorId = new ObjectId(req.user.id);

    // Delete only the service belonging to this vendor
    const result = await servicesCollection.deleteOne({
      _id: new ObjectId(serviceId),
      vendorId: vendorId,
    });

    // Check whether a service was deleted
    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Service not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Service deleted successfully.",
    });

  } 
  catch (error) {
    console.error("Error deleting service:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete service.",
    });
  }
});


// Update a vendor's service availability
router.patch("/:id/availability", verifyToken, verifyRole("vendor"), async (req, res) => { 

  try {
    
    const db = getDB();

    const { id } = req.params;
    const { isActive } = req.body;

    // Check whether the service ID is valid
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID.",
      });
    }

    // Check whether isActive is a boolean
    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Availability must be true or false.",
      });
    }

    // Get the logged-in vendor's ID
    const vendorId = new ObjectId(req.user.id);

    // Update only the vendor's own service
    const result = await db.collection("services").updateOne(
      {
        _id: new ObjectId(id),
        vendorId,
      },
      {
        $set: {
          isActive,
          updatedAt: new Date(),
        },
      }
    );

    // Check whether the service exists
    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Service not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Service is now ${isActive ? "available" : "unavailable"}.`,
    });

  } 
  catch (error) {
    console.error("Error updating service availability:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update service availability.",
    });
  }
});


// vendor Add or POST a new service
router.post("/", verifyToken , verifyRole("vendor"), async (req, res) => {

  try {

    const db = getDB();
    
    // Step 1: Get the logged-in vendor's ID from the JWT
    const vendorId = new ObjectId(req.user.id);


    // Step 2: Get service information sent from the frontend
    const {
      serviceName,
      category,
      price,
      location,
      description,
      images,
    } = req.body;
    
    // Step 3: Check whether all required fields are provided
      if (
        !serviceName ||
        !category ||
        !price ||
        !location ||
        !description ||
        !images ||
        !images.length
      ) {
        return res.status(400).json({
          success: false,
          message: "Please fill in all required fields.",
        });
      }

    // Step 4: Prepare the service data before saving

    const serviceData = {
      serviceName,
      category,
      price: Number(price),
      location,
      description,
      images,

      // These values are assigned by the backend
      vendorId,
      status: "pending",
      isActive: true,
      createdAt: new Date(),

    };

    // Step 5: Save the service in MongoDB
    const result = await db
      .collection("services")
      .insertOne(serviceData);

    // Step 6: Send a success response to the frontend
    res.status(201).json({
      success: true,
      message: "Service added successfully",
      serviceId: result.insertedId,
    });

  } 
  catch (error) {

    console.error("Error adding service:", error);

    res.status(500).json({
      success: false,
      message: "Failed to add service",
    });
  }

});




export default router ;