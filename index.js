const express= require("express")
const app= express()
const port= 3000;

app.get("/", (req, res)=>{
    res.send("School server is runnig")
})

app.listen(port, ()=>{
    console.log(`School server is running on ${port}`)
})