import dotenv from "dotenv";
dotenv.config();
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";


const app = express();

app.use(cors({
  origin: ["http://localhost:3000", "http://localhost:3001"],
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "user", "contact"]
}));
dotenv.config();

app.use(express.json());

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error("Missing MONGO_URI in environment");
  process.exit(1);
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
  })
  .catch((errorr) => {
    console.error("MongoDB connection error:", errorr);
  });

const adminSchema = new mongoose.Schema({
  email: { type: String, unique: true },
  password: String,
});

const Admin = mongoose.model("Admin", adminSchema);

app.post("/api/admin/login", async (req, res) => {
  const { email, password } = req.body;

  // Check .env credentials first for "master" access
  const seedEmail = process.env.SEED_ADMIN_EMAIL;
  const seedPass = process.env.SEED_ADMIN_PASS;

  if (seedEmail && seedPass && email === seedEmail && password === seedPass) {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) return res.status(500).json({ message: "JWT secret not configured" });

    // Use a special ID or just find/create the admin doc in DB for consistency if needed, 
    // but for now, we can just sign with a placeholder ID if no doc exists.
    let admin = await Admin.findOne({ email: seedEmail });
    if (!admin) {
      // Optionally create the admin if it doesn't exist so verifyAdmin works
      admin = await Admin.create({ email: seedEmail, password: await bcrypt.hash(seedPass, 10) });
    }

    const token = jwt.sign({ id: admin._id }, jwtSecret, { expiresIn: "1d" });
    return res.json({ token });
  }

  // Fallback to regular DB check
  const admin = await Admin.findOne({ email });
  if (!admin) {
    return res.status(400).json({ message: "Invalid credentials" });
  }

  const isMatch = await bcrypt.compare(password, admin.password);
  if (!isMatch) {
    return res.status(400).json({ message: "Invalid credentials" });
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) return res.status(500).json({ message: "JWT secret not configured" });

  const token = jwt.sign({ id: admin._id }, jwtSecret, { expiresIn: "1d" });

  res.json({ token });
});
const verifyAdmin = async (req, res, next) => {
  const authHeader = req.headers["authorization"];

  if (!authHeader) {
    return res.status(401).json({ message: "No token provided" });
  }

  const parts = authHeader.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer") {
    return res.status(401).json({ message: "Malformed authorization header" });
  }

  const token = parts[1];
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) return res.status(500).json({ message: "JWT secret not configured" });

  try {
    const decoded = jwt.verify(token, jwtSecret);
    if (!decoded || !decoded.id) return res.status(401).json({ message: "Invalid token" });

    const admin = await Admin.findById(decoded.id).select("_id email");
    if (!admin) return res.status(401).json({ message: "Admin not found" });

    req.admin = admin;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid token" });
  }
};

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


app.post("/api/blogs", verifyAdmin, async (req, res) => {
  try {
    const blog = await Blog.create(req.body);
    res.json(blog);
  } catch (error) {
    res.status(400).json({ message: "Slug must be unique" });
  }
});
app.put("/api/blogs/:id", verifyAdmin, async (req, res) => {
  const updated = await Blog.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true }
  );

  res.json(updated);
});
app.delete("/api/blogs/:id", verifyAdmin, async (req, res) => {
  await Blog.findByIdAndDelete(req.params.id);
  res.json({ message: "Deleted successfully" });
});
app.patch("/api/blogs/:id/toggle", verifyAdmin, async (req, res) => {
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

app.post("/api/careers", verifyAdmin, async (req, res) => {
  const career = await Career.create(req.body);
  res.json(career);
});
app.get("/api/careers", async (req, res) => {
  const careers = await Career.find().sort({ createdAt: -1 });
  res.json(careers);
});
app.patch("/api/careers/:id/toggle", verifyAdmin, async (req, res) => {
  const career = await Career.findById(req.params.id);

  if (!career) {
    return res.status(404).json({ message: "Not found" });
  }

  career.isActive = !career.isActive;
  await career.save();

  res.json(career);
});
app.put("/api/careers/:id", verifyAdmin, async (req, res) => {
  const updated = await Career.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true }
  );

  res.json(updated);
});

app.delete("/api/careers/:id", verifyAdmin, async (req, res) => {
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
