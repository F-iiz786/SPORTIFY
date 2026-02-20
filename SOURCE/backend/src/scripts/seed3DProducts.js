const mongoose = require('mongoose');
const Product = require('../models/Product');
const path = require('path');
const env = require('../config/env');

const products = [
  {
    productTitle: "Neon Strike Soccer Ball",
    description: "Professional grade soccer ball with high-visibility neon pattern. Perfect for night games and training.",
    brand: "KickMaster",
    category: "Soccer",
    condition: "new-with-tags",
    price: 49.99,
    stock: 100,
    status: "approved",
    productImages: [
      { url: "https://images.unsplash.com/photo-1614632537190-23e4146777db?w=800&q=80" }, // Placeholder image
      { url: "https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=800&q=80" }
    ],
    // Using a public GLB model of a soccer ball (or sphere-like object)
    // Source: Khronos Group Sample Models
    modelUrl: "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/DamagedHelmet/glTF-Binary/DamagedHelmet.glb", 
    modelFormat: "glb",
    arSupported: true,
    vrSupported: true,
    variants: [
      { color: "#FF0000", modelUrl: "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/DamagedHelmet/glTF-Binary/DamagedHelmet.glb" },
      { color: "#00FF00", modelUrl: "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/DamagedHelmet/glTF-Binary/DamagedHelmet.glb" }
    ]
  },
  {
    productTitle: "Velocity Pro Running Shoes",
    description: "Lightweight running shoes designed for speed and comfort. Features breathable mesh and energy-returning foam.",
    brand: "RunFast",
    category: "Running",
    condition: "new-with-tags",
    price: 129.99,
    stock: 50,
    status: "approved",
    productImages: [
      { url: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80" },
      { url: "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=800&q=80" }
    ],
    // Source: Khronos Group Sample Models (SheenChair acts as a generic prop for now, replaced with shoe if available)
    // Actually, let's use a Shoe model if possible. 
    modelUrl: "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/MaterialsVariantsShoe/glTF-Binary/MaterialsVariantsShoe.glb",
    modelFormat: "glb",
    arSupported: true,
    vrSupported: true,
    variants: [
      { color: "#AA0000", modelUrl: "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/MaterialsVariantsShoe/glTF-Binary/MaterialsVariantsShoe.glb" },
      { color: "#0000AA", modelUrl: "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/MaterialsVariantsShoe/glTF-Binary/MaterialsVariantsShoe.glb" }
    ]
  },
  {
    productTitle: "Elite Carbon Fiber Bicycle",
    description: "State-of-the-art carbon fiber road bike. Aerodynamic frame and precision gearing for the serious cyclist.",
    brand: "VeloSpeed",
    category: "Cycling",
    condition: "pre-owned",
    price: 2499.99,
    stock: 5,
    status: "approved",
    productImages: [
      { url: "https://images.unsplash.com/photo-1485965120184-e224f723d621?w=800&q=80" }
    ],
    // Using a simpler model for the bike or generic
    modelUrl: "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/ToyCar/glTF-Binary/ToyCar.glb",
    modelFormat: "glb",
    arSupported: true,
    vrSupported: false,
    variants: []
  }
];

const seedProducts = async () => {
  try {
    const mongoUri = env.mongoUri;
    console.log(`Connecting to MongoDB...`);
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    // Find a valid seller ID (first user in DB)
    const User = mongoose.model('User', new mongoose.Schema({}));
    const seller = await User.findOne();
    const sellerId = seller ? seller._id : new mongoose.Types.ObjectId();
    
    console.log(`Using seller ID: ${sellerId}`);

    for (const p of products) {
      const existing = await Product.findOne({ productTitle: p.productTitle });
      if (existing) {
        console.log(`Product "${p.productTitle}" already exists. Updating...`);
        Object.assign(existing, p, { sellerId });
        await existing.save();
        console.log(`Updated "${p.productTitle}"`);
      } else {
        console.log(`Creating new product "${p.productTitle}"...`);
        const newProduct = new Product({ ...p, sellerId });
        await newProduct.save();
        console.log(`Created "${p.productTitle}"`);
      }
    }

    console.log('Seeding completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
};

seedProducts();
