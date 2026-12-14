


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


// get my services after adding a service or more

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

// Get one service by ID for details of services
router.get("/:id", async (req, res) => {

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



// Add or POST a new service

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