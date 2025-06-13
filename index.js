const express = require("express")
const app = express()
require("dotenv").config()
const cors = require("cors")
const port = 3000;

app.use(cors())
app.use(express.json())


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
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();
    const booksCollection = client.db("School-library").collection("Books")
    const borrowsCollection = client.db("School-library").collection("Borrow")

    app.get("/books", async (req, res) => {
      const category= req.query.category
      const query= {}
      if(category){
        query.category= category
      }
      const result = await booksCollection.find(query).toArray()
      res.send(result)
    })

    app.get("/books/:id", async (req, res) => {
      const id = req.params.id
      const query = { _id: new ObjectId(id) }
      const result = await booksCollection.findOne(query)
      res.send(result)
    })


    app.get("/borrow", async (req, res) => {
      const { email, bookId } = req.query
      const result = await borrowsCollection.findOne({ email, bookId })
      res.send(result)
    })

    

    app.post("/borrow", async (req, res) => {
      const borrow = req.body
      const bookId= borrow.bookId
      const updateQty= await booksCollection.findOneAndUpdate(
        { _id: new ObjectId(bookId)},
        {$inc: {quantity: -1}},
        {returnDocument: "after"}
      )
      const result = await borrowsCollection.insertOne(borrow)
      res.send(result)
    })

    app.post("/books", async (req, res) => {
      const newBook = req.body
      const result = await booksCollection.insertOne(newBook)
      res.send(result)

    })

    app.put("/books/:id", async (req, res) => {
      const id = req.params.id
      const filter = { _id: new ObjectId(id) }
      const options = { upsert: true }
      const updatedBookData = req.body
      const updateDoc = {
        $set: updatedBookData
      }
      const result = await booksCollection.updateOne(filter, updateDoc, options)
      res.send(result)

    })




    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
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