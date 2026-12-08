


//  Add, view, update and delete services


import express from "express";
import { ObjectId } from "mongodb";
import { getDB } from "../config/db.js";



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
        .filter((service) => service.vendorId)
        .map((service) => new ObjectId(service.vendorId));



    // Step 3: Find matching vendors
   const vendors = await usersCollection
          .find({
            _id: { $in: vendorIds },
        })
        .toArray();

        console.log("Vendor IDs:", vendorIds);
        console.log("Found vendors:", vendors);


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


router.post("/",  async (req, res) => {
  try {
    const db = getDB();

    // Get the logged-in vendor's ID
    const vendorId = ObjectId(req.user.id);

    // Get service details from frontend
    const serviceData = {
      serviceName: req.body.serviceName,
      category: req.body.category,
      price: Number(req.body.price),
      location: req.body.location,
      description: req.body.description,

      // Automatically assigned by backend
      vendorId: vendorId,

      status: "pending",
      isActive: true,
      createdAt: new Date(),
    };

    const result = await db
      .collection("services")
      .insertOne(serviceData);

    res.status(201).json({
      success: true,
      message: "Service added successfully",
      serviceId: result.insertedId,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to add service",
    });
  }
});

export default router ;