


//  Add, view, update and delete services


import express from "express";
import { getDB } from "../config/db.js";



const router = express.Router();

// Get all approved and active services
router.get("/" , async (req , res) => {

    try{

        const db = getDB();

        const servicesCollection = db.collection("services");

        const services = await servicesCollection
        .find({
            status:"approved",
            isActive : true ,
        }) 

        .sort({createdAt : -1})
        .toArray();

        res.status(200).json({
            success : true ,
            message : "Services fetched successfully" ,
            totalServices : services.length ,
            services : services ,
        }) ;
    }
    catch(error){

        console.error("Error fetching services:" , error);

        res.status(500).json({
            success : false ,
            message : "Failed to fetch services",
        });
    }
});


export default router ;