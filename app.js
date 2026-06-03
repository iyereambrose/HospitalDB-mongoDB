require('dotenv').config();
const express = require('express');
const {MongoClient, ObjectId} = require('mongodb');

const app = express();
const port = 3960;

const crypto = require("crypto");
global.crypto = crypto;

const uri = process.env.MONGO_URI;
console.log("URI:", uri);

const database = "hospital";
const collectionMovies = "patient";

let client;
let db;

app.use(express.json()); // required for POST

async function connectToDatabase(){
    client = new MongoClient(uri);
    try{
        await client.connect(); //
        console.log('Connected to MongoDB successfully');
        db = client.db(database); // database
    }
    catch(error){
        console.error("Error connecting to mongodb:", error); // use console.error for errors
        throw error;
    }
}

// API route
// add document
app.get('/api/patient', async (req, res) => {
    try {
        const collection = db.collection("patient");

        const result = await collection.find({}, {
            projection: {
                "patientId": 1,
                "personalInfo.firstName": 1,
                "personalInfo.lastName": 1,
                "personalInfo.gender": 1,
                "personalInfo.dateOfBirth": 1,
                "personalInfo.phone": 1,
                "personalInfo.email": 1,

                "emergencyContact.name": 1,
                "emergencyContact.relationship": 1,
                "emergencyContact.phone": 1,

                "insurance.provider": 1,
                "insurance.policyNumber": 1,

                "status": 1,
                "createdAt": 1
            }
        }).sort({ patientId: 1 }).toArray();

        res.json(result);

    } catch (error) {
        console.error("Error fetching patients:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

// add new document
app.post('/api/insert/patient', async (req, res) => {
    try {
        const data = req.body;

        // Validation
        if (
            !data.personalInfo?.firstName ||
            !data.personalInfo?.lastName ||
            !data.personalInfo?.gender ||
            !data.personalInfo?.dateOfBirth ||
            !data.personalInfo?.phone ||
            !data.personalInfo?.email ||

            !data.emergencyContact?.name ||
            !data.emergencyContact?.relationship ||
            !data.emergencyContact?.phone ||

            !data.insurance?.provider ||
            !data.insurance?.policyNumber
        ) {
            return res.status(400).json({
                error: "Missing required patient fields"
            });
        }

        const patientToInsert = {
            patientId: `PAT-${Date.now()}`, // unique ID

            personalInfo: {
                ...data.personalInfo
            },

            emergencyContact: {
                ...data.emergencyContact
            },

            insurance: {
                ...data.insurance
            },

            status: data.status || "active",

            createdAt: new Date(),
            updatedAt: new Date()
        };

        const result = await db.collection("patient").insertOne(patientToInsert);

        res.status(201).json({
            message: "Patient inserted successfully",
            insertedId: result.insertedId,
            patientId: patientToInsert.patientId
        });

    } catch (error) {
        console.error("Insert error:", error);
        res.status(500).json({ error: "Insert failed" });
    }
});

// add new document
app.patch('/api/update/patient/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const data = req.body;

        // Validate ID
        if (!ObjectId.isValid(id)) {
            return res.status(400).json({ error: "Invalid patient ID" });
        }

        // Build update object dynamically
        let updateFields = {};

        if (data.personalInfo) {
            for (let key in data.personalInfo) {
                updateFields[`personalInfo.${key}`] = data.personalInfo[key];
            }
        }

        if (data.emergencyContact) {
            for (let key in data.emergencyContact) {
                updateFields[`emergencyContact.${key}`] = data.emergencyContact[key];
            }
        }

        if (data.insurance) {
            for (let key in data.insurance) {
                updateFields[`insurance.${key}`] = data.insurance[key];
            }
        }

        if (data.status) {
            updateFields.status = data.status;
        }

        // Always update timestamp
        updateFields.updatedAt = new Date();

        const result = await db.collection("patient").updateOne(
            { _id: new ObjectId(id) },
            { $set: updateFields }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({ error: "Patient not found" });
        }

        res.json({
            message: "Patient updated successfully"
        });

    } catch (error) {
        console.error("Update error:", error);
        res.status(500).json({ error: "Update failed" });
    }
});

// add new document
app.delete('/api/delete/patient/:id', async (req, res) => {
    try {
        const id = req.params.id;

        // Validate ID
        if (!ObjectId.isValid(id)) {
            return res.status(400).json({ error: "Invalid patient ID" });
        }

        const result = await db.collection("patient").deleteOne({
            _id: new ObjectId(id)
        });

        if (result.deletedCount === 0) {
            return res.status(404).json({ error: "Patient not found" });
        }

        res.json({
            message: "Patient deleted successfully"
        });

    } catch (error) {
        console.error("Delete error:", error);
        res.status(500).json({ error: "Delete failed" });
    }
});

    //Start the server
connectToDatabase().then(()=>{
    app.listen(port, () => {
        console.log(`Server is running on http://localhost:${port}`);
    });    
}).catch(error => {
    console.error("failed to start the application:", error.message);
});// server only start when the db is running

