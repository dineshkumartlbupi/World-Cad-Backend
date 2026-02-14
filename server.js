import express from "express";
import mongoose from "mongoose";
import cors from "cors";

const app = express();

app.use(cors({
  origin: ["http://localhost:3000", "http://localhost:3001"],
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "user", "contact"]
}));
app.use(express.json());

const MONGO_URI = "mongodb+srv://mongodb:admin@cluster0.zs5mtep.mongodb.net/db";

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
  })
  .catch((errorr) => {
    console.error("MongoDB connection error:", errorr);
  });

const contactSchema = new mongoose.Schema(
  {
    name: String,
    email: String,
    serviceType: String,
    projectDetails: String,
  },
  { timestamps: true }
);
const Contact = mongoose.model("Contact", contactSchema);

const blogSchema = new mongoose.Schema(
  {
    title: String,
    slug: {
      type: String,
      unique: true,
    },
    excerpt: String,
    category: String,
    image: String,
    content: String,
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const Blog = mongoose.model("Blog", blogSchema);

app.get("/api/blogs", async (req, res) => {
  const blogs = await Blog.find().sort({ createdAt: -1 });
  res.json(blogs);
});
app.get("/api/blogs/:slug", async (req, res) => {
  const blog = await Blog.findOne({ slug: req.params.slug });

  if (!blog) {
    return res.status(404).json({ message: "Not found" });
  }

  res.json(blog);
});
app.get('/api/blogs/slug/:slug', async (req, res) => {
  try {
    const blog = await Blog.findOne({
      slug: req.params.slug,
      isActive: true,
    });

    if (!blog) {
      return res.status(404).json({ message: 'Not found' });
    }

    res.json(blog);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});


app.post("/api/blogs", async (req, res) => {
  try {
    const blog = await Blog.create(req.body);
    res.json(blog);
  } catch (error) {
    res.status(400).json({ message: "Slug must be unique" });
  }
});
app.put("/api/blogs/:id", async (req, res) => {
  const updated = await Blog.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true }
  );

  res.json(updated);
});
app.delete("/api/blogs/:id", async (req, res) => {
  await Blog.findByIdAndDelete(req.params.id);
  res.json({ message: "Deleted successfully" });
});
app.patch("/api/blogs/:id/toggle", async (req, res) => {
  const blog = await Blog.findById(req.params.id);

  if (!blog) {
    return res.status(404).json({ message: "Not found" });
  }

  blog.isActive = !blog.isActive;
  await blog.save();

  res.json(blog);
});


app.get("/", (req, res) => {
  res.send("Backend server running");
});

app.post("/api/contact", async (req, res) => {

  const { name, email, serviceType, projectDetails } = req.body;
  console.log("Received body data:", { name, email, serviceType, projectDetails });

  const userName = req.headers['user'];
  const userContact = req.headers['contact'];
  console.log("Received headers:", { userName, userContact });

  const authToken = req.headers['authorization'];
  console.log("Received Authorization Token:", authToken);

  const savedContact = await Contact.create({ name, email, serviceType, projectDetails });
  console.log("Saved to DB:", savedContact);

  return res.status(200).json({ message: "Body and Headers and Mongo done", id: savedContact });
});

const careerSchema = new mongoose.Schema(
  {
    position: String,
    department: String,
    experience: String,
    location: String,
    description: String,
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const Career = mongoose.model("Career", careerSchema);

app.post("/api/careers", async (req, res) => {
  const career = await Career.create(req.body);
  res.json(career);
});
app.get("/api/careers", async (req, res) => {
  const careers = await Career.find().sort({ createdAt: -1 });
  res.json(careers);
});
app.patch("/api/careers/:id/toggle", async (req, res) => {
  const career = await Career.findById(req.params.id);

  if (!career) {
    return res.status(404).json({ message: "Not found" });
  }

  career.isActive = !career.isActive;
  await career.save();

  res.json(career);
});
app.put("/api/careers/:id", async (req, res) => {
  const updated = await Career.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true }
  );

  res.json(updated);
});

app.delete("/api/careers/:id", async (req, res) => {
  await Career.findByIdAndDelete(req.params.id);
  res.json({ message: "Deleted successfully" });
});



app.get("/api/contact/:key/:key2", (req, res) => {

  const paraKey = req.params['key'];
  const paraKey2 = req.params['key2'];
  console.log("Received URL Parameter: keys", { paraKey, paraKey2 });
  return res.status(200).json({ message: "Params done" });
});

app.get("/api/contacts", async (req, res) => {
  const contacts = await Contact.find();
  res.json(contacts);
});


const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
