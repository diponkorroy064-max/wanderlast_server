const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);
const cors = require('cors')

const dotenv = require('dotenv');
dotenv.config();

const express = require('express')

const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const { createRemoteJWKSet, jwtVerify } = require("jose-cjs");
const uri = process.env.MONGODB_URI;

const app = express()
const PORT = process.env.PORT;

// middleware
app.use(cors())
app.use(express.json())

const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

const JWkS = createRemoteJWKSet(
    new URL(`${process.env.CLIENT_URL}/api/auth/jwks`)
)


const verifyToken = async(req, res, next) => {
    const authHeader = req?.headers.authorization;
    console.log(authHeader);

    if (!authHeader) {
        return res.status(401).json({ message: "Unauthorized" })
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
        return res.status(401).json({ message: "Unauthorized" })
    }
    console.log(token);

    try {
        const { payload } = await jwtVerify(token, JWkS);
        console.log(payload);
        next();
    }
    catch (error) {
        return res.status(403).json({message: "Forbidden"})
    }
};


const run = async()=> {
    try {
        // await client.connect();

        // database connection---
        const db = client.db("wanderlust");
        const destinationCollection = db.collection('destinations');

        // database collection for booking--
        const bookingCollection = db.collection("booking");

        // get all data from mongodb---
        app.get('/destination', async (req, res) => {
            const result = await destinationCollection.find().toArray();
            res.send(result);
        })

        app.get('/featured', async (req, res) => {
            const result = await destinationCollection.find().limit(4).toArray();
            res.json(result);
        })

        // insert api---
        app.post('/destination', async(req, res) => {
            const destinationData = req.body;
            console.log(destinationData);

            const result = await destinationCollection.insertOne(destinationData);
            res.json(result);
        })

        // middleware---
        
        // api- geting id based data---
        app.get('/destination/:id', verifyToken ,async(req, res) => {
            const {id} = req.params;
            const result = await destinationCollection.findOne({ _id: new ObjectId(id) })
            res.json(result);
        })

        // update api---
        app.patch('/destination/:id', async(req, res) => {
            const { id } = req.params;
            const updatedDestination = req.body;
            console.log(updatedDestination);

            const result = await destinationCollection.updateOne(
                { _id: new ObjectId(id) },
                { $set: updatedDestination });
            
            res.json(result);
        })


        // delete api---
        app.delete('/destination/:id', verifyToken, async (req, res) => {
            const { id } = params;

            const result = await destinationCollection.deleteOne({ _id: new ObjectId(id) });
            res.json(result);
        })


        // insert booking info---
        app.post('/booking', verifyToken, async (req, res) => {
            const bookingData = req.body;
            const result = await bookingCollection.insertOne(bookingData);
            res.json(result);
        })


        // getting booking info---
        app.get('/booking/:userId', async (req, res) => {
            const { userId } = req.params;
            const result = await bookingCollection.find({ userId: userId }).toArray();
            res.json(result);
        })

        // cancel booking---
        app.delete('/booking/:bookingId', verifyToken, async (req, res) => {
            const { bookingId } = req.params;
            const result = await bookingCollection.deleteOne({ _id: new ObjectId(bookingId) });
            res.json(result);
        })


        // Send a ping to confirm a successful connection--
        // await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    }
    finally {
        // await client.close();
    }
}

run().catch(console.dir);

app.get('/', (req, res) => {
    res.send("Server running fine!");
})

app.listen(PORT, () => {
    console.log(`Server is running on  port ${PORT}`);
})





