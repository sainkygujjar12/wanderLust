const express = require("express");
const app = express();
const mongoose = require("mongoose");
const Listing = require("./models/listing.js");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const wrapAsync = require("./utils/wrapAsync.js");
const ExpressError = require("./utils/ExpressError.js");
const { listingSchema } = require("./Schema.js");

const MONGO_URL = "mongodb://127.0.0.1:27017/wanderlust";

// ✅ Connect to MongoDB
async function main() {
  await mongoose.connect(MONGO_URL);
}
main()
  .then(() => console.log("✅ Connected to DB"))
  .catch((err) => console.log(err));

// ✅ Setup EJS + middlewares
app.engine("ejs", ejsMate);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));

// ✅ Validation middleware
const validateListing = (req, res, next) => {
  const { error } = listingSchema.validate(req.body);
  if (error) {
    const msg = error.details.map((el) => el.message).join(",");
    throw new ExpressError(msg, 400);
  } else {
    next();
  }
};

// ✅ ROUTES

// 🌍 Home route — redirect to /listings
app.get("/", (req, res) => {
  res.redirect("/listings");
});

// 📜 INDEX Route — Show all listings
app.get(
  "/listings",
  wrapAsync(async (req, res) => {
    const allListings = await Listing.find({});
    res.render("listings/index", { allListings });
  })
);

// 🆕 NEW Route — Show form to create a new listing
app.get("/listings/new", (req, res) => {
  res.render("listings/new");
});

// 👁️ SHOW Route — Show details of one specific listing
app.get(
  "/listings/:id",
  wrapAsync(async (req, res, next) => {
    const { id } = req.params;
    const listing = await Listing.findById(id);
    if (!listing) throw new ExpressError("Listing not found", 404);
    res.render("listings/show", { listing });
  })
);

// ➕ CREATE Route — Add new listing to DB
app.post(
  "/listings",
  validateListing,
  wrapAsync(async (req, res) => {
    const newListing = new Listing(req.body.listing);
    await newListing.save();
    res.redirect("/listings");
  })
);

// ✏️ EDIT Route — Show form to edit an existing listing
app.get(
  "/listings/:id/edit",
  wrapAsync(async (req, res, next) => {
    const { id } = req.params;
    const listing = await Listing.findById(id);
    if (!listing) throw new ExpressError("Listing not found", 404);
    res.render("listings/edit", { listing });
  })
);

// 🔄 UPDATE Route — Update existing listing in DB
app.put(
  "/listings/:id",
  validateListing,
  wrapAsync(async (req, res) => {
    const { id } = req.params;
    await Listing.findByIdAndUpdate(id, { ...req.body.listing });
    res.redirect(`/listings/${id}`);
  })
);

// ❌ DELETE Route — Remove listing from DB
app.delete(
  "/listings/:id",
  wrapAsync(async (req, res) => {
    const { id } = req.params;
    await Listing.findByIdAndDelete(id);
    console.log("Deleted listing:", id); 
    res.redirect("/listings");
  })
);

// 🚫 Catch-all 404 handler
app.all("*", (req, res, next) => {
  next(new ExpressError("Page Not Found", 404));
});

// ⚠️ Error handling middleware
app.use((err, req, res, next) => {
  const { statusCode = 500 } = err;
  if (!err.message) err.message = "Something went wrong!";
  res.status(statusCode).render("error", { err, title: "Error Page" });
});

// 🚀 Start server
app.listen(8080, () => {
  console.log("🚀 Server is running on port 8080");
});
