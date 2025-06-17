const express = require("express")
const app = express()
require("dotenv").config()
const admin = require("firebase-admin");


const serviceAccount = require("./firebase-service-key.json")
const cors = require("cors")
const port = 3000;

app.use(cors({
  origin:["http://localhost:5173", "https://schoollibrary.netlify.app"]
}))
app.use(express.json())


admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const verifyFirebaseToken = async (req, res, next) => {
  const authHeader = req.headers?.authorization

  if (!authHeader || !authHeader.startsWith("Bearer")) {
    return res.status(401).send({ message: "Unauthorized Access" })
  }
  const token = authHeader.split(" ")[1]

  try {
    const decoded = await admin.auth().verifyIdToken(token)
    req.decoded = decoded
 
    next()
  } catch (error) {
    return res.status(401).send({ message: "Unauthorized Access" })

  }

}


const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.nb7mme0.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {

    const booksCollection = client.db("School-library").collection("Books")
    const borrowsCollection = client.db("School-library").collection("Borrow")


    app.get("/books", verifyFirebaseToken, async (req, res) => {

      if (!req.decoded.email) {
        return res.status(403).send({ message: "Forbidden Access" })
      }
      const category = req.query.category
      const query = {}

      if (category) {
        query.category = category
      }
      const result = await booksCollection.find(query).toArray()
      res.send(result)
    })

    app.get("/books/category/:category", async (req, res) => {

      const category = req.params.category
      const query = {
        category: category
      }
      const result = await booksCollection.find(query).toArray()
      res.send(result)

    })

    app.get("/books/id/:id", verifyFirebaseToken, async (req, res) => {

      if (!req.decoded.email) {
        return res.status(403).send({ message: "Forbidden Access" })
      }

      const id = req.params.id
      const query = { _id: new ObjectId(id) }
      const result = await booksCollection.findOne(query)
      res.send(result)

    })

    app.get("/borrow", verifyFirebaseToken, async (req, res) => {

      const { email, bookId } = req.query

      if (email !== req.decoded.email) {
        return res.status(403).send({ message: "Forbidden Access" })
      }

      const query = {}

      if (email) {
        query.email = email;
      }
      if (bookId) {
        query.bookId = bookId;
      }

      const result = await borrowsCollection.find(query).toArray()

      for (const borrow of result) {
        const bookId = borrow.bookId
        const boookQuery = { _id: new ObjectId(bookId) }
        const book = await booksCollection.findOne(boookQuery)
        borrow.title = book.title
        borrow.category = book.category
        borrow.image = book.image
        borrow.author = book.author
      }

      res.send(result)
    })
    app.delete("/borrow/:id", verifyFirebaseToken, async (req, res) => {
      const id = req.params.id
      const { bookId, email } = req.body

      if (email !== req.decoded.email) {
        return res.status(403).send({ message: "Forbidden Access" })
      }
      const query = {
        _id: new ObjectId(id)
      }
      const updateQty = await booksCollection.findOneAndUpdate(
        { _id: new ObjectId(bookId) },
        { $inc: { quantity: +1 } },
        { returnDocument: "after" }
      )
      const result = await borrowsCollection.deleteOne(query)
      res.send(result)
    })



    app.post("/borrow", verifyFirebaseToken, async (req, res) => {
      if (!req.decoded.email) {
        return res.status(403).send({ message: "Forbidden Access" })
      }
      const borrow = req.body
      const bookId = borrow.bookId
      const updateQty = await booksCollection.findOneAndUpdate(
        { _id: new ObjectId(bookId) },
        { $inc: { quantity: -1 } },
        { returnDocument: "after" }
      )
      const result = await borrowsCollection.insertOne(borrow)
      res.send(result)
    })

    app.post("/books", verifyFirebaseToken, async (req, res) => {
      try {
        if (!req.decoded.email) {
        return res.status(403).send({ message: "Forbidden Access" })
      }
      const newBook = req.body
      const result = await booksCollection.insertOne(newBook)
      res.send(result)
      } catch (error) {
        console.log(error);
      }

    })

    app.put("/books/:id", verifyFirebaseToken, async (req, res) => {
      const id = req.params.id
      if (!req.decoded.email) {
        return res.status(403).send({ message: "Forbidden Access" })
      }
      const filter = { _id: new ObjectId(id) }
      const options = { upsert: true }
      const updatedBookData = req.body
      const updateDoc = {
        $set: updatedBookData
      }
      const result = await booksCollection.updateOne(filter, updateDoc, options)
      res.send(result)

    })


    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();

    // Send a ping to confirm a successful connection
    // await client.db("admin").command({ ping: 1 });
    // console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);


app.get("/", (req, res) => {
  res.send("School server is runnig")
})

app.listen(port, () => {
  console.log(`School server is running on ${port}`)
})